/**
 * As imagens para gráfica (MakePlayingCards e as outras que imprimem cartas de 63 × 88 mm) e o
 * pedido do MPC Autofill, a ferramenta que a comunidade usa para montar o projeto na
 * MakePlayingCards (ADR 0051).
 *
 * - A MakePlayingCards pede, nas "Custom Game Cards (63 × 88 mm)", 1/8 de polegada de sangria em
 *   cada lado: uns 36 px a 300 dpi, numa imagem de 816 × 1111 px no mínimo. A carta montada tem
 *   745 × 1040 px (63 mm a 300 dpi) e ganha 36 px de cada lado (817 × 1112); na qualidade alta,
 *   1,6 vez tudo.
 * - O MPC Autofill (desde a versão 4.7) aceita no `<id>` de cada carta o caminho de um arquivo
 *   relativo à pasta do pedido (`<sourceType>Local File</sourceType>`): o XML aponta para as
 *   imagens do próprio ZIP. Cada cópia é uma "vaga" (slot); a carta de duas faces leva o verso na
 *   mesma vaga, e as outras levam o verso comum (`<cardback>`). O projeto tem no máximo 612
 *   cartas: um pedido maior sai em mais de um XML. O formato é o que o site do MPC Autofill gera
 *   (`downloadXML.ts`) e o programa lê (`order.py`), conferido no código deles em 02/12/2026.
 */

/** Sangria de 1/8 de polegada em px, na escala da carta de 745 px de largura. */
export const MPC_BLEED = 36;
/** O maior projeto da MakePlayingCards (e o limite do MPC Autofill). */
export const MPC_MAX = 612;
/** O papel padrão das cartas na MakePlayingCards (o mesmo do MPC Autofill). */
export const MPC_STOCK = "(S30) Standard Smooth";

/**
 * A imagem com sangria de uma carta de `width` × `height` px: o tamanho, a sangria (a de 1/8 de
 * polegada das gráficas, ou `bleed` px, como a do PDF), o raio do canto arredondado das imagens do
 * Scryfall (~31 px em 745) e a beira escura da digitalização (~5 px em 745, a sombra da carta
 * fotografada nas sem borda).
 */
export function bleedCanvas(width: number, height: number, bleed = Math.round(MPC_BLEED * (width / 745))) {
  const scale = width / 745;
  return { width: width + 2 * bleed, height: height + 2 * bleed, bleed, radius: 31 * scale, rim: Math.round(5 * scale) };
}

export type Rgb = readonly [number, number, number];

/**
 * Enche os cantos arredondados da carta (RGBA, `width` × `height`), onde a montagem deixa o preto
 * fora do arco, com a cor de uns pixels para dentro do arco, pelo raio: o canto fica da cor da
 * borda (ou da arte), sem o anel escuro do arco na sangria.
 */
export function fillCorners(px: Uint8ClampedArray, width: number, height: number, radius: number): void {
  const scale = radius / 31;
  const size = Math.ceil(radius);
  // o arco tem a borda suavizada sobre o preto e, nas sem borda, a beira escura da digitalização
  const edge = radius - 2 * scale;
  const from = radius - 7 * scale;
  const corners: [number, number, number, number][] = [
    [radius, radius, 0, 0],
    [width - radius, radius, width - size, 0],
    [radius, height - radius, 0, height - size],
    [width - radius, height - radius, width - size, height - size],
  ];
  for (const [cx, cy, x0, y0] of corners) {
    for (let y = y0; y < y0 + size; y++) {
      for (let x = x0; x < x0 + size; x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const d = Math.hypot(dx, dy);
        // só o lado de fora do arco (o canto do quadrado), nunca o miolo da carta
        if (d <= edge || dx * (x0 === 0 ? -1 : 1) < 0 || dy * (y0 === 0 ? -1 : 1) < 0) continue;
        const sx = Math.min(width - 1, Math.max(0, Math.floor(cx + (dx / d) * from)));
        const sy = Math.min(height - 1, Math.max(0, Math.floor(cy + (dy / d) * from)));
        const o = (y * width + x) * 4;
        const i = (sy * width + sx) * 4;
        px[o] = px[i];
        px[o + 1] = px[i + 1];
        px[o + 2] = px[i + 2];
        px[o + 3] = 255;
      }
    }
  }
}

/**
 * A cor da sangria de uma carta com borda: a mediana da faixa logo dentro da beira, nos quatro
 * lados, sem os cantos. Se a faixa não é de uma cor só (9 em 10 pixels a até 40 tons da mediana),
 * a arte vai até a beira, mesmo com os dados dizendo borda, e a sangria é o espelho (`"mirror"`).
 * Medida, e não a cor fixa do PDF: a borda branca vai do branco ao creme, e a prateada e a
 * dourada também passam por aqui.
 */
export function edgeColor(px: Uint8ClampedArray, width: number, height: number, radius: number): Rgb | "mirror" {
  const scale = radius / 31;
  const a = Math.round(4 * scale);
  const b = Math.round(10 * scale);
  const r = Math.ceil(radius);
  const samples: number[] = [];
  const take = (x: number, y: number) => samples.push((y * width + x) * 4);
  for (let y = a; y < b; y++)
    for (let x = r; x < width - r; x++) {
      take(x, y);
      take(x, height - 1 - y);
    }
  for (let x = a; x < b; x++)
    for (let y = r; y < height - r; y++) {
      take(x, y);
      take(width - 1 - x, y);
    }
  if (!samples.length) return "mirror";
  const median = [0, 1, 2].map((c) => {
    const hist = new Uint32Array(256);
    for (const o of samples) hist[px[o + c]]++;
    let seen = 0;
    for (let v = 0; v < 256; v++) if ((seen += hist[v]) * 2 >= samples.length) return v;
    return 255;
  }) as unknown as Rgb;
  let near = 0;
  for (const o of samples)
    if (Math.max(Math.abs(px[o] - median[0]), Math.abs(px[o + 1] - median[1]), Math.abs(px[o + 2] - median[2])) <= 40) near++;
  return near >= 0.9 * samples.length ? median : "mirror";
}

