/**
 * Proxinho: a edição brasileira de qualquer carta. Três passos (ADR 0053): a lista, a revisão das
 * cartas já em português e a impressão.
 *
 * Este componente guarda o estado do pedido e liga as partes: a tela inicial (o campo da lista
 * ou do link, com o leque de exemplos) → a revisão (o deck à esquerda, a grade no meio e a gaveta
 * da carta à direita) → a barra de impressão e a janela do acabamento → PDF ou imagens.
 */
import { Check, Download, ExternalLink, Images, Link2, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cardsById, importFromUrl, resolveNames, suggestNames, type NameSuggestion, type Resolved, type SearchHit } from "./app/api";
import type { ExportProgress } from "./app/exportPdf";
import { warmPrints } from "./app/printFaces";
import {
  countOutcomes,
  displayName,
  entriesFrom,
  mergeEntries,
  orderedCards,
  outcomeOf,
  tokenSuggestions,
  totalCards,
  type Choice,
  type Entry,
} from "./app/model";
import {
  deckText,
  decodeOrder,
  encodeOrder,
  lineQueries,
  orderCode,
  orderFrom,
  orderToText,
  type Line,
  type MissingLine,
} from "./app/order";
import { engineMisses, onEngineMiss } from "./app/preview";
import { loadStoredFonts, toFiles, type StoredFonts } from "./app/userFonts";
import { countLabels, FILTER_LABEL, FILTER_NOTE, LABEL_OF, type Label } from "./app/labels";
import { CardDrawer } from "./components/CardDrawer";
import { CardGrid, ExampleFan } from "./components/CardGrid";
import { DEFAULT_SETTINGS, finishLine, PAPER_LABEL, type Settings } from "./app/finish";
import { FinishDialog } from "./components/FinishDialog";
import { Mark } from "./components/Mark";
import { CardSearch, ListForm, type Tab } from "./components/OrderPanel";
import { LabelIcon } from "./components/OutcomeTag";
import { ThemeToggle } from "./components/ThemeToggle";
import { TokenSuggestions } from "./components/TokenSuggestions";
import { useMedia } from "./components/useMedia";
import { applyCustomFonts } from "./engine/fonts";
import { mergeLines, parseDecklist, renameInList } from "./lib/decklist";

const REPO = "https://github.com/johnlaff/proxinho";
const DRAFT_KEY = "proxinho:rascunho";
const SETTINGS_KEY = "proxinho:acabamento";
/** O pedido como lista, com as artes escolhidas (src/app/order.ts, ADR 0028): volta como estava ao recarregar. */
const ORDER_KEY = "proxinho:pedido";
/** Largura em que a gaveta da carta fica fixa ao lado da grade (ADR 0053). */
const DOCKED = "(min-width: 1200px)";

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}
function loadText(key: string): string {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}
function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* modo anônimo ou armazenamento cheio: segue sem lembrar */
  }
}
function forget(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* sem armazenamento: nada guardado */
  }
}

/** Linhas de uma lista, como o pedido as entende. */
const readList = (text: string): Line[] => mergeLines(parseDecklist(text));

/** O pedido a abrir ao carregar a página: o do link ("#pedido=…") ou o guardado da última visita. */
function initialOrder(): { link: string | null; saved: string; draft: string } {
  const link = typeof location === "undefined" ? null : orderCode(location.hash);
  return { link, saved: loadText(ORDER_KEY).trim(), draft: loadText(DRAFT_KEY) };
}

/** "Sol Ring", ou "Treasure (ficha)" quando a carta sugerida é uma ficha. */
const suggestionLabel = (s: NameSuggestion) => (s.token ? `${s.name_en} (ficha)` : s.name_en);

const sheetsFor = (n: number) => Math.ceil(n / 9);
const plural = (n: number, one: string, many: string) => `${n.toLocaleString("pt-BR")} ${n === 1 ? one : many}`;
/** "100 cartas", ou "100 cartas (101 faces)" quando há carta de duas faces: o deck tem 100, o papel leva 101. */
const countLabel = (cards: number, faces: number) =>
  cards === faces ? plural(cards, "carta", "cartas") : `${plural(cards, "carta", "cartas")} (${plural(faces, "face", "faces")})`;
