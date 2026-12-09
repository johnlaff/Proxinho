import { afterEach, describe, expect, it, vi } from "vitest";
import { edhrecSource, htmlText, importDeck, ImportError, tappedoutBoard } from "../../worker/importers";

afterEach(() => vi.unstubAllGlobals());

describe("importDeck", () => {
  it("recusa sites fora da lista (o Worker não é um proxy aberto)", async () => {
    await expect(importDeck("https://exemplo.com/deck/1")).rejects.toBeInstanceOf(ImportError);
  });

  it("lê um deck público do Archidekt e ignora o maybeboard", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          name: "Kona",
          categories: [
            { name: "Commander", includedInDeck: true, isPremier: true },
            { name: "Maybeboard", includedInDeck: false },
          ],
          cards: [
            {
              quantity: 1,
              categories: ["Commander"],
              card: { oracleCard: { name: "Kona, Rescue Beastie" }, edition: { editioncode: "dsk" }, collectorNumber: "299" },
            },
            {
              quantity: 1,
              categories: ["Ramp"],
              card: { oracleCard: { name: "Sol Ring" }, edition: { editioncode: "c21" }, collectorNumber: "263" },
            },
            {
              quantity: 1,
              categories: ["Maybeboard"],
              card: { oracleCard: { name: "Talvez" }, edition: { editioncode: "x" }, collectorNumber: "1" },
            },
          ],
        }),
      ),
    );
    const deck = await importDeck("https://archidekt.com/decks/28326108/kona");
    expect(deck.source).toBe("Archidekt");
    expect(deck.cards.map((c) => c.name)).toEqual(["Kona, Rescue Beastie", "Sol Ring"]);
    expect(deck.cards[0].section).toBe("commander");
  });

  /** Um fetch falso que guarda os endereços pedidos e responde sempre o mesmo. */
  function serve(body: () => Response) {
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        urls.push(url);
        return body();
      }),
    );
    return urls;
  }

  it("lê o deck do Scryfall pela exportação, com a impressão só quando a pessoa a escolheu", async () => {
    const card = (name: string, set: string, collector_number: string) => ({ name, set, collector_number });
    const urls = serve(() =>
      Response.json({
        name: "Gerrard",
        entries: {
          outside: [{ count: 1, card_digest: card("Wish", "c19", "1") }],
          maybeboard: [{ count: 1, card_digest: card("Talvez", "c19", "2") }],
          nonlands: [
            { count: 1, printing_specified: false, card_digest: card("Sol Ring", "c21", "263") },
            { count: 1, card_digest: null },
          ],
          lands: [{ count: 10, printing_specified: true, card_digest: card("Plains", "unf", "235") }],
          commanders: [{ count: 1, printing_specified: true, card_digest: card("Gerrard, Weatherlight Hero", "c19", "41") }],
        },
      }),
    );
    const deck = await importDeck("https://scryfall.com/@alguem/decks/BF3EAEF7-d98c-4615-8460-5a56d0fbb00a?as=visual");
    expect(urls).toEqual(["https://api.scryfall.com/decks/bf3eaef7-d98c-4615-8460-5a56d0fbb00a/export/json"]);
    expect(deck.source).toBe("Scryfall");
    // o comandante primeiro, o de fora do jogo no sideboard, sem o maybeboard e sem a vaga vazia
    expect(deck.cards).toEqual([
      { quantity: 1, name: "Gerrard, Weatherlight Hero", set: "c19", number: "41", section: "commander" },
      { quantity: 1, name: "Sol Ring", section: "main" },
      { quantity: 10, name: "Plains", set: "unf", number: "235", section: "main" },
      { quantity: 1, name: "Wish", section: "side" },
    ]);
  });

  it("explica quando o deck do Scryfall não é público", async () => {
    serve(() => Response.json({ object: "error" }, { status: 404 }));
    await expect(importDeck("https://scryfall.com/@a/decks/bf3eaef7-d98c-4615-8460-5a56d0fbb00a")).rejects.toMatchObject({
      status: 404,
      message: "Não achamos esse deck no Scryfall. Confira se ele é público.",
    });
    // link de carta, e não de deck: nem chega a pedir
    const urls = serve(() => Response.json({}));
    await expect(importDeck("https://scryfall.com/card/c21/263/sol-ring")).rejects.toMatchObject({ status: 400 });
    expect(urls).toEqual([]);
  });

  const BOARD = `
    <h3>Planeswalker (2)</h3><ul class="tappedout-boardlist">
      <li class="tappedout-member" id="a"> 1x <span><a rel="popover" class="card-link card-hover" href="x">Elspeth, Sun&#x27;s Champion</a><span class="screen"></span></span></li>
      <li class="tappedout-member" id="b"> 1x <span><a class="card-link" href="x">Jace &amp; Vraska</a></span></li>
    </ul>
    <h3>Commander</h3><ul><li class="tappedout-member"> 1x <span><a class="card-link" href="x">Atraxa, Praetors&#x27; Voice</a></span></li></ul>
    <h3 class="tappedout-margin;">Land (10)</h3><ul><li class="tappedout-member"> 10x <span><a class="card-link" href="x">Forest</a></span></li></ul>
    <h3>Sideboard</h3><ul><li class="tappedout-member"> 2x <span><a class="card-link" href="x">Naturalize</a></span></li></ul>
    <h3>Maybeboard</h3><ul><li class="tappedout-member"> 1x <span><a class="card-link" href="x">Talvez</a></span></li></ul>`;

  it("lê o deck do TappedOut pelo widget, com as seções dos títulos", async () => {
    expect(tappedoutBoard(BOARD).map((c) => `${c.quantity} ${c.name} ${c.section}`)).toEqual([
      "1 Elspeth, Sun's Champion main",
      "1 Jace & Vraska main",
      "1 Atraxa, Praetors' Voice commander",
      "10 Forest main",
      "2 Naturalize side",
    ]);
    const urls = serve(() => Response.json({ title: "Atraxa &amp; Amigos", board: BOARD }));
    const deck = await importDeck("https://tappedout.net/mtg-decks/atraxa-superfriends/?cb=123");
    expect(urls).toEqual(["https://tappedout.net/api/deck/widget/?deck=atraxa-superfriends"]);
    expect(deck.name).toBe("Atraxa & Amigos");
    expect(deck.cards[0]).toEqual({ quantity: 1, name: "Atraxa, Praetors' Voice", section: "commander" });
    expect(deck.cards.at(-1)?.section).toBe("side");
  });

  it("explica quando o TappedOut não acha o deck ou não deixa ler", async () => {
    serve(() => Response.json({ errors: { __all__: ["Couldn't find deck"] } }, { status: 400 }));
    await expect(importDeck("https://tappedout.net/mtg-decks/nao-existe/")).rejects.toMatchObject({ status: 404 });
    // o desafio do Cloudflare, se um dia ele vier também no widget
    serve(() => new Response("<!DOCTYPE html><title>Just a moment...</title>", { status: 403, headers: { "content-type": "text/html" } }));
    await expect(importDeck("https://tappedout.net/mtg-decks/algum/")).rejects.toMatchObject({
      status: 422,
      message: expect.stringContaining("cole no campo “Lista ou link do deck”"),
    });
  });

  it("acha a lista do EDHREC pelo link do deck médio, da página do comandante ou do deck de jogador", () => {
    const avg = "https://json.edhrec.com/pages/average-decks/";
    expect(edhrecSource("/average-decks/atraxa-praetors-voice")).toBe(`${avg}atraxa-praetors-voice.json`);
    expect(edhrecSource("/average-decks/atraxa-praetors-voice/budget")).toBe(`${avg}atraxa-praetors-voice/budget.json`);
    expect(edhrecSource("/commanders/atraxa-praetors-voice/infect/budget/average-deck")).toBe(
      `${avg}atraxa-praetors-voice/infect/budget.json`,
    );
    expect(edhrecSource("/commanders/atraxa-praetors-voice/average-deck")).toBe(`${avg}atraxa-praetors-voice.json`);
    // a página do comandante leva ao deck médio dele
    expect(edhrecSource("/commanders/atraxa-praetors-voice")).toBe(`${avg}atraxa-praetors-voice.json`);
    expect(edhrecSource("/deckpreview/MPMLU-Le9Es-dHxG6EyRCg")).toBe("https://edhrec.com/api/deckpreview/MPMLU-Le9Es-dHxG6EyRCg");
    for (const path of ["/cards/sol-ring", "/commanders", "/average-decks", "/commanders/a/b/c/d", "/average-decks/Atraxa%20X"]) {
      expect(edhrecSource(path)).toBeNull();
    }
  });

  it("lê o deck médio do EDHREC, com o comandante na frente", async () => {
    const urls = serve(() =>
      Response.json({
        header: "Average Deck for Atraxa, Praetors' Voice - Budget",
        deck: {
          commander: ["Atraxa, Praetors' Voice"],
          commander_v2: [["Atraxa, Praetors' Voice", 1]],
          cards: {
            Artifact: [["Sol Ring", 1]],
            Land: [
              ["Forest", 4],
              ["Command Tower", 1],
            ],
          },
        },
      }),
    );
    const deck = await importDeck("https://edhrec.com/commanders/atraxa-praetors-voice/budget/average-deck");
    expect(urls).toEqual(["https://json.edhrec.com/pages/average-decks/atraxa-praetors-voice/budget.json"]);
    expect(deck.name).toBe("Atraxa, Praetors' Voice - Budget (deck médio)");
    expect(deck.source).toBe("EDHREC");
    expect(deck.cards.map((c) => `${c.quantity} ${c.name} ${c.section}`)).toEqual([
      "1 Atraxa, Praetors' Voice commander",
      "1 Sol Ring main",
      "4 Forest main",
      "1 Command Tower main",
    ]);
    // o que não existe o depósito do EDHREC responde com 403
    serve(() => new Response("<Error><Code>AccessDenied</Code></Error>", { status: 403 }));
    await expect(importDeck("https://edhrec.com/average-decks/nao-existe")).rejects.toMatchObject({ status: 404 });
  });

  it("lê o cubo do CubeCobra, juntando as cópias repetidas", async () => {
    const urls = serve(() => new Response("Sol Ring\nForest\r\nForest\n\nFire // Ice\n"));
    const deck = await importDeck("https://cubecobra.com/cube/list/LSVCube?view=table");
    expect(urls).toEqual(["https://cubecobra.com/cube/api/cubelist/LSVCube"]);
    expect(deck).toEqual({
      name: "LSVCube",
      source: "CubeCobra",
      cards: [
        { quantity: 1, name: "Sol Ring", section: "main" },
        { quantity: 2, name: "Forest", section: "main" },
        { quantity: 1, name: "Fire // Ice", section: "main" },
      ],
    });
  });

  it("diz como copiar a lista nos sites que não deixam ler, sem pedir nada a eles", async () => {
    const urls = serve(() => new Response("", { status: 403 }));
    for (const link of [
      "https://www.mtggoldfish.com/deck/8060017#paper",
      "https://deckstats.net/decks/1/2-deck/en",
      "https://www.ligamagic.com.br/?view=dks/deck&id=1000000",
      "https://moxfield.com/decks/abc",
    ]) {
      await expect(importDeck(link)).rejects.toMatchObject({
        status: 422,
        message: expect.stringContaining("cole no campo “Lista ou link do deck”"),
      });
    }
    // só o Moxfield é tentado: ele recusa hoje, mas a resposta pode mudar
    expect(urls).toEqual(["https://api2.moxfield.com/v3/decks/all/abc"]);
    await expect(importDeck("https://exemplo.com/deck/1")).rejects.toMatchObject({
      status: 400,
      message:
        "Importamos links do Archidekt, do Scryfall, do TappedOut, do EDHREC e do CubeCobra. De outros sites, copie a lista e cole no campo “Lista ou link do deck”.",
    });
  });

  it("desiste do site que não responde a tempo e do deck vazio", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
      }),
    );
    await expect(importDeck("https://archidekt.com/decks/1")).rejects.toMatchObject({
      status: 504,
      message: "O Archidekt não respondeu a tempo. Tente de novo em instantes.",
    });
    serve(() => new Response(""));
    await expect(importDeck("https://cubecobra.com/cube/overview/vazio")).rejects.toMatchObject({ status: 422 });
  });

  it("tira as marcas e as entidades do HTML", () => {
    expect(htmlText("<b>Sun&#x27;s</b> &amp; Moon&#39;s &quot;x&quot; &nbsp; &bogus; &#0;")).toBe("Sun's & Moon's \"x\" &bogus; &#0;");
    // a marca escrita com entidades não volta como marca
    expect(htmlText("&lt;script&gt;alert(1)&lt;/script&gt; <scr<b>ipt>x")).toBe("scriptalert(1)/script x");
  });
});
