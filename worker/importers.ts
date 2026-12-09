/**
 * Importadores de deck por URL (ADRs 0003 e 0052).
 *
 * Só falamos com hosts conhecidos (lista fechada), e o endereço de cada leitura é montado
 * aqui, a partir de um código conferido do link: o Worker não vira proxy aberto. Os sites
 * que recusam quem não é navegador (o Moxfield, e o MTGGoldfish, o Deckstats e a Liga Magic,
 * atrás do desafio do Cloudflare) ganham a explicação de como copiar a lista e colar.
 */

export interface ImportedCard {
  quantity: number;
  name: string;
  set?: string;
  number?: string;
  section: "commander" | "main" | "side";
}

export interface ImportedDeck {
  name: string;
  source: string;
  cards: ImportedCard[];
}

export class ImportError extends Error {
  constructor(
    message: string,
    public status = 422,
  ) {
    super(message);
  }
}

const UA = "Proxinho/1.0 (+https://proxinho.johnlaff.com)";
/** Quanto esperamos cada site antes de desistir. */
const TIMEOUT_MS = 15_000;
const PASTE = "copie a lista e cole no campo “Lista ou link do deck”.";

/** Os sites que lemos (o Moxfield a gente tenta, mas ele recusa), na ordem das mensagens. */
export const IMPORT_SITES = ["Archidekt", "Scryfall", "TappedOut", "EDHREC", "CubeCobra"] as const;

