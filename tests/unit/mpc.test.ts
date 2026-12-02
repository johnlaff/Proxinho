import { describe, expect, it } from "vitest";
import { bleedCanvas, bleedPixels, edgeColor, fillCorners, mpcOrders, safeFileName } from "../../src/lib/mpc";

/** As cartas de uma seção do pedido: o `<id>`, as vagas e a busca de cada uma. */
function cardsOf(xml: string, section: "fronts" | "backs") {
  const body = xml.match(new RegExp(`<${section}>([\\s\\S]*?)</${section}>`))?.[1] ?? "";
  return [...body.matchAll(/<card>([\s\S]*?)<\/card>/g)].map(([, c]) => ({
    id: c.match(/<id>(.*)<\/id>/)![1],
    slots: c.match(/<slots>(.*)<\/slots>/)![1],
    name: c.match(/<name>(.*)<\/name>/)![1],
    query: c.match(/<query>(.*)<\/query>/)![1],
  }));
}

const tag = (xml: string, name: string) => xml.match(new RegExp(`<${name}>(.*)</${name}>`))?.[1];

describe("imagens para gráfica", () => {
  it("põe 1/8 de polegada de sangria, acima do mínimo da MakePlayingCards", () => {
    // a carta de 63 mm a 300 dpi
    const padrao = bleedCanvas(745, 1040);
    expect(padrao).toMatchObject({ width: 817, height: 1112, bleed: 36, radius: 31, rim: 5 });
    // o mínimo das "Custom Game Cards (63 × 88 mm)"
    expect(padrao.width).toBeGreaterThanOrEqual(816);
    expect(padrao.height).toBeGreaterThanOrEqual(1111);
    // na qualidade alta, tudo 1,6 vez
    const alta = bleedCanvas(1192, 1664);
    expect(alta.bleed).toBe(58);
    expect([alta.width, alta.height]).toEqual([1308, 1780]);
    expect(alta.radius).toBeCloseTo(31 * 1.6, 5);
  });

  it("tira dos nomes de arquivo os acentos e o que o Windows recusa", () => {
    expect(safeFileName("Água Benta")).toBe("Agua Benta");
    expect(safeFileName("Jace, o Escultor da Mente")).toBe("Jace, o Escultor da Mente");
    expect(safeFileName("Fogo // Gelo")).toBe("Fogo - Gelo");
    expect(safeFileName('Que? "Isso": <a>|b*')).toBe("Que- -Isso- -a-b");
    expect(safeFileName("Ação Çapão ñ")).toBe("Acao Capao n");
    expect(safeFileName("...")).toBe("carta");
    expect(safeFileName("A".repeat(120))).toHaveLength(80);
  });
});

