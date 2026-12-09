/**
 * Como pedir as cartas: um campo só para a lista ou o link do deck (`ListForm`) e a busca de uma
 * carta pelo nome (`CardSearch`). O link é reconhecido no próprio campo: colado sozinho, o botão
 * vira "Importar o deck" (ADR 0053).
 */
import { ArrowRight, Search } from "lucide-react";
import { useEffect, useId, useState, type FormEvent, type KeyboardEvent } from "react";
import { searchCards, type SearchHit } from "../app/api";
import { deckLink } from "../lib/decklist";

/** Na tela inicial: o campo da lista (com o link) ou a busca de uma carta. */
export type Tab = "colar" | "buscar";

export const EXAMPLE_LIST = `Comandante
1 Kona, Rescue Beastie

Deck
1 Sol Ring
1 Arcane Signet
1 Llanowar Elves
1 Cultivate
1 Swords to Plowshares
1 Counterspell
1 Lightning Bolt
1 Command Tower`;

export function ListForm({
  text,
  onText,
  busy,
  onBuild,
  onImport,
  onSearch,
  submitLabel = "Montar as cartas",
  rows = 7,
  autoFocus = false,
}: {
  text: string;
  onText: (v: string) => void;
  busy: boolean;
  onBuild: () => void;
  onImport: (url: string) => void;
  /** "Buscar uma carta": só na tela inicial */
  onSearch?: () => void;
  submitLabel?: string;
  rows?: number;
  /** o cursor já no campo (na revisão, ao abrir "Editar a lista inteira") */
  autoFocus?: boolean;
}) {
  const id = useId();
  const link = deckLink(text);
  function submit(e: FormEvent) {
    e.preventDefault();
    if (link) onImport(link);
    else onBuild();
  }
  return (
    <form className="list-form" onSubmit={submit}>
      <label className="field-label" htmlFor={`${id}-lista`}>
        Lista ou link do deck
      </label>
      <textarea
        id={`${id}-lista`}
        className="decklist"
        value={text}
        onChange={(e) => onText(e.target.value)}
        aria-describedby={`${id}-ajuda`}
        spellCheck={false}
        autoComplete="off"
        placeholder={"1 Sol Ring\n1 Kona, Rescue Beastie\nou cole o link do Archidekt"}
        rows={rows}
        autoFocus={autoFocus}
      />
      <p id={`${id}-ajuda`} className="hint">
        Uma carta por linha, em inglês ou português. Links do Archidekt, Scryfall, TappedOut, EDHREC e CubeCobra entram direto; do Moxfield,
        MTGGoldfish, Deckstats e Liga Magic, copie a lista lá e cole aqui.
      </p>
      <button type="submit" className="btn btn--cta btn--wide" disabled={busy || !text.trim()}>
        {busy ? (link ? "Importando…" : "Montando…") : link ? "Importar o deck" : submitLabel}
        {!busy && <ArrowRight size={18} aria-hidden="true" />}
      </button>
      {(onSearch || !text.trim()) && (
        <div className="form-links">
          {onSearch && (
            <button type="button" className="link-btn" onClick={onSearch}>
              Buscar uma carta
            </button>
          )}
          {!text.trim() && (
            <button type="button" className="link-btn" onClick={() => onText(EXAMPLE_LIST)}>
              Ver um exemplo
            </button>
          )}
        </div>
      )}
    </form>
  );
}

export function CardSearch({ label, onAdd, onBack }: { label: string; onAdd: (hit: SearchHit) => void; onBack?: () => void }) {
  const id = useId();
  const [q, setQ] = useState("");
  const [rawHits, setHits] = useState<SearchHit[]>([]);
  const [active, setActive] = useState(-1);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const listId = `${id}-lista`;
  // com menos de 2 letras não há busca: a lista some sem precisar de estado extra
  const hits = q.trim().length >= 2 ? rawHits : [];

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      searchCards(term, ctrl.signal)
        .then((r) => {
          setHits(r);
          setActive(r.length ? 0 : -1);
          setError(null);
        })
        .catch((err: Error) => {
          if (err.name !== "AbortError") setError(err.message);
        });
    }, 180);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  function pick(hit: SearchHit) {
    onAdd(hit);
    setAdded(hit.name_pt ?? hit.name_en);
    setQ("");
    setHits([]);
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (!hits.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % hits.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a - 1 + hits.length) % hits.length);
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      pick(hits[active]);
    } else if (e.key === "Escape") {
      setHits([]);
    }
  }

  return (
    <div className="card-search">
      <label className="field-label" htmlFor={`${id}-q`}>
        {label}
      </label>
      <div className="combo">
        <Search className="combo-icon" size={17} aria-hidden="true" />
        <input
          id={`${id}-q`}
          className="input input--search"
          type="search"
          role="combobox"
          aria-expanded={hits.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-describedby={`${id}-status`}
          aria-activedescendant={active >= 0 && hits[active] ? `${listId}-${active}` : undefined}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setAdded(null);
          }}
          onKeyDown={onKey}
          placeholder="Nome em inglês ou português"
          autoComplete="off"
          spellCheck={false}
        />
        {hits.length > 0 && (
          <ul id={listId} role="listbox" className="combo-list" aria-label="Cartas encontradas">
            {hits.map((h, i) => (
              <li
                key={h.oracle_id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                className="combo-option"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(h)}
                onMouseEnter={() => setActive(i)}
              >
                <span className="combo-name">{h.name_pt ?? h.name_en}</span>
                {h.name_pt && h.name_pt !== h.name_en && <span className="combo-en">{h.name_en}</span>}
                {h.type_line?.startsWith("Token ") && <span className="combo-en">ficha</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
      <p id={`${id}-status`} className="hint" role="status">
        {error ?? (added ? `“${added}” entrou no pedido.` : "Escolha na lista para pôr uma cópia no pedido.")}
      </p>
      {onBack && (
        <div className="form-links">
          <button type="button" className="link-btn" onClick={onBack}>
            Colar uma lista ou um link
          </button>
        </div>
      )}
    </div>
  );
}