async function get(url: string, site: string, accept = "application/json"): Promise<Response> {
  try {
    return await fetch(url, { headers: { "user-agent": UA, accept }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (err) {
    if ((err as Error).name === "TimeoutError") throw new ImportError(`O ${site} não respondeu a tempo. Tente de novo em instantes.`, 504);
    throw new ImportError(`Não conseguimos falar com o ${site}. Tente de novo em instantes.`, 502);
  }
}

function failed(site: string, status: number): ImportError {
  return new ImportError(`O ${site} respondeu com erro ${status}. Tente de novo em instantes.`, 502);
}

function notFound(site: string): ImportError {
  return new ImportError(`Não achamos esse deck no ${site}. Confira se ele é público.`, 404);
}

const ENTITIES: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };

/**
 * O texto de um pedaço de HTML: sem as marcas e com as entidades trocadas pelas letras. Os "<" e ">"
 * que sobram (um "&lt;script&gt;" vira "<script>") saem também: nenhum nome de carta os tem, e o
 * texto nunca volta como marca.
 */
export function htmlText(html: string): string {
  // as marcas saem até não sobrar nenhuma: "<scr<b>ipt>" vira "<script>" depois de uma passada
  let text = html;
  for (let before = ""; before !== text;) {
    before = text;
    text = text.replace(/<[^<>]*>/g, "");
  }
  return text
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, code: string) => {
      if (code[0] !== "#") return ENTITIES[code.toLowerCase()] ?? all;
      const n = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : all;
    })
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function archidekt(id: string): Promise<ImportedDeck> {
  const res = await get(`https://archidekt.com/api/decks/${id}/`, "Archidekt");
  if (res.status === 404) throw notFound("Archidekt");
  if (!res.ok) throw failed("Archidekt", res.status);
  const data = (await res.json()) as {
    name: string;
    cards: {
      quantity: number;
      categories?: string[];
      card: { collectorNumber?: string; edition?: { editioncode?: string }; oracleCard: { name: string } };
    }[];
  };
  const cards: ImportedCard[] = [];
  for (const c of data.cards) {
    const cats = (c.categories ?? []).map((x) => x.toLowerCase());
    if (cats.includes("maybeboard")) continue;
    cards.push({
      quantity: c.quantity,
      name: c.card.oracleCard.name,
      set: c.card.edition?.editioncode,
      number: c.card.collectorNumber,
      section: cats.includes("commander") ? "commander" : cats.includes("sideboard") ? "side" : "main",
    });
  }
  return { name: data.name, source: "Archidekt", cards };
}

async function moxfield(id: string): Promise<ImportedDeck> {
  const res = await get(`https://api2.moxfield.com/v3/decks/all/${id}`, "Moxfield");
  if (!res.ok) {
    throw new ImportError(`O Moxfield não deixa outros sites lerem os decks. No Moxfield, abra o deck, clique em Exportar, ${PASTE}`, 422);
  }
  const data = (await res.json()) as {
    name: string;
    boards: Record<string, { cards: Record<string, { quantity: number; card: { name: string; set: string; cn: string } }> }>;
  };
  const cards: ImportedCard[] = [];
  const map: Record<string, ImportedCard["section"]> = {
    commanders: "commander",
    mainboard: "main",
    sideboard: "side",
    companions: "commander",
  };
  for (const [board, section] of Object.entries(map)) {
    for (const entry of Object.values(data.boards?.[board]?.cards ?? {})) {
      cards.push({ quantity: entry.quantity, name: entry.card.name, set: entry.card.set, number: entry.card.cn, section });
    }
  }
  return { name: data.name, source: "Moxfield", cards };
}

/**
 * Scryfall: a exportação em JSON do deck público. A coleção e o número só vão quando a
 * pessoa escolheu a impressão lá; sem isso o Scryfall põe uma qualquer, e a arte fica
 * com a escolha do Proxinho (a oficial em PT primeiro).
 */
async function scryfall(id: string): Promise<ImportedDeck> {
  const res = await get(`https://api.scryfall.com/decks/${id}/export/json`, "Scryfall");
  if (res.status === 401 || res.status === 403 || res.status === 404) throw notFound("Scryfall");
  if (!res.ok) throw failed("Scryfall", res.status);
  const data = (await res.json()) as {
    name: string;
    entries?: Record<
      string,
      {
        count: number;
        printing_specified?: boolean;
        card_digest: { name: string; set?: string; collector_number?: string } | null;
      }[]
    >;
  };
  // seções do Scryfall: commanders, nonlands, lands (Commander); mainboard, sideboard (as outras);
  // outside, as cartas de fora do jogo; maybeboard
  const sections: Record<string, ImportedCard["section"] | null> = {
    commanders: "commander",
    sideboard: "side",
    outside: "side",
    maybeboard: null,
  };
  const cards: ImportedCard[] = [];
  for (const [key, entries] of Object.entries(data.entries ?? {})) {
    const section = key in sections ? sections[key] : "main";
    if (!section) continue;
    for (const e of entries) {
      const card = e.card_digest;
      if (!card?.name || !(e.count > 0)) continue;
      const print = e.printing_specified && card.set ? { set: card.set, number: card.collector_number } : {};
      cards.push({ quantity: e.count, name: card.name, ...print, section });
    }
  }
  return { name: data.name, source: "Scryfall", cards };
}

/**
 * TappedOut: o widget do deck, feito para outros sites mostrarem a lista. Ele traz as
 * cartas num HTML agrupado por título ("Commander", "Sideboard", um por tipo).
 */
async function tappedout(slug: string): Promise<ImportedDeck> {
  const res = await get(`https://tappedout.net/api/deck/widget/?deck=${encodeURIComponent(slug)}`, "TappedOut");
  if (res.status === 400 || res.status === 404) throw notFound("TappedOut");
  const data = (await res.json().catch(() => null)) as { title?: string; board?: string } | null;
  if (!res.ok || typeof data?.board !== "string") {
    throw new ImportError(`O TappedOut não deixou ler esse deck. No TappedOut, abra o deck, ${PASTE}`, 422);
  }
  return { name: htmlText(data.title ?? slug), source: "TappedOut", cards: tappedoutBoard(data.board) };
}

export function tappedoutBoard(board: string): ImportedCard[] {
  const cards: ImportedCard[] = [];
  let section: ImportedCard["section"] | null = "main";
  for (const m of board.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>|<li[^>]*class="[^"]*tappedout-member[^"]*"[^>]*>([\s\S]*?)<\/li>/g)) {
    if (m[1] !== undefined) {
      const title = htmlText(m[1])
        .replace(/\(\d+\)\s*$/, "")
        .trim()
        .toLowerCase();
      section = /^command|^companion/.test(title)
        ? "commander"
        : /^sideboard/.test(title)
          ? "side"
          : /maybe|acquire|wish/.test(title)
            ? null
            : "main";
      continue;
    }
    if (!section) continue;
    const quantity = Number(m[2].match(/^\s*(\d+)\s*x/i)?.[1]);
    const name = m[2].match(/<a\b[^>]*>([\s\S]*?)<\/a>/)?.[1];
    if (!(quantity > 0) || !name) continue;
    cards.push({ quantity, name: htmlText(name), section });
  }
  return cards;
}