/**
 * A carta (RGBA) com `bleed` px de sangria em cada lado: a cor da borda em volta ou, nas sem
 * borda, a beira da carta espelhada. Esticar a carta inteira até a beira, como o PDF fazia, põe
 * uma cópia deslocada da arte na sangria, e a emenda cai bem no corte: com 3 mm, um corte fora do
 * lugar mostrava a beira da arte repetida. No espelho a arte continua sem emenda; ele começa
 * `rim` px para dentro, e esses pixels da carta também viram espelho, senão a beira escura da
 * digitalização saía dobrada, um filete escuro bem no corte.
 */
export function bleedPixels(
  card: Uint8ClampedArray,
  width: number,
  height: number,
  bleed: number,
  fill: Rgb | "mirror",
  rim = 0,
): Uint8ClampedArray<ArrayBuffer> {
  const W = width + 2 * bleed;
  const H = height + 2 * bleed;
  const out = new Uint8ClampedArray(W * H * 4);
  const reflect = (v: number, n: number) => {
    const k = Math.min(rim, Math.floor((n - 1) / 2));
    // espelho em volta da divisa entre o pixel k - 1 e o k (e a do outro lado)
    const m = v < k ? 2 * k - 1 - v : v > n - 1 - k ? 2 * (n - k) - 1 - v : v;
    return Math.min(n - 1, Math.max(0, m));
  };
  for (let y = 0; y < H; y++) {
    const cy = y - bleed;
    const row = y * W * 4;
    if (fill === "mirror") {
      const src = reflect(cy, height) * width * 4;
      for (let x = 0; x < W; x++) {
        const i = src + reflect(x - bleed, width) * 4;
        out.set(card.subarray(i, i + 4), row + x * 4);
      }
      continue;
    }
    for (let x = 0; x < W * 4; x += 4) {
      out[row + x] = fill[0];
      out[row + x + 1] = fill[1];
      out[row + x + 2] = fill[2];
      out[row + x + 3] = 255;
    }
    if (cy >= 0 && cy < height) out.set(card.subarray(cy * width * 4, (cy + 1) * width * 4), row + bleed * 4);
  }
  return out;
}

/**
 * Nome de arquivo seguro em qualquer sistema e no envio das gráficas: sem acentos, sem os
 * caracteres proibidos no Windows, com até 80 letras.
 */
export function safeFileName(name: string): string {
  const plain = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 ,.'()&!+-]+/g, "-")
    .replace(/\s+/g, " ")
    .replace(/^[\s.-]+|[\s.-]+$/g, "");
  return plain.slice(0, 80).replace(/[\s.-]+$/, "") || "carta";
}

export interface MpcCard {
  /** caminho da frente dentro do pedido */
  front: string;
  /** caminho do verso, nas cartas de duas faces */
  back?: string;
  quantity: number;
  /** o nome em inglês, que o MPC Autofill usa como busca */
  query: string;
}

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

const baseName = (path: string) => path.slice(path.lastIndexOf("/") + 1);

/** As cartas de uma face, agrupadas por imagem, com as vagas de cada uma (a vaga sem imagem fica de fora). */
function faceXml(slots: { image?: string; query: string }[]): string {
  const byImage = new Map<string, { query: string; slots: number[] }>();
  slots.forEach((s, i) => {
    if (!s.image) return;
    const at = byImage.get(s.image) ?? { query: s.query, slots: [] };
    at.slots.push(i);
    byImage.set(s.image, at);
  });
  return [...byImage]
    .map(
      ([image, { query, slots: list }]) =>
        `    <card>\n` +
        `      <id>${escape(image)}</id>\n` +
        `      <sourceType>Local File</sourceType>\n` +
        `      <slots>${list.join(",")}</slots>\n` +
        `      <name>${escape(baseName(image))}</name>\n` +
        `      <query>${escape(query.toLowerCase())}</query>\n` +
        `    </card>\n`,
    )
    .join("");
}

/**
 * Os pedidos do MPC Autofill: um XML para cada 612 cartas, com cada cópia numa vaga, o verso das
 * cartas de duas faces na mesma vaga da frente e o verso comum `cardback` nas outras (sem
 * `<backs>` quando nenhuma carta tem verso, como no site deles).
 */
export function mpcOrders(cards: MpcCard[], cardback: string): string[] {
  const all = cards.flatMap((c) => Array.from({ length: Math.max(0, c.quantity) }, () => c));
  const orders: string[] = [];
  for (let start = 0; start < all.length; start += MPC_MAX) {
    const chunk = all.slice(start, start + MPC_MAX);
    const fronts = faceXml(chunk.map((c) => ({ image: c.front, query: c.query })));
    const backs = faceXml(chunk.map((c) => ({ image: c.back, query: c.query })));
    orders.push(
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<order>\n` +
        `  <details>\n` +
        `    <quantity>${chunk.length}</quantity>\n` +
        `    <stock>${MPC_STOCK}</stock>\n` +
        `    <foil>false</foil>\n` +
        `  </details>\n` +
        `  <fronts>\n${fronts}  </fronts>\n` +
        (backs ? `  <backs>\n${backs}  </backs>\n` : "") +
        `  <cardback>${escape(cardback)}</cardback>\n` +
        `</order>\n`,
    );
  }
  return orders;
}
