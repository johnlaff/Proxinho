/**
 * Gera o PDF no navegador: as cartas em resolução de impressão (as que o PDF adiantado já montou
 * vêm prontas, ver printFaces.ts e exportFaces.ts), a sangria e a paginação.
 */
import { bleedFor, buildPdf, faceBleed, type PdfCard, type PdfFace, type PdfOptions } from "../lib/pdf";
import { mountFaces, withBleed, type ExportProgress } from "./exportFaces";
import type { Entry } from "./model";
import type { Quality } from "./printFaces";

export type { Quality } from "./printFaces";
export type { ExportProgress } from "./exportFaces";

/** Nome do arquivo com a data de hoje, por exemplo "proxinho-2026-11-17.pdf". */
export function pdfFileName(now = new Date()): string {
  return `proxinho-${now.toISOString().slice(0, 10)}.pdf`;
}

export async function exportPdf(
  entries: Entry[],
  opts: PdfOptions & { quality: Quality },
  onProgress: (p: ExportProgress) => void,
): Promise<Blob> {
  const faces = await mountFaces(entries, opts.quality, onProgress);
  const bleedMm = bleedFor(opts);
  const total = faces.filter(({ face }) => faceBleed(face.border, bleedMm)).length;
  let done = 0;
  const cards: PdfCard[] = [];
  for (const { entry, side, face } of faces) {
    let pdf: PdfFace = { image: face.image };
    // Nas sem borda, a beira da arte espelhada (e não a carta esticada até a beira da célula, que
    // punha uma cópia deslocada da arte na sangria, com a emenda no corte); nas de borda branca, a
    // cor medida da borda, com os cantos pretos da montagem cheios: a mesma sangria das imagens
    // para gráfica (`withBleed`, ADR 0051).
    const bleedOf = faceBleed(face.border, bleedMm);
    if (bleedOf) {
      onProgress({ phase: "imagens", done: done++, total });
      const { image, bleed } = await withBleed(face, bleedOf);
      pdf = { image, bleed };
    }
    if (side === 1) cards[cards.length - 1].back = pdf;
    else cards.push({ front: pdf, quantity: entry.quantity, border: face.border });
  }
  const bytes = await buildPdf(cards, opts, (d, t) => onProgress({ phase: "pdf", done: d, total: t }));
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}