/** Onde o EDHREC guarda a lista de cada página que tem um deck. */
export function edhrecSource(path: string): string | null {
  const parts = path.split("/").filter(Boolean);
  const slug = (s: string | undefined) => !!s && /^[a-z0-9-]+$/.test(s);
  if (parts[0] === "deckpreview" && parts.length === 2 && /^[\w-]+$/.test(parts[1])) {
    return `https://edhrec.com/api/deckpreview/${parts[1]}`;
  }
  // o deck médio: /average-decks/{comandante}[/{tema}][/{orçamento}], hoje /commanders/…/average-deck;
  // a página do comandante, de um tema ou do orçamento leva ao deck médio dela
  let rest: string[] = [];
  if (parts[0] === "average-decks") rest = parts.slice(1);
  else if (parts[0] === "commanders") rest = parts.slice(1, parts.at(-1) === "average-deck" ? -1 : undefined);
  if (rest.length < 1 || rest.length > 3 || !rest.every(slug)) return null;
  return `https://json.edhrec.com/pages/average-decks/${rest.join("/")}.json`;
}

async function edhrec(source: string): Promise<ImportedDeck> {
  const res = await get(source, "EDHREC");
  // o depósito dos arquivos responde 403 ao que não existe
  if (res.status === 403 || res.status === 404) throw new ImportError("Não achamos esse deck no EDHREC. Confira o link.", 404);
  if (!res.ok) throw failed("EDHREC", res.status);
  const data = (await res.json()) as {
    header?: string;
    deck?: { commander?: string[]; commander_v2?: [string, number][]; cards?: Record<string, [string, number][]> };
  };
  if (!data.deck?.cards) {
    throw new ImportError(
      "Esse link do EDHREC não tem a lista de um deck. Cole o link do deck médio (Average Deck) ou de um deck de jogador.",
      422,
    );
  }
  const cards: ImportedCard[] = [];
  const commanders = data.deck.commander_v2 ?? (data.deck.commander ?? []).map((name): [string, number] => [name, 1]);
  for (const [name, quantity] of commanders) cards.push({ quantity, name, section: "commander" });
  for (const list of Object.values(data.deck.cards)) {
    for (const [name, quantity] of list) if (name && quantity > 0) cards.push({ quantity, name, section: "main" });
  }
  const header = data.header ?? "Deck do EDHREC";
  // "Deck “Kona, Rescue Beastie (deck médio)” importado do EDHREC"
  const name = header.replace(/^Average Deck for (.+)$/, "$1 (deck médio)").replace(/^Deck with (.+)$/, "$1 (deck de jogador)");
  return { name, source: "EDHREC", cards };
}

