/**
 * As faces do pedido na resolução de impressão, para os arquivos que a pessoa baixa: o PDF
 * (exportPdf.ts) e as imagens para gráfica (exportImages.ts). As que o PDF adiantado já montou vêm
 * prontas (ver printFaces.ts); o que falta é montado aqui, com mais cartas ao mesmo tempo.
 */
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
