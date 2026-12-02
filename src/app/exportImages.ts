/**
 * As imagens para gráfica (ADR 0051): um ZIP com cada face do pedido em JPEG, com a sangria que a
 * MakePlayingCards pede, o pedido do MPC Autofill (pedido-mpc.xml), um verso neutro e um LEIA-ME.
 *
 * As faces são as mesmas do PDF (exportFaces.ts), na qualidade escolhida; aqui só ganham a
 * sangria: a cor medida da borda nas de borda e, nas sem borda, a beira da arte espelhada. O
 * canto arredondado da imagem do Scryfall, que a montagem deixa preto, é cheio com a beira da
 * carta antes (ver `fillCorners`, `edgeColor` e `bleedPixels` em src/lib/mpc.ts).
 */
import { bleedCanvas, bleedPixels, edgeColor, fillCorners, mpcOrders, safeFileName, type MpcCard } from "../lib/mpc";
import { buildZip, type ZipFile } from "../lib/zip";
import { mountFaces, type ExportProgress } from "./exportFaces";
import type { Entry, Side } from "./model";
import type { PrintFace, Quality } from "./printFaces";

/** Nome do arquivo com a data de hoje, por exemplo "proxinho-2026-12-02-imagens.zip". */
export function imagesFileName(now = new Date()): string {
  return `proxinho-${now.toISOString().slice(0, 10)}-imagens.zip`;
}

/** O nome de uma face: o da própria face nas de duas faces, o da carta nas outras. */
export function faceName(entry: Entry, side: Side, twoSided: boolean): string {
  const face = twoSided ? entry.card.faces?.[side] : undefined;
  return face?.name_pt ?? face?.name_en ?? entry.card.name_pt ?? entry.card.name_en;
}

function canvasOf(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("O navegador não deixou montar as imagens.");
  return { canvas, ctx };
}

function encode(canvas: HTMLCanvasElement, type: "image/jpeg" | "image/png"): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Falha ao montar uma imagem."))), type, 0.92),
  );
}

/**
 * A face com a sangria de 1/8 de polegada em cada lado, e o tamanho da imagem: os cantos pretos
 * da montagem cheios com a beira da carta e, em volta, a cor medida da borda ou, nas sem borda
 * (e nas de borda que não é de uma cor só), a beira da arte espelhada.
 */
export async function withBleed(face: PrintFace): Promise<{ image: Blob; width: number; height: number }> {
  const img = await createImageBitmap(face.image);
  try {
    const { width: w, height: h } = img;
    const { width, height, bleed, radius, rim } = bleedCanvas(w, h);
    const card = canvasOf(w, h);
    card.ctx.drawImage(img, 0, 0);
    const pixels = card.ctx.getImageData(0, 0, w, h).data;
    fillCorners(pixels, w, h, radius);
    const fill = face.border === "borderless" ? "mirror" : edgeColor(pixels, w, h, radius);
    const { canvas, ctx } = canvasOf(width, height);
    ctx.putImageData(new ImageData(bleedPixels(pixels, w, h, bleed, fill, rim), width, height), 0, 0);
    return { image: await encode(canvas, "image/jpeg"), width, height };
  } finally {
    img.close();
  }
}

/**
 * O verso comum das cartas de uma face: a marca de registro do Proxinho em ciano sobre a tinta
 * preta, com um filete. Neutro de propósito: não imita o verso oficial.
 */