const LABELS: Label[] = ["oficial", "nao-oficial", "ingles"];

export default function App() {
  const [text, setText] = useState(() => loadText(DRAFT_KEY));
  // na tela inicial: o campo da lista (ou do link) ou a busca de uma carta
  const [tab, setTab] = useState<Tab>("colar");
  // na revisão: o campo da lista inteira, aberto por "Editar a lista inteira" ou pelo passo "Lista"
  const [editing, setEditing] = useState(false);
  // a janela do acabamento (o passo "Impressão")
  const [finishOpen, setFinishOpen] = useState(false);
  // o nome do deck importado por link, para o título da revisão quando não há comandante
  const [deckName, setDeckName] = useState<string | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [missing, setMissing] = useState<MissingLine[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [settings, setSettings] = useState<Settings>(() => load(SETTINGS_KEY, DEFAULT_SETTINGS));
  // fontes das cartas escolhidas pela pessoa (ficam só no navegador)
  const [fonts, setFonts] = useState<StoredFonts | null>(null);
  useEffect(() => {
    void loadStoredFonts().then(async (saved) => {
      if (!saved) return;
      try {
        await applyCustomFonts(toFiles(saved));
        setFonts(saved);
      } catch {
        /* arquivo salvo corrompido: segue com as fontes padrão */
      }
    });
  }, []);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  // o arquivo que está sendo gerado: o PDF ou o ZIP das imagens para gráfica
  const [exporting, setExporting] = useState<"pdf" | "imagens" | null>(null);

  useEffect(() => save(DRAFT_KEY, text), [text]);
  useEffect(() => save(SETTINGS_KEY, JSON.stringify(settings)), [settings]);

  // O pedido fica guardado como lista (ADR 0028). Só depois de aberto o da última visita: antes
  // disso, o pedido ainda vazio apagaria o guardado (e uma falha de rede ao abrir também).
  const [initial] = useState(initialOrder);
  const [persist, setPersist] = useState(() => !initial.link && !initial.saved);
  useEffect(() => {
    if (!persist) return;
    if (entries.length || missing.length) save(ORDER_KEY, orderToText(entries, missing));
    else forget(ORDER_KEY);
  }, [persist, entries, missing]);
  // "Começar outro pedido" guarda o anterior para o "Desfazer"
  const [undo, setUndo] = useState<{ entries: Entry[]; missing: MissingLine[]; text: string } | null>(null);
  // filtro da revisão pela etiqueta: só as cartas "Em inglês", para achar as que pedem atenção
  const [only, setOnly] = useState<Label | null>(null);
  const [shared, setShared] = useState<string | null>(null);
  // o pedido que a pessoa tinha antes de abrir um link: "Voltar ao meu pedido"
  const [previous, setPrevious] = useState<{ list: string; draft: string } | null>(null);

  // PDF adiantado: enquanto a pessoa revisa, as cartas já vão sendo montadas para a impressão
  // (só depois das prévias; ver printFaces.ts). O respiro deixa a folha começar antes.
  useEffect(() => {
    const t = setTimeout(() => warmPrints(entries, settings.quality), entries.length ? 1500 : 0);
    return () => clearTimeout(t);
  }, [entries, settings.quality, fonts]);

  const total = totalCards(entries);
  const cardsLabel = countLabel(orderedCards(entries), total);
  const misses = useSyncExternalStore(onEngineMiss, engineMisses);
  const counts = useMemo(() => countLabels(countOutcomes(entries, misses)), [entries, misses]);
  const filter = only && counts[only] > 0 ? only : null;
  const shown = useMemo(
    () => (filter ? entries.filter((e) => LABEL_OF[outcomeOf(e, misses)] === filter) : entries),
    [entries, misses, filter],
  );
  const openEntry = entries.find((e) => e.key === openKey) ?? null;
  const docked = useMedia(DOCKED);
  const sheetsLabel = plural(sheetsFor(total), "folha", "folhas");
  // os três passos do topo: a lista, a revisão e a impressão (a janela do acabamento ou um arquivo saindo)
  const step = !entries.length ? 1 : finishOpen || exporting ? 3 : 2;

  /** Resolve linhas na API e junta (ou substitui) o pedido. */
  const resolveLines = useCallback(async (lines: Line[], mode: "replace" | "append") => {
    setBusy(true);
    setError(null);
    setNotice(null);
    setUndo(null);
    setShared(null);
    setPrevious(null);
    try {
      // a seção de fichas prefere a ficha quando há carta com o mesmo nome, e a coleção e o
      // número acham a ficha certa entre as de mesmo nome (o pedido guardado e o link do pedido)
      const resolved = await resolveNames(lineQueries(lines));
      const order = orderFrom(lines, resolved);
      if (mode === "replace") {
        setEntries(order.entries);
        setMissing(order.missing);
        setOnly(null);
        if (!order.entries.length) setError("Não reconhecemos nenhuma carta nessa lista. Confira se há um nome por linha.");
      } else {
        setEntries((prev) => mergeEntries(prev, order.entries));
        setMissing((prev) => [...prev, ...order.missing]);
      }
      setPersist(true);
      return order;
    } catch (err) {
      setError((err as Error).message);
      return null;
    } finally {
      setBusy(false);
    }
  }, []);

  /**
   * Abre o pedido de um link ("#pedido=…"), ou o guardado (`saved`) quando não há link ou ele
   * veio quebrado. `saved` e `draft` são o pedido e a lista colada de antes: com o link, voltam
   * por "Voltar ao meu pedido".
   */
  const openOrder = useCallback(
    async ({ link, saved, draft }: { link: string | null; saved: string; draft: string }) => {
      let listText = saved;
      let fromLink = false;
      const broken = "Este link de pedido veio cortado ou alterado. Peça para enviarem o link de novo.";
      if (link) {
        // o endereço volta ao normal: recarregar não abre o link de novo por cima das mudanças
        history.replaceState(null, "", location.pathname + location.search);
        try {
          listText = await decodeOrder(link);
          if (!listText.trim()) throw new Error("link vazio");
          fromLink = true;
        } catch {
          listText = saved;
          setError(broken);
        }
      }
      if (!listText) {
        setPersist(true);
        return;
      }
      if (fromLink) {
        setText(listText);
        setTab("colar");
      }
      const order = await resolveLines(readList(listText), "replace");
      // com o link quebrado, volta o pedido guardado, e o aviso do link fica
      if (link && !fromLink) setError(broken);
      else if (order?.entries.length)
        setNotice(
          fromLink
            ? "Pedido aberto pelo link, com as mesmas artes. A lista também ficou em “Editar a lista inteira”."
            : "Seu último pedido voltou como você deixou.",
        );
      if (fromLink && order && saved && saved !== listText) setPrevious({ list: saved, draft });
    },
    [resolveLines],
  );

  // ao carregar: o pedido do link, ou o da última visita, uma vez só (o StrictMode roda os efeitos duas vezes)
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || (!initial.link && !initial.saved)) return;
    opened.current = true;
    void openOrder(initial);
  }, [initial, openOrder]);

  // um link do pedido colado na barra de endereço com o Proxinho já aberto só muda o "#": a página não recarrega
  const current = useRef({ list: "", draft: "" });
  useEffect(() => {
    current.current = { list: entries.length || missing.length ? orderToText(entries, missing) : "", draft: text };
  }, [entries, missing, text]);
  useEffect(() => {
    const onHash = () => {
      const link = orderCode(location.hash);
      if (link) void openOrder({ link, saved: current.current.list, draft: current.current.draft });
    };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, [openOrder]);

  function buildFromText() {
    setDeckName(null);
    setEditing(false);
    const lines = readList(text);
    if (!lines.length) {
      setError("Não achamos nenhuma carta. Cole uma carta por linha, por exemplo “1 Sol Ring”.");
      return;
    }
    if (lines.length > 600) {
      setError("A lista passou de 600 linhas. Divida em partes menores.");
      return;
    }
    void resolveLines(lines, "replace");
  }

  async function importDeck(url: string) {
    setBusy(true);
    setError(null);
    setUndo(null);
    try {
      const deck = await importFromUrl(url);
      setText(deckText(deck.cards));
      const order = await resolveLines(deck.cards, "replace");
      if (order) {
        setDeckName(deck.name);
        setEditing(false);
        setNotice(`Deck “${deck.name}” importado do ${deck.source}. A lista também ficou em “Editar a lista inteira”.`);
      }
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  /** Da busca: pelo oracle_id, para a ficha "Tesouro" não virar uma carta de mesmo nome. */
  async function addCard(hit: SearchHit) {
    setBusy(true);
    setError(null);
    try {
      const found = await cardsById([hit.oracle_id]);
      setEntries((prev) => mergeEntries(prev, entriesFrom(found)));
      setPersist(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  // fichas que as cartas do pedido criam (buscadas uma vez por ficha)
  const [tokenCache, setTokenCache] = useState<Map<string, Resolved>>(() => new Map());
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(() => new Set());
  const suggestedIds = useMemo(() => tokenSuggestions(entries, dismissed), [entries, dismissed]);
  useEffect(() => {
    const want = suggestedIds.filter((id) => !tokenCache.has(id));
    if (!want.length) return;
    const ctrl = new AbortController();
    cardsById(want, ctrl.signal)
      .then((found) =>
        setTokenCache((prev) => {
          const next = new Map(prev);
          for (const r of found) if (r.card) next.set(r.card.oracle_id, r);
          // o que a API não devolveu não volta a ser pedido
          for (const id of want) if (!next.has(id)) next.set(id, { query: id, card: null, prints: [] });
          return next;
        }),
      )
      .catch(() => {
        /* sem as sugestões o pedido segue normal */
      });
    return () => ctrl.abort();
  }, [suggestedIds, tokenCache]);
  const suggestions = suggestedIds.map((id) => tokenCache.get(id)).filter((r): r is Resolved => Boolean(r?.card && r.prints.length));
  const addTokens = (items: Resolved[]) => setEntries((prev) => mergeEntries(prev, entriesFrom(items, "tokens")));

  // "Você quis dizer…?": cartas parecidas com cada nome não encontrado (pedidas uma vez por nome)
  const [hints, setHints] = useState<ReadonlyMap<string, NameSuggestion[]>>(() => new Map());
  useEffect(() => {
    const want = missing.filter((m) => !hints.has(m.key));
    if (!want.length) return;
    const ctrl = new AbortController();
    suggestNames(
      want.map((m) => ({ name: m.query, token: m.section === "tokens" })),
      ctrl.signal,
    )
      .then((found) =>
        setHints((prev) => {
          const next = new Map(prev);
          want.forEach((m, i) => next.set(m.key, found[i] ?? []));
          return next;
        }),
      )
      .catch(() => {
        /* sem sugestões, a lista dos nomes não encontrados fica como era */
      });
    return () => ctrl.abort();
  }, [missing, hints]);

  /** Aceita a sugestão: a carta entra no pedido com a quantidade da linha, e o nome é corrigido na lista colada. */
  async function acceptHint(m: MissingLine, s: NameSuggestion) {
    setBusy(true);
    setError(null);
    try {
      const found = await cardsById([s.oracle_id]);
      const add = entriesFrom(found, m.section).map((e) => ({ ...e, quantity: m.quantity }));
      if (!add.length) throw new Error("Essa carta não veio agora. Tente de novo em instantes.");
      setEntries((prev) => mergeEntries(prev, add));
      setMissing((prev) => prev.filter((x) => x.key !== m.key));
      setText((t) => renameInList(t, m.query, s.name_en));
      setPersist(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  /** Copia o link do pedido (no celular, abre o compartilhar do sistema). */
  async function shareOrder() {
    setError(null);
    setShared(null);
    const link = `${location.origin}/#pedido=${await encodeOrder(orderToText(entries, missing))}`;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title: "Pedido no Proxinho", url: link });
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      setNotice("Link do pedido copiado. Quem abrir vê estas cartas, com as mesmas artes e quantidades.");
    } catch {
      setShared(link); // sem acesso à área de transferência: o link fica à mostra para copiar
    }
  }

  function startOver() {
    setUndo({ entries, missing, text });
    setEntries([]);
    setMissing([]);
    setText("");
    setOnly(null);
    setOpenKey(null);
    setError(null);
    setNotice(null);
    setShared(null);
    setPrevious(null);
    setTab("colar");
    setEditing(false);
    setFinishOpen(false);
    setDeckName(null);
    setPersist(true);
  }

  /** Desfaz a troca feita pelo link: o pedido e a lista colada de antes voltam. */
  function backToPrevious() {
    if (!previous) return;
    setText(previous.draft);
    void resolveLines(readList(previous.list), "replace");
  }

  function undoStartOver() {
    if (!undo) return;
    setEntries(undo.entries);
    setMissing(undo.missing);
    setText(undo.text);
    setUndo(null);
  }

  const setChoice = (key: string, choice: Choice) => setEntries((prev) => prev.map((e) => (e.key === key ? { ...e, choice } : e)));
  const setQuantity = (key: string, quantity: number) =>
    setEntries((prev) => prev.map((e) => (e.key === key ? { ...e, quantity: Math.max(1, Math.min(99, quantity)) } : e)));
  const remove = (key: string) => setEntries((prev) => prev.filter((e) => e.key !== key));

  async function download(kind: "pdf" | "imagens") {
    setFinishOpen(false);
    setError(null);
    setExporting(kind);
    setProgress({ phase: "cartas", done: 0, total: entries.length });
    try {
      // o gerador de PDF (pdf-lib) e o de imagens só são baixados quando a pessoa pede o arquivo
      let blob: Blob;
      let name: string;
      if (kind === "pdf") {
        const { exportPdf, pdfFileName } = await import("./app/exportPdf");
        blob = await exportPdf(entries, settings, setProgress);
        name = pdfFileName();
      } else {
        const { exportImages, imagesFileName } = await import("./app/exportImages");
        blob = await exportImages(entries, settings.quality, setProgress);
        name = imagesFileName();
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
      setNotice(
        kind === "pdf"
          ? `PDF pronto: ${cardsLabel} em ${sheetsLabel}. Imprima em “Tamanho real” (100%).`
          : `Imagens prontas: ${cardsLabel} com sangria, no ${name}. O LEIA-ME de dentro dele explica como mandar para a gráfica.`,
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setProgress(null);
      setExporting(null);
    }
  }

  const progressLabel = !progress
    ? ""
    : progress.phase === "cartas"
      ? `Montando cartas em alta resolução: ${progress.done} de ${progress.total}${
          progress.neural ? `. Acabamento de ${progress.neural.name}: parte ${progress.neural.done + 1} de ${progress.neural.total}` : ""
        }`
      : progress.phase === "pdf"
        ? `Paginando o PDF: folha ${progress.done} de ${progress.total}`
        : progress.phase === "imagens"
          ? `Pondo a sangria: imagem ${progress.done + 1} de ${progress.total}`
          : "Juntando as imagens no ZIP";
  // o andamento fica na barra de impressão, no lugar do acabamento
  const progressBlock = progress && (
    <div className="progress" role="status">
      <progress max={progress.total} value={progress.done} aria-label={progressLabel} />
      <span>{progressLabel}</span>
    </div>
  );

  /** O passo "Lista" e o "Editar a lista inteira": o campo da lista abre na revisão, já com o cursor. */
  function editList() {
    setFinishOpen(false);
    setEditing(true);
  }

  const commander = entries.find((e) => e.section === "commander");
  const deckTitle = commander ? displayName(commander.card) : (deckName ?? "Seu pedido");

  const messages = (
    <div className="messages" aria-live="polite">
      {error && (
        <p className="msg msg--error" role="alert">
          {error}
        </p>
      )}
      {notice && <p className="msg msg--ok">{notice}</p>}
      {undo && (
        <p className="msg msg--ok msg--action">
          <span>Pedido apagado. A lista colada também saiu.</span>
          <button type="button" className="btn btn--soft btn--small" onClick={undoStartOver}>
            Desfazer
          </button>
        </p>
      )}
      {previous && (
        <p className="msg msg--ok msg--action">
          <span>O pedido que você tinha aqui foi trocado pelo do link.</span>
          <button type="button" className="btn btn--soft btn--small" onClick={backToPrevious} disabled={busy}>
            Voltar ao meu pedido
          </button>
        </p>
      )}
      {shared && (
        <div className="msg msg--ok">
          <label className="field-label" htmlFor="link-do-pedido">
            Copie o link do pedido
          </label>
          <input id="link-do-pedido" className="input" readOnly value={shared} onFocus={(e) => e.currentTarget.select()} />
        </div>
      )}
    </div>
  );

  const missingBlock = missing.length > 0 && (
    <details className="missing" open={missing.length <= 5}>
      <summary>{plural(missing.length, "nome não encontrado", "nomes não encontrados")}</summary>
      <ul>
        {missing.map((m) => {
          const options = hints.get(m.key) ?? [];
          return (
            <li key={m.key}>
              <div className="missing-row">
                <span>
                  {m.quantity} {m.query}
                </span>
                <button type="button" className="link-btn" onClick={() => setMissing((prev) => prev.filter((x) => x.key !== m.key))}>
                  Ignorar
                </button>
              </div>
              {options.length > 0 && (
                <div className="missing-hint" role="group" aria-label={`Você quis dizer, no lugar de ${m.query}`}>
                  <span>Você quis dizer</span>
                  {options.map((s) => (
                    <button key={s.oracle_id} type="button" className="hint-btn" onClick={() => void acceptHint(m, s)} disabled={busy}>
                      {suggestionLabel(s)}
                    </button>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="hint">
        Toque no nome certo para pôr a carta no pedido. Se não for nenhum, confira a grafia ou procure em “
        {entries.length ? "Adicionar carta" : "Buscar uma carta"}”. Fichas entram pela busca ou pela seção “Tokens” da lista.
      </p>
    </details>
  );

  return (
    <>
      <a className="skip" href="#conteudo">
        Pular para o conteúdo
      </a>
      <header className="topbar">
        <a className="brand" href="/" aria-label="Proxinho, página inicial">
          <Mark size={30} className="brand-mark" />
          <span className="brand-name">Proxinho</span>
        </a>
        <ol className="steps" aria-label="Passos">
          <li className="step" data-state={step > 1 ? "feito" : "atual"} aria-current={step === 1 ? "step" : undefined}>
            {entries.length ? (
              <button type="button" className="step-btn" onClick={editList}>
                <StepDot n={1} done={step > 1} />
                Lista
              </button>
            ) : (
              <span className="step-btn">
                <StepDot n={1} done={false} />
                Lista
              </span>
            )}
          </li>
          <li
            className="step"
            data-state={step > 2 ? "feito" : step === 2 ? "atual" : "depois"}
            aria-current={step === 2 ? "step" : undefined}
          >
            <span className="step-btn">
              <StepDot n={2} done={step > 2} />
              Revisão
            </span>
          </li>
          <li className="step" data-state={step === 3 ? "atual" : "depois"} aria-current={step === 3 ? "step" : undefined}>
            {entries.length ? (
              <button type="button" className="step-btn" onClick={() => setFinishOpen(true)} disabled={Boolean(progress)}>
                <StepDot n={3} done={false} />
                Impressão
              </button>
            ) : (
              <span className="step-btn">
                <StepDot n={3} done={false} />
                Impressão
              </span>
            )}
          </li>
        </ol>
        <nav className="topnav" aria-label="Links">
          <a className="topnav-link" href="#como-funciona">
            Como funciona
          </a>
          <a className="topnav-link" href={REPO} target="_blank" rel="noreferrer">
            Código aberto
            <ExternalLink size={14} aria-hidden="true" />
          </a>
          <ThemeToggle />
        </nav>
      </header>

      {!entries.length ? (
        <main className="start" id="conteudo">
          <div className="start-copy">
            <p className="eyebrow">Edição brasileira</p>
            <h1 className="display">A edição brasileira de qualquer carta.</h1>
            <p className="lead">Texto oficial em português sobre a arte que você quiser, pronto para imprimir em 63 × 88 mm.</p>
          </div>
          <ExampleFan />
          <section className="start-form" aria-label="Seu pedido">
            {tab === "colar" ? (
              <ListForm
                text={text}
                onText={setText}
                busy={busy}
                onBuild={buildFromText}
                onImport={importDeck}
                onSearch={() => setTab("buscar")}
              />
            ) : (
              <CardSearch label="Buscar uma carta" onAdd={addCard} onBack={() => setTab("colar")} />
            )}
            {messages}
            {missingBlock}
          </section>
        </main>
      ) : (
        <main className="review" id="conteudo">
          <section className="deck-head" aria-labelledby="titulo-deck">
            <p className="eyebrow eyebrow--quiet">{commander || deckName ? "Seu deck" : "Edição brasileira"}</p>
            <h1 id="titulo-deck" className="deck-title">
              {deckTitle}
            </h1>
            <p className="deck-count">
              {cardsLabel} · {sheetsLabel} {PAPER_LABEL[settings.paper]}
            </p>
            <div className="filters" role="group" aria-label="Mostrar">
              <button type="button" className="filter" aria-pressed={!filter} onClick={() => setOnly(null)}>
                <span className="filter-label">Todas</span>
                <span className="filter-num">{orderedCards(entries).toLocaleString("pt-BR")}</span>
              </button>
              {LABELS.map((k) => (
                <button
                  key={k}
                  type="button"
                  className="filter"
                  aria-pressed={filter === k}
                  disabled={!counts[k]}
                  onClick={() => setOnly((cur) => (cur === k ? null : k))}
                >
                  <span className="filter-label">
                    <LabelIcon label={k} />
                    {FILTER_LABEL[k]}
                  </span>
                  <span className="filter-num">{counts[k].toLocaleString("pt-BR")}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="deck-tools" aria-label="Mudar o pedido">
            <CardSearch label="Adicionar carta" onAdd={addCard} />
            {editing ? (
              <div className="list-editor">
                <ListForm
                  text={text}
                  onText={setText}
                  busy={busy}
                  onBuild={buildFromText}
                  onImport={importDeck}
                  submitLabel="Atualizar as cartas"
                  rows={10}
                  autoFocus
                />
                <button type="button" className="link-btn" onClick={() => setEditing(false)}>
                  Fechar a lista
                </button>
              </div>
            ) : (
              <button type="button" className="link-btn" aria-expanded={false} onClick={editList}>
                Editar a lista inteira
              </button>
            )}
            <TokenSuggestions
              tokens={suggestions}
              onAdd={addTokens}
              onDismiss={() => setDismissed((prev) => new Set([...prev, ...suggestedIds]))}
            />
          </section>

          <section className="board" aria-labelledby="titulo-revisao">
            <div className="board-head">
              <h2 id="titulo-revisao" className="board-title">
                Confira a edição brasileira
              </h2>
              <p className="board-hint">Escolha uma carta para trocar a arte ou comparar com a original.</p>
            </div>
            {messages}
            {missingBlock}
            {filter && (
              <p className="filter-note">
                <span>
                  Mostrando só as cartas {FILTER_NOTE[filter]}: {orderedCards(shown).toLocaleString("pt-BR")}. O PDF continua com todas.
                </span>
                <button type="button" className="btn btn--soft btn--small" onClick={() => setOnly(null)}>
                  Mostrar todas
                </button>
              </p>
            )}
            <CardGrid entries={shown} onOpen={setOpenKey} openKey={openKey} />
          </section>

          <section className="deck-more" aria-label="O pedido">
            <button type="button" className="btn btn--soft btn--small" onClick={() => void shareOrder()} disabled={busy}>
              <Link2 size={16} aria-hidden="true" />
              Copiar link do pedido
            </button>
            <button type="button" className="btn btn--soft btn--small" onClick={startOver} disabled={busy || Boolean(progress)}>
              <RotateCcw size={16} aria-hidden="true" />
              Começar outro pedido
            </button>
          </section>

          {docked && (
            <CardDrawer
              docked
              entry={openEntry}
              onClose={() => setOpenKey(null)}
              onChoice={setChoice}
              onQuantity={setQuantity}
              onRemove={remove}
            />
          )}

          <section className="printbar" aria-label="Impressão">
            <div className="printbar-info">
              <strong className="printbar-count">
                {cardsLabel} · {sheetsLabel}
              </strong>
              {progressBlock || (
                <>
                  <span className="printbar-finish">{finishLine(settings)}</span>
                  <button type="button" className="link-btn" onClick={() => setFinishOpen(true)}>
                    Alterar acabamento
                  </button>
                </>
              )}
            </div>
            <div className="printbar-actions">
              <button
                type="button"
                className="btn btn--soft printbar-images"
                onClick={() => download("imagens")}
                disabled={Boolean(progress) || busy}
              >
                <Images size={18} aria-hidden="true" />
                {exporting === "imagens" ? "Gerando imagens…" : "Imagens para gráfica"}
              </button>
              <button type="button" className="btn btn--primary" onClick={() => download("pdf")} disabled={Boolean(progress) || busy}>
                <Download size={19} aria-hidden="true" />
                {exporting === "pdf" ? "Gerando PDF…" : "Baixar PDF"}
              </button>
            </div>
          </section>
        </main>
      )}

      <HowItWorks />

      <footer className="colophon">
        <div className="colophon-brand">
          <Mark size={22} />
          <span>Proxinho · a edição brasileira de qualquer carta</span>
        </div>
        <nav className="colophon-links" aria-label="Rodapé">
          <a href="#como-funciona">Como funciona</a>
          <a href={REPO} target="_blank" rel="noreferrer">
            Código aberto
          </a>
        </nav>
        <p>
          O Proxinho é conteúdo de fã, gratuito e não oficial, permitido pela Política de Conteúdo de Fãs da Wizards. Não é aprovado nem
          endossado pela Wizards. Partes dos materiais usados são propriedade da Wizards of the Coast. ©Wizards of the Coast LLC.
        </p>
        <p>
          Imagens das cartas: <a href="https://scryfall.com">Scryfall</a>, baixadas direto pelo seu navegador. Textos em português: MTG
          Arena e impressões oficiais. Proxies são para uso pessoal e em mesas casuais; não venda.
        </p>
      </footer>

      {!docked && (
        <CardDrawer entry={openEntry} onClose={() => setOpenKey(null)} onChoice={setChoice} onQuantity={setQuantity} onRemove={remove} />
      )}
      <FinishDialog
        open={finishOpen && entries.length > 0}
        onClose={() => setFinishOpen(false)}
        settings={settings}
        onSettings={setSettings}
        fonts={fonts}
        onFonts={setFonts}
        onDownload={(kind) => void download(kind)}
        disabled={Boolean(progress) || busy}
        pdfLabel={`Baixar PDF · ${sheetsLabel}`}
      />
    </>
  );
}

/** O número do passo, ou o visto quando ele já ficou para trás. */
function StepDot({ n, done }: { n: number; done: boolean }) {
  return (
    <span className="step-dot" aria-hidden="true">
      {done ? <Check size={13} strokeWidth={3.2} /> : n}
    </span>
  );
}

function HowItWorks() {
  return (
    <section className="how" id="como-funciona" aria-labelledby="como-titulo">
      <h2 id="como-titulo" className="how-title">
        Como funciona
      </h2>
      <div className="how-cols">
        <div>
          <h3>De onde vem o texto</h3>
          <p>
            Primeiro do MTG Arena, que é traduzido para o português até hoje. Se a carta não está no Arena, usamos a impressão oficial em
            português mais recente. Sem nenhuma das duas, a carta sai com uma tradução não oficial e fica marcada assim: as frases que já
            saíram em cartas oficiais vêm iguais, e as outras foram traduzidas no padrão do Arena. O nome continua em inglês se a carta
            nunca saiu em português.
          </p>
        </div>
        <div>
          <h3>Qualquer arte</h3>
          <p>
            Escolha qualquer impressão em inglês. O Proxinho apaga o nome, o tipo e o texto e escreve o português no lugar, com as fontes
            das cartas reais. Arte, custo de mana, poder e resistência, artista e copyright continuam os da carta.
          </p>
        </div>
        <div>
          <h3>Na impressão</h3>
          <p>
            Imprima em “Tamanho real” ou 100%, sem ajustar à página. Cada folha tem uma régua de 5 cm na margem: se ela medir menos, a
            impressora reduziu. Corte nas marcas e ponha o papel dentro do sleeve, sobre a carta original.
          </p>
        </div>
      </div>
      <p className="how-note">
        A reescrita cobre a moldura atual e as de 2003, 1997 e 1993: cartas normais e de duas faces, planeswalkers, fichas, Sagas,
        Aventuras, Classes, batalhas, cartas divididas e as artes sem borda. Molduras especiais usam a imagem oficial em português quando
        existe; senão, a carta sai em inglês e fica marcada.
      </p>
    </section>
  );
}
