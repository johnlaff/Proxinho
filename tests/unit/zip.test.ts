import { describe, expect, it } from "vitest";
import { buildZip, crc32, dosDateTime } from "../../src/lib/zip";

/** Lê o ZIP pelo diretório central, como os descompactadores fazem. */
function readZip(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = bytes.length - 22;
  expect(view.getUint32(end, true)).toBe(0x06054b50);
  const count = view.getUint16(end + 10, true);
  const centralSize = view.getUint32(end + 12, true);
  let at = view.getUint32(end + 16, true);
  expect(at + centralSize).toBe(end);
  const decoder = new TextDecoder();
  const files: { name: string; data: Uint8Array; crc: number; flags: number; method: number }[] = [];
  for (let i = 0; i < count; i++) {
    expect(view.getUint32(at, true)).toBe(0x02014b50);
    const flags = view.getUint16(at + 8, true);
    const method = view.getUint16(at + 10, true);
    const crc = view.getUint32(at + 16, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const offset = view.getUint32(at + 42, true);
    const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength));
    // o cabeçalho local repete o nome, o CRC e o tamanho
    expect(view.getUint32(offset, true)).toBe(0x04034b50);
    expect(view.getUint32(offset + 14, true)).toBe(crc);
    expect(view.getUint32(offset + 22, true)).toBe(size);
    const localName = view.getUint16(offset + 26, true);
    const start = offset + 30 + localName + view.getUint16(offset + 28, true);
    files.push({ name, data: bytes.subarray(start, start + size), crc, flags, method });
    at += 46 + nameLength;
  }
  return files;
}

describe("ZIP sem compressão", () => {
  it("calcula o CRC-32 do ZIP", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
    expect(crc32(new Uint8Array())).toBe(0);
  });

  it("guarda a data no formato do MS-DOS, na hora local", () => {
    const { date, time } = dosDateTime(new Date(2026, 11, 2, 13, 45, 31));
    expect(date).toBe(((2026 - 1980) << 9) | (12 << 5) | 2);
    // os segundos vão de 2 em 2
    expect(time).toBe((13 << 11) | (45 << 5) | 15);
    expect(dosDateTime(new Date(1975, 0, 1)).date >> 9).toBe(0);
  });

  it("monta um ZIP que se lê de volta, com os nomes em UTF-8 e os arquivos como estão", async () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]);
    const zip = await buildZip(
      [
        { name: "imagens/001 Água Benta.jpg", data: new Blob([jpeg]) },
        { name: "LEIA-ME.txt", data: new Blob(["olá\r\n"]) },
        { name: "vazio.txt", data: new Blob([]) },
      ],
      new Date(2026, 11, 2, 10, 0, 0),
    );
    expect(zip.type).toBe("application/zip");
    const bytes = new Uint8Array(await zip.arrayBuffer());
    // começa como todo ZIP
    expect([...bytes.subarray(0, 2)]).toEqual([0x50, 0x4b]);
    const files = readZip(bytes);
    expect(files.map((f) => f.name)).toEqual(["imagens/001 Água Benta.jpg", "LEIA-ME.txt", "vazio.txt"]);
    expect([...files[0].data]).toEqual([...jpeg]);
    expect(new TextDecoder().decode(files[1].data)).toBe("olá\r\n");
    expect(files[2].data.length).toBe(0);
    for (const f of files) {
      expect(f.crc).toBe(crc32(f.data));
      // UTF-8 nos nomes, guardado sem compressão
      expect(f.flags & 0x0800).toBe(0x0800);
      expect(f.method).toBe(0);
    }
  });

  it("monta o ZIP vazio", async () => {
    const bytes = new Uint8Array(await (await buildZip([])).arrayBuffer());
    expect(bytes.length).toBe(22);
    expect(readZip(bytes)).toEqual([]);
  });
});
