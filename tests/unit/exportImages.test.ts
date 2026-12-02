import { describe, expect, it } from "vitest";
import { faceName, imagesFileName, readme } from "../../src/app/exportImages";
import type { Entry } from "../../src/app/model";
import type { CardRecord, PtFace } from "../../src/engine/types";

const face = (name_en: string, name_pt: string | null): PtFace => ({
  name_en,
  name_pt,
  type_pt: null,
  text_pt: null,
  flavor_pt: null,
  mana_cost: null,
});

function entry(name_en: string, name_pt: string | null, faces: PtFace[] = []): Entry {
  const card: CardRecord = {
    oracle_id: `o-${name_en}`,
    name_en,
    name_pt,
    source: "arena",
    text_print: null,
    faces,
    pt_print: null,
    layout: null,
    type_line: null,
  };
  return { key: name_en, query: name_en, quantity: 1, section: "main", card, prints: [], choice: { kind: "auto" } } as unknown as Entry;
}

describe("imagens para gráfica: nomes e LEIA-ME", () => {
  it("dá ao ZIP o nome com a data", () => {
    expect(imagesFileName(new Date("2026-12-02T15:00:00Z"))).toBe("proxinho-2026-12-02-imagens.zip");
  });

  it("chama cada face das cartas de duas faces pelo nome dela, e as outras pelo nome da carta", () => {
    const delver = entry("Delver of Secrets // Insectile Aberration", "Espreitador de Segredos // Aberração Insetoide", [
      face("Delver of Secrets", "Espreitador de Segredos"),
      face("Insectile Aberration", "Aberração Insetoide"),
    ]);
    expect(faceName(delver, 0, true)).toBe("Espreitador de Segredos");
    expect(faceName(delver, 1, true)).toBe("Aberração Insetoide");
    // a Aventura tem duas faces no texto, mas é uma carta só
    const adventure = entry("Bonecrusher Giant // Stomp", "Gigante Esmaga-ossos // Pisotear", [
      face("Bonecrusher Giant", null),
      face("Stomp", null),
    ]);
    expect(faceName(adventure, 0, false)).toBe("Gigante Esmaga-ossos // Pisotear");
    // sem o nome em PT, o inglês
    expect(faceName(entry("Sol Ring", null), 0, false)).toBe("Sol Ring");
    expect(faceName(entry("X // Y", null, [face("X", null), face("Y", null)]), 1, true)).toBe("Y");
  });

  it("escreve o LEIA-ME com o aviso de conteúdo de fã, os passos e as cartas", () => {
    const text = readme(
      [
        { quantity: 1, name: "Anel Solar", files: ["imagens/001 Anel Solar.jpg"] },
        {
          quantity: 2,
          name: "Espreitador de Segredos",
          files: ["imagens/002a Espreitador de Segredos.jpg", "imagens/002b Aberracao Insetoide.jpg"],
        },
      ],
      "817 × 1112",
      ["pedido-mpc.xml"],
      new Date(2026, 11, 2),
    );
    const lines = text.split("\r\n");
    // CRLF em tudo, para o Bloco de Notas
    expect(text.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    expect(lines[1]).toBe("Gerado em 02/12/2026. 3 cartas.");
    expect(text).toContain("Conteúdo de fã gratuito e não oficial");
    expect(text).toContain("817 × 1112 px");
    expect(text).toContain("junto do pedido-mpc.xml");
    expect(text).not.toContain("612 cartas");
    expect(lines).toContain("1× Anel Solar: imagens/001 Anel Solar.jpg");
    expect(lines).toContain("2× Espreitador de Segredos: imagens/002a Espreitador de Segredos.jpg, imagens/002b Aberracao Insetoide.jpg");
    // nunca duas linhas em branco seguidas
    expect(text).not.toContain("\r\n\r\n\r\n");
  });

  it("explica os pedidos partidos acima de 612 cartas", () => {
    const text = readme(
      [{ quantity: 700, name: "Planície", files: ["imagens/001 Planicie.jpg"] }],
      "817 × 1112",
      ["pedido-mpc-1.xml", "pedido-mpc-2.xml"],
      new Date(),
    );
    expect(text).toContain("junto do pedido-mpc-1.xml");
    expect(text).toContain("são 2 pedidos (pedido-mpc-1.xml, pedido-mpc-2.xml), um de cada vez");
  });
});
