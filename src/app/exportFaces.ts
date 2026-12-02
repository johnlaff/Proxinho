/**
 * As faces do pedido na resolução de impressão, para os arquivos que a pessoa baixa: o PDF
 * (exportPdf.ts) e as imagens para gráfica (exportImages.ts). As que o PDF adiantado já montou vêm
 * prontas (ver printFaces.ts); o que falta é montado aqui, com mais cartas ao mesmo tempo. E a
 * sangria das faces, a mesma nos dois (`withBleed`, ADR 0051).
 */
import { bleedCanvas, bleedPixels, edgeColor, fillCorners } from "../lib/mpc";
import type { Entry, Side } from "./model";
import { exportParallel, printFace, printList, stopWarm, type PrintFace, type Quality } from "./printFaces";

export interface ExportProgress {
  /** montando as cartas; paginando o PDF; pondo a sangria nas imagens; juntando o ZIP */
  phase: "cartas" | "pdf" | "imagens" | "zip";
  done: number;
  total: number;
  /** a carta esperando a rede neural agora (quadros prontos de `total`), se houver */
  neural?: { name: string; done: number; total: number };
}

export type MountedFace = { entry: Entry; side: Side; face: PrintFace };

/** Todas as faces do pedido, na ordem das folhas (a frente e, nas de duas faces, o verso). */
export async function mountFaces(entries: Entry[], quality: Quality, onProgress: (p: ExportProgress) => void): Promise<MountedFace[]> {
  stopWarm();
  const list = printList(entries);
  let done = 0;
  onProgress({ phase: "cartas", done, total: list.length });
  const work = [...list.entries()];
  const results: MountedFace[] = new Array(list.length);
  async function worker() {
    for (let next = work.shift(); next; next = work.shift()) {
      const [i, { entry, side }] = next;
      const name = entry.card.name_pt ?? entry.card.name_en;
      const face = await printFace(
        entry,
        side,
        quality,
        (p) => p.done < p.total && onProgress({ phase: "cartas", done, total: list.length, neural: { name, ...p } }),
      );
      results[i] = { entry, side, face };
      onProgress({ phase: "cartas", done: ++done, total: list.length });
    }
  }
  await Promise.all(Array.from({ length: exportParallel() }, worker));
  return results;
}

export function canvasOf(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("O navegador não deixou montar as imagens.");
  return { canvas, ctx };
}

export function encode(canvas: HTMLCanvasElement, type: "image/jpeg" | "image/png"): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Falha ao montar uma imagem."))), type, 0.92),
  );
}

/**
 * A face com sangria em cada lado (a de 1/8 de polegada das gráficas ou, com `bleedOf`, a que ele
 * dá para a largura da carta em px), o tamanho da imagem e a sangria em px: os cantos pretos da
 * montagem cheios com a beira da carta e, em volta, a cor medida da borda ou, nas sem borda (e nas
 * de borda que não é de uma cor só), a beira da arte espelhada.
 */
export async function withBleed(
  face: PrintFace,
  bleedOf?: (width: number) => number,
): Promise<{ image: Blob; width: number; height: number; bleed: number }> {
  const img = await createImageBitmap(face.image);
  try {
    const { width: w, height: h } = img;
    const { width, height, bleed, radius, rim } = bleedCanvas(w, h, bleedOf?.(w));
    const card = canvasOf(w, h);
    card.ctx.drawImage(img, 0, 0);
    const pixels = card.ctx.getImageData(0, 0, w, h).data;
    fillCorners(pixels, w, h, radius);
    const fill = face.border === "borderless" ? "mirror" : edgeColor(pixels, w, h, radius);
    const { canvas, ctx } = canvasOf(width, height);
    ctx.putImageData(new ImageData(bleedPixels(pixels, w, h, bleed, fill, rim), width, height), 0, 0);
    return { image: await encode(canvas, "image/jpeg"), width, height, bleed };
  } finally {
    img.close();
  }
}