describe("pedido do MPC Autofill", () => {
  it("põe cada cópia numa vaga, com o verso comum nas cartas de uma face", () => {
    const [xml, ...rest] = mpcOrders(
      [
        { front: "imagens/001 Sol Ring.jpg", quantity: 1, query: "Sol Ring" },
        { front: "imagens/002 Forest.jpg", quantity: 3, query: "Forest" },
      ],
      "verso.png",
    );
    expect(rest).toEqual([]);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<order>')).toBe(true);
    expect(tag(xml, "quantity")).toBe("4");
    expect(tag(xml, "stock")).toBe("(S30) Standard Smooth");
    expect(tag(xml, "foil")).toBe("false");
    expect(tag(xml, "cardback")).toBe("verso.png");
    expect(cardsOf(xml, "fronts")).toEqual([
      { id: "imagens/001 Sol Ring.jpg", slots: "0", name: "001 Sol Ring.jpg", query: "sol ring" },
      { id: "imagens/002 Forest.jpg", slots: "1,2,3", name: "002 Forest.jpg", query: "forest" },
    ]);
    // sem verso nenhum, sem a seção (como o site do MPC Autofill)
    expect(xml).not.toContain("<backs>");
    // a imagem é um arquivo da pasta do pedido
    expect(xml.match(/<sourceType>Local File<\/sourceType>/g)).toHaveLength(2);
  });

  it("leva o verso das cartas de duas faces na mesma vaga da frente", () => {
    const [xml] = mpcOrders(
      [
        { front: "imagens/001 Forest.jpg", quantity: 1, query: "Forest" },
        { front: "imagens/002a Delver.jpg", back: "imagens/002b Insectile.jpg", quantity: 2, query: "Delver of Secrets" },
      ],
      "verso.png",
    );
    expect(cardsOf(xml, "fronts").map((c) => c.slots)).toEqual(["0", "1,2"]);
    expect(cardsOf(xml, "backs")).toEqual([
      { id: "imagens/002b Insectile.jpg", slots: "1,2", name: "002b Insectile.jpg", query: "delver of secrets" },
    ]);
  });

  it("escapa o XML", () => {
    const [xml] = mpcOrders([{ front: "imagens/001 Tom & Jerry's <x>.jpg", quantity: 1, query: 'Say "Hi"' }], "verso.png");
    expect(xml).toContain("<id>imagens/001 Tom &amp; Jerry&apos;s &lt;x&gt;.jpg</id>");
    expect(xml).toContain("<query>say &quot;hi&quot;</query>");
  });

  it("parte em mais de um pedido acima de 612 cartas, com as vagas de cada um a partir do zero", () => {
    const orders = mpcOrders(
      [
        { front: "imagens/001 Plains.jpg", quantity: 600, query: "Plains" },
        { front: "imagens/002a Frente.jpg", back: "imagens/002b Verso.jpg", quantity: 20, query: "Two Sided" },
      ],
      "verso.png",
    );
    expect(orders).toHaveLength(2);
    expect(tag(orders[0], "quantity")).toBe("612");
    expect(tag(orders[1], "quantity")).toBe("8");
    const first = cardsOf(orders[0], "fronts");
    expect(first[1].slots.split(",")).toHaveLength(12);
    expect(first[1].slots.startsWith("600,")).toBe(true);
    expect(cardsOf(orders[0], "backs")[0].slots).toBe(first[1].slots);
    expect(cardsOf(orders[1], "fronts")).toEqual([
      { id: "imagens/002a Frente.jpg", slots: "0,1,2,3,4,5,6,7", name: "002a Frente.jpg", query: "two sided" },
    ]);
  });

  it("não faz pedido sem cartas", () => {
    expect(mpcOrders([], "verso.png")).toEqual([]);
    expect(mpcOrders([{ front: "a.jpg", quantity: 0, query: "a" }], "verso.png")).toEqual([]);
  });
});

/** Uma carta RGBA de `w` × `h` em que cada pixel guarda a própria posição (x no R, y no G). */
function positions(w: number, h: number) {
  const px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      px.set([x, y, 7, 255], o);
    }
  return px;
}
const at = (px: Uint8ClampedArray, w: number, x: number, y: number) => [...px.subarray((y * w + x) * 4, (y * w + x) * 4 + 4)];

