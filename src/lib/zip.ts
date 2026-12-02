/**
 * Um arquivo ZIP montado no navegador, sem compressão (método "store").
 *
 * As imagens das cartas já vêm em JPEG, que não encolhe mais no deflate: guardar como estão sai
 * do mesmo tamanho e não prende a página comprimindo. Os nomes vão em UTF-8 (o bit 11 do
 * cabeçalho), lidos assim pelo Windows 10 em diante, pelo macOS e pelo `unzip`. Sem ZIP64: o
 * arquivo inteiro fica abaixo de 4 GiB e de 65.535 arquivos (um deck de 100 cartas na qualidade
 * alta dá uns 150 MB).
 */

export interface ZipFile {
  /** caminho dentro do ZIP, com "/" entre as pastas */
  name: string;
  data: Blob;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

/** O CRC-32 do ZIP (o do PNG e do gzip). */
export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Data e hora no formato do MS-DOS que o ZIP usa (hora local, segundos de 2 em 2). */
export function dosDateTime(d: Date): { date: number; time: number } {
  const year = Math.min(Math.max(d.getFullYear(), 1980), 2107);
  return {
    date: ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2),
  };
}

const MAX_32 = 0xffffffff;
// UTF-8 nos nomes
const FLAGS = 0x0800;
// versão 2.0 do formato, a que lê pastas e o "store"
const VERSION = 20;

/** Monta o ZIP: os arquivos na ordem dada, guardados como estão. */
export async function buildZip(files: ZipFile[], when = new Date()): Promise<Blob> {
  if (files.length > 0xffff) throw new Error("Arquivos demais para um ZIP.");
  const { date, time } = dosDateTime(when);
  const encoder = new TextEncoder();
  const parts: BlobPart[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const bytes = new Uint8Array(await file.data.arrayBuffer());
    const crc = crc32(bytes);
    const size = bytes.length;
    if (offset + 30 + name.length + size > MAX_32) throw new Error("O ZIP passaria de 4 GB.");

    const local = new Uint8Array(30 + name.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, VERSION, true);
    lv.setUint16(6, FLAGS, true);
    lv.setUint16(8, 0, true); // store
    lv.setUint16(10, time, true);
    lv.setUint16(12, date, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, name.length, true);
    lv.setUint16(28, 0, true);
    local.set(name, 30);

    const entry = new Uint8Array(46 + name.length);
    const cv = new DataView(entry.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, VERSION, true);
    cv.setUint16(6, VERSION, true);
    cv.setUint16(8, FLAGS, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, time, true);
    cv.setUint16(14, date, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, name.length, true);
    // (extra, comentário, disco, atributos internos e externos: zero)
    cv.setUint32(42, offset, true);
    entry.set(name, 46);

    parts.push(local, file.data);
    central.push(entry);
    offset += local.length + size;
  }
  const centralSize = central.reduce((n, e) => n + e.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  return new Blob([...parts, ...central, end] as BlobPart[], { type: "application/zip" });
}
