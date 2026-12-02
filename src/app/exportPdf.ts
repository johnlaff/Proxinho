/**
 * Gera o PDF no navegador: as cartas em resolução de impressão (as que o PDF adiantado já montou
 * vêm prontas, ver printFaces.ts e exportFaces.ts) e a paginação.
 */
import { buildPdf, type PdfCard, type PdfOptions } from "../lib/pdf";
import { mountFaces, type ExportProgress } from "./exportFaces";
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
  const cards: PdfCard[] = [];
  for (const { entry, side, face } of faces) {
    if (side === 1) cards[cards.length - 1].back = face.image;
    else cards.push({ image: face.image, quantity: entry.quantity, border: face.border });
  }
  const bytes = await buildPdf(cards, opts, (d, t) => onProgress({ phase: "pdf", done: d, total: t }));
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}