/** CubeCobra: a lista do cubo, um nome por linha (as cópias repetidas viram a quantidade). */
async function cubecobra(id: string): Promise<ImportedDeck> {
  const res = await get(`https://cubecobra.com/cube/api/cubelist/${encodeURIComponent(id)}`, "CubeCobra", "text/plain");
  if (res.status === 404) throw new ImportError("Não achamos esse cubo no CubeCobra. Confira o link.", 404);
  if (!res.ok) throw failed("CubeCobra", res.status);
  const counts = new Map<string, number>();
  for (const line of (await res.text()).split(/\r?\n/)) {
    const name = line.trim();
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const cards = [...counts].map(([name, quantity]): ImportedCard => ({ quantity, name, section: "main" }));
  return { name: id, source: "CubeCobra", cards };
}

/** Os sites que não deixam ler e o que dizer em cada um. */
const PASTE_ONLY: Record<string, string> = {
  "mtggoldfish.com": `O MTGGoldfish não deixa outros sites lerem os decks. No MTGGoldfish, abra o deck, clique em Download → Text File, abra o arquivo, ${PASTE}`,
  "deckstats.net": `O Deckstats não deixa outros sites lerem os decks. No Deckstats, abra o deck, ${PASTE}`,
  "ligamagic.com.br": `A Liga Magic não deixa outros sites lerem os decks. Na Liga Magic, abra o deck, ${PASTE} O Proxinho lê os nomes em português.`,
};

const SECTION_ORDER: Record<ImportedCard["section"], number> = { commander: 0, main: 1, side: 2 };

export async function importDeck(raw: string): Promise<ImportedDeck> {
  const deck = await readDeck(raw);
  if (!deck.cards.length) throw new ImportError(`O deck “${deck.name}” do ${deck.source} está vazio.`, 422);
  // o comandante primeiro e o sideboard no fim, na ordem do site dentro de cada parte
  deck.cards = deck.cards
    .map((c, i) => [c, i] as const)
    .sort(([a, i], [b, j]) => SECTION_ORDER[a.section] - SECTION_ORDER[b.section] || i - j)
    .map(([c]) => c);
  return deck;
}

async function readDeck(raw: string): Promise<ImportedDeck> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new ImportError("Esse endereço não parece um link. Cole o link completo do deck, começando com https://.", 400);
  }
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, "");
  const path = url.pathname;
  if (host === "archidekt.com") {
    const id = path.match(/\/decks\/(\d+)/)?.[1];
    if (!id) throw new ImportError("Não achamos o número do deck nesse link do Archidekt.", 400);
    return archidekt(id);
  }
  if (host === "moxfield.com") {
    const id = path.match(/\/decks\/([\w-]+)/)?.[1];
    if (!id) throw new ImportError("Não achamos o código do deck nesse link do Moxfield.", 400);
    return moxfield(id);
  }
  if (host === "scryfall.com") {
    const id = path.match(/\/decks\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i)?.[1];
    if (!id) throw new ImportError("Esse link do Scryfall não é de um deck. Abra o deck lá e copie o link dele.", 400);
    return scryfall(id.toLowerCase());
  }
  if (host === "tappedout.net") {
    const slug = path.match(/\/mtg-decks\/([\w-]+)/)?.[1];
    if (!slug) throw new ImportError("Não achamos o deck nesse link do TappedOut.", 400);
    return tappedout(slug);
  }
  if (host === "edhrec.com") {
    const source = edhrecSource(path);
    if (!source)
      throw new ImportError(
        "Esse link do EDHREC não é de um deck. Cole o link do deck médio (Average Deck) ou de um deck de jogador.",
        400,
      );
    return edhrec(source);
  }
  if (host === "cubecobra.com") {
    const id = path.match(/\/cube\/[a-z]+\/([\w-]+)/)?.[1];
    if (!id) throw new ImportError("Não achamos o cubo nesse link do CubeCobra.", 400);
    return cubecobra(id);
  }
  if (host in PASTE_ONLY) throw new ImportError(PASTE_ONLY[host], 422);
  const sites = IMPORT_SITES.map((s) => `do ${s}`);
  throw new ImportError(`Importamos links ${sites.slice(0, -1).join(", ")} e ${sites.at(-1)}. De outros sites, ${PASTE}`, 400);
}
