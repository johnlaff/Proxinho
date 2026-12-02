import { describe, expect, it } from "vitest";
import { bleedColor, bleedFor, faceBleed, facePlacement, gridFor } from "../../src/lib/pdf";

describe("grade do PDF", () => {
  it("cabe 3 × 3 cartas de 63 × 88 mm na A4 e na Carta", () => {
    for (const paper of ["a4", "letter"] as const) {
      for (const mode of ["sleeve", "full"] as const) {
        const g = gridFor({ paper, mode, shrink: false });
        // impressoras caseiras não imprimem nos últimos ~4 mm de cada borda
        expect(g.x0).toBeGreaterThanOrEqual(4);
        expect(g.y0).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it("usa o tamanho oficial no modo sleeve", () => {
    const g = gridFor({ paper: "a4", mode: "sleeve", shrink: false });
    expect([g.cw, g.ch, g.bleed]).toEqual([63, 88, 0]);
  });

  it("reduz 0,5 mm quando pedido", () => {
    const g = gridFor({ paper: "a4", mode: "sleeve", shrink: true });
    expect([g.cw, g.ch]).toEqual([62.5, 87.5]);
  });

  it("põe atrás da carta a cor da borda, e nada sem sangria", () => {
    const g = gridFor({ paper: "a4", mode: "full", shrink: false });
    expect(bleedColor("black", g)).toEqual([0.05, 0.05, 0.05]);
    expect(bleedColor("white", g)).toEqual([0.96, 0.95, 0.93]);
    // (a sem borda traz a sangria na imagem; o preto fica por baixo)
    expect(bleedColor("borderless", g)).toEqual([0.05, 0.05, 0.05]);
    expect(bleedColor("borderless", gridFor({ paper: "a4", mode: "sleeve", shrink: false }))).toBeNull();
  });

  it("refaz com sangria só as sem borda e as de borda branca, cobrindo a célula", () => {
    expect(faceBleed("black", 2)).toBeNull();
    expect(faceBleed("borderless", 0)).toBeNull();
    // 2 mm numa carta de 745 px (63 mm) são 23,65 px: para cima, senão sobra um filete da célula
    expect(faceBleed("borderless", 2)?.(745)).toBe(24);
    expect(faceBleed("white", 1)?.(745)).toBe(12);
    // na qualidade alta, 1,6 vez
    expect(faceBleed("borderless", 2)?.(1192)).toBe(38);
  });

  it("põe a carta da imagem com sangria exatamente entre as marcas de corte", () => {
    for (const paper of ["a4", "letter"] as const) {
      const g = gridFor({ paper, mode: "full", shrink: false });
      for (const width of [745, 1192]) {
        const height = Math.round((width * 1040) / 745);
        const bleed = faceBleed("borderless", g.bleed)!(width);
        const r = facePlacement(g, { width: width + 2 * bleed, height: height + 2 * bleed }, bleed);
        // a carta (sem a sangria da imagem) começa e acaba nas marcas de corte
        expect(r.x + (bleed * r.width) / (width + 2 * bleed)).toBeCloseTo(g.bleed, 9);
        expect(r.x + r.width - (bleed * r.width) / (width + 2 * bleed)).toBeCloseTo(g.bleed + g.cw, 9);
        expect(r.y + (bleed * r.height) / (height + 2 * bleed)).toBeCloseTo(g.bleed, 9);
        expect(r.y + r.height - (bleed * r.height) / (height + 2 * bleed)).toBeCloseTo(g.bleed + g.ch, 9);
        // e a sangria cobre a célula inteira, passando dela no máximo um décimo de milímetro
        expect(r.x).toBeLessThanOrEqual(0);
        expect(r.y).toBeLessThanOrEqual(0);
        expect(r.x + r.width).toBeGreaterThanOrEqual(g.cellW);
        expect(r.y + r.height).toBeGreaterThanOrEqual(g.cellH);
        expect(Math.max(-r.x, -r.y, r.x + r.width - g.cellW, r.y + r.height - g.cellH)).toBeLessThan(0.1);
      }
    }
    // sem sangria na imagem, a carta ocupa o lugar dela
    const g = gridFor({ paper: "a4", mode: "full", shrink: false });
    const r = facePlacement(g, { width: 745, height: 1040 });
    [r.x, r.y, r.width, r.height].forEach((v, i) => expect(v).toBeCloseTo([2, 2, 63, 88][i], 9));
  });

  it("usa sangria menor na folha Carta", () => {
    expect(bleedFor({ paper: "a4", mode: "full", shrink: false })).toBe(2);
    expect(bleedFor({ paper: "letter", mode: "full", shrink: false })).toBe(1);
  });
});