describe("sangria das imagens", () => {
  it("põe a cor da borda em volta da carta, com a carta inteira no meio", () => {
    const card = positions(6, 4);
    const out = bleedPixels(card, 6, 4, 2, [13, 13, 13]);
    expect(out.length).toBe(10 * 8 * 4);
    expect(at(out, 10, 0, 0)).toEqual([13, 13, 13, 255]);
    expect(at(out, 10, 9, 7)).toEqual([13, 13, 13, 255]);
    expect(at(out, 10, 1, 3)).toEqual([13, 13, 13, 255]);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) expect(at(out, 10, x + 2, y + 2)).toEqual([x, y, 7, 255]);
  });

  it("espelha a beira da arte nas sem borda, sem emenda no corte", () => {
    const card = positions(6, 4);
    const out = bleedPixels(card, 6, 4, 2, "mirror");
    // a coluna logo fora do corte repete a primeira da carta, e a seguinte, a segunda
    expect(at(out, 10, 1, 2)).toEqual([0, 0, 7, 255]);
    expect(at(out, 10, 0, 2)).toEqual([1, 0, 7, 255]);
    expect(at(out, 10, 8, 3)).toEqual([5, 1, 7, 255]);
    expect(at(out, 10, 9, 3)).toEqual([4, 1, 7, 255]);
    // no canto, as duas coisas
    expect(at(out, 10, 0, 0)).toEqual([1, 1, 7, 255]);
    expect(at(out, 10, 9, 7)).toEqual([4, 2, 7, 255]);
    expect(at(out, 10, 4, 4)).toEqual([2, 2, 7, 255]);
  });

  it("começa o espelho para dentro da beira escura da digitalização, que também vira espelho", () => {
    const card = positions(10, 8);
    const out = bleedPixels(card, 10, 8, 3, "mirror", 2);
    const W = 16;
    // a carta começa em x = 3: os 2 px da beira (x 0 e 1 da carta) e a sangria espelham a partir do x 2
    expect([0, 1, 2, 3, 4, 5, 6].map((x) => at(out, W, x, 5)[0])).toEqual([6, 5, 4, 3, 2, 2, 3]);
    // do outro lado, o mesmo: os x 8 e 9 da carta saem e o espelho parte do x 7
    expect([9, 10, 11, 12, 13, 14, 15].map((x) => at(out, W, x, 5)[0])).toEqual([6, 7, 7, 6, 5, 4, 3]);
    // e na vertical também
    expect([0, 1, 2, 3, 4, 5].map((y) => at(out, W, 8, y)[1])).toEqual([6, 5, 4, 3, 2, 2]);
  });

  it("mede a cor da borda e desiste dela quando a beira não é de uma cor só", () => {
    const w = 120;
    const h = 160;
    const px = new Uint8ClampedArray(w * h * 4);
    const paint = (fn: (x: number, y: number) => number[]) => {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.set([...fn(x, y), 255], (y * w + x) * 4);
    };
    // borda creme de 20 px com um grão leve e a arte colorida no meio
    paint((x, y) => (Math.min(x, y, w - 1 - x, h - 1 - y) < 20 ? [236 + ((x * 7 + y) % 5), 230, 218] : [40, 120, 200]));
    expect(edgeColor(px, w, h, 31)).toEqual([238, 230, 218]);
    // a arte até a beira, metade clara e metade escura (dados dizendo borda numa carta sem borda)
    paint((x, y) => (y < h / 2 ? [230, 230, 230] : [10, 10, 10]));
    expect(edgeColor(px, w, h, 31)).toBe("mirror");
  });

  it("enche o canto preto de fora do arco com a beira da carta, sem mexer no miolo", () => {
    const w = 120;
    const h = 160;
    const px = new Uint8ClampedArray(w * h * 4);
    const radius = 31;
    // a carta é cinza 200 com os cantos pretos fora do arco, como sai da montagem
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const cx = x < radius ? radius : x >= w - radius ? w - radius : x + 0.5;
        const cy = y < radius ? radius : y >= h - radius ? h - radius : y + 0.5;
        const v = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > radius ? 13 : 200;
        px.set([v, v, v, 255], (y * w + x) * 4);
      }
    const before = px.slice();
    fillCorners(px, w, h, radius);
    for (const [x, y] of [
      [0, 0],
      [w - 1, 0],
      [0, h - 1],
      [w - 1, h - 1],
      [5, 3],
      [w - 9, h - 2],
    ])
      expect(at(px, w, x, y)).toEqual([200, 200, 200, 255]);
    // nada mudou fora dos quatro cantos
    let changed = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const o = (y * w + x) * 4;
        if (px[o] !== before[o]) {
          changed++;
          expect(Math.min(x, w - 1 - x)).toBeLessThan(radius);
          expect(Math.min(y, h - 1 - y)).toBeLessThan(radius);
        }
      }
    expect(changed).toBeGreaterThan(4 * 150);
  });
});