export async function plainBack(width: number, height: number): Promise<Blob> {
  const { canvas, ctx } = canvasOf(width, height);
  ctx.fillStyle = "#111418";
  ctx.fillRect(0, 0, width, height);
  const inset = width * 0.09;
  ctx.strokeStyle = "#3a4450";
  ctx.lineWidth = width * 0.006;
  ctx.beginPath();
  ctx.roundRect(inset, inset, width - 2 * inset, height - 2 * inset, width * 0.035);
  ctx.stroke();
  // a marca de registro (src/components/RegMark.tsx), com 32 unidades de lado
  const unit = (width * 0.36) / 32;
  ctx.save();
  ctx.translate(width / 2 - 16 * unit, height / 2 - 16 * unit);
  ctx.scale(unit, unit);
  ctx.strokeStyle = ctx.fillStyle = "#0086c9";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(16, 16, 9, 0, 2 * Math.PI);
  ctx.moveTo(16, 1);
  ctx.lineTo(16, 31);
  ctx.moveTo(1, 16);
  ctx.lineTo(31, 16);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(16, 16, 4, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
  return encode(canvas, "image/png");
}

const pad = (n: number) => String(n).padStart(3, "0");

export interface ReadmeLine {
  quantity: number;
  name: string;
  files: string[];
}

/** O LEIA-ME do ZIP (CRLF, para o Bloco de Notas). */
export function readme(lines: ReadmeLine[], size: string, orders: string[], now: Date): string {
  const total = lines.reduce((n, l) => n + l.quantity, 0);
  return [
    "Proxinho: imagens para gráfica",
    `Gerado em ${now.toLocaleDateString("pt-BR")}. ${total} ${total === 1 ? "carta" : "cartas"}.`,
    "Conteúdo de fã gratuito e não oficial, permitido pela Política de Conteúdo de Fãs da Wizards. Não é aprovado nem endossado pela Wizards of the Coast. Uso pessoal, venda proibida.",
    "",
    "AS IMAGENS",
    `Cada face está na pasta imagens, em ${size} px: a carta de 63 × 88 mm com 3 mm de sangria em cada lado, como as gráficas pedem. O corte é na beira da carta, e a sangria some no corte. As cartas de duas faces têm a frente (a) e o verso (b).`,
    "",
    "NA MAKEPLAYINGCARDS, COM O MPC AUTOFILL",
    "1. Descompacte este ZIP numa pasta.",
    `2. Baixe o MPC Autofill (versão 4.7 ou mais nova) em github.com/chilli-axe/mpc-autofill e ponha o programa nessa pasta, junto do ${orders[0]}.`,
    '3. Rode o programa: ele lê o pedido, envia as imagens da pasta e monta o projeto em "Custom Game Cards (63 × 88 mm)", com o verso das cartas de duas faces na mesma carta e o verso.png nas outras.',
    "4. Confira o projeto no site antes de pagar.",
    ...(orders.length > 1
      ? [`O pedido passou de 612 cartas, o máximo de um projeto: são ${orders.length} pedidos (${orders.join(", ")}), um de cada vez.`]
      : []),
    "Para outro verso, troque o verso.png por uma imagem do mesmo tamanho, com o mesmo nome.",
    "",
    "EM OUTRA GRÁFICA",
    "Envie as imagens da pasta imagens como cartas de 63 × 88 mm com sangria, nas quantidades abaixo.",
    "",
    "AS CARTAS",
    ...lines.map((l) => `${l.quantity}× ${l.name}: ${l.files.join(", ")}`),
    "",
  ].join("\r\n");
}

/** O ZIP das imagens para gráfica. */
export async function exportImages(entries: Entry[], quality: Quality, onProgress: (p: ExportProgress) => void): Promise<Blob> {
  const now = new Date();
  const faces = await mountFaces(entries, quality, onProgress);
  const files: ZipFile[] = [];
  const cards: MpcCard[] = [];
  const lines: ReadmeLine[] = [];
  let size: { width: number; height: number } | null = null;
  let n = 0;
  for (const [i, { entry, side, face }] of faces.entries()) {
    onProgress({ phase: "imagens", done: i, total: faces.length });
    const twoSided = side === 1 || faces[i + 1]?.side === 1;
    if (side === 0) n++;
    const path = `imagens/${pad(n)}${twoSided ? (side ? "b" : "a") : ""} ${safeFileName(faceName(entry, side, twoSided))}.jpg`;
    const { image, width, height } = await withBleed(face);
    size ??= { width, height };
    files.push({ name: path, data: image });
    if (side === 1) {
      cards[cards.length - 1].back = path;
      lines[lines.length - 1].files.push(path);
    } else {
      cards.push({ front: path, quantity: entry.quantity, query: entry.card.name_en });
      lines.push({ quantity: entry.quantity, name: entry.card.name_pt ?? entry.card.name_en, files: [path] });
    }
  }
  if (!size) throw new Error("O pedido está vazio.");
  onProgress({ phase: "zip", done: 0, total: 1 });
  const orders = mpcOrders(cards, "verso.png");
  const names = orders.length === 1 ? ["pedido-mpc.xml"] : orders.map((_, i) => `pedido-mpc-${i + 1}.xml`);
  files.push({ name: "verso.png", data: await plainBack(size.width, size.height) });
  orders.forEach((xml, i) => files.push({ name: names[i], data: new Blob([xml], { type: "application/xml" }) }));
  const text = readme(lines, `${size.width} × ${size.height}`, names, now);
  files.push({ name: "LEIA-ME.txt", data: new Blob([text], { type: "text/plain" }) });
  const zip = await buildZip(files, now);
  onProgress({ phase: "zip", done: 1, total: 1 });
  return zip;
}
