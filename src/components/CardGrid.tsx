/**
 * A revisão da edição brasileira (ADR 0053): uma grade grande com cada carta do pedido, uma vez
 * por face (a frente e o verso das de duas faces), com o número de cópias na carta, o nome em
 * português e embaixo de onde veio a arte. Tocar numa carta abre a gaveta para trocar a arte,
 * mudar a quantidade ou comparar com a original em inglês.
 *
 * A ordem e as folhas de 9 do PDF continuam em `toSheets` (src/app/model.ts); a grade só
 * mostra as cartas, sem repetir as cópias.
 */
import { useEffect, useState, useSyncExternalStore } from "react";
import { buildOrder, displayName, outcomeOf, selectedPrint, sideCount, sortEntries, type Entry, type Side } from "../app/model";
import { LABEL_OF } from "../app/labels";
import { resolveNames } from "../app/api";
import { engineMisses, onEngineMiss, waitsForNeuralFill } from "../app/preview";
import { NeuralStage } from "./NeuralStage";
import { OutcomeTag } from "./OutcomeTag";
import { usePreview } from "./usePreview";

/** Cada face de cada entrada, na ordem do PDF (comandante, deck, sideboard, fichas). */
function gridFaces(entries: Entry[]): { entry: Entry; side: Side }[] {
  return sortEntries(entries).flatMap((entry) => Array.from({ length: sideCount(entry) }, (_, side) => ({ entry, side: side as Side })));
}

export function CardGrid({ entries, onOpen, openKey }: { entries: Entry[]; onOpen: (key: string) => void; openKey: string | null }) {
  return (
    <ol className="card-grid">
      {gridFaces(entries).map(({ entry, side }) => (
        <li key={`${entry.key}-${side}`}>
          <CardTile entry={entry} side={side} onOpen={onOpen} selected={entry.key === openKey} />
        </li>
      ))}
    </ol>
  );
}

const SOURCE_META = { arena: "texto do Arena", impresso: "texto impresso", "nao-oficial": "tradução não oficial" } as const;

/** A linha embaixo da carta: coleção e número · artista (ou "imagem impressa em português"). */
function metaOf(entry: Entry): string {
  if (entry.choice.kind === "pt") {
    const pt = entry.card.pt_print;
    return [pt ? `${pt.set.toUpperCase()} ${pt.number}` : "", "imagem impressa em PT"].filter(Boolean).join(" · ");
  }
  const p = selectedPrint(entry);
  return [p ? `${p.set_code.toUpperCase()} ${p.number}` : "", p?.artist ?? ""].filter(Boolean).join(" · ");
}

function faceName(entry: Entry, side: Side): string {
  if (sideCount(entry) === 1) return displayName(entry.card);
  const face = entry.card.faces[side];
  return face?.name_pt ?? face?.name_en ?? displayName(entry.card);
}

export function CardTile({
  entry,
  side,
  onOpen,
  selected,
}: {
  entry: Entry;
  side: Side;
  onOpen: (key: string) => void;
  selected: boolean;
}) {
  const [attempt, setAttempt] = useState(0);
  const current = usePreview(entry, side, attempt);
  const misses = useSyncExternalStore(onEngineMiss, engineMisses);
  const outcome = outcomeOf(entry, misses);
  const twoSided = sideCount(entry) === 2;
  const name = faceName(entry, side);
  const sideLabel = twoSided ? (side === 0 ? "frente" : "verso") : "";
  const meta = metaOf(entry);
  const source =
    LABEL_OF[outcome] === "ingles"
      ? "em inglês"
      : entry.choice.kind === "pt"
        ? "imagem impressa em português"
        : entry.card.source
          ? SOURCE_META[entry.card.source]
          : "";

  return (
    <div className="tile" data-selected={selected || undefined}>
      <button
        type="button"
        className="tile-card"
        aria-pressed={selected}
        onClick={() => (current.error ? setAttempt((a) => a + 1) : onOpen(entry.key))}
        aria-label={
          current.error
            ? `${name}: a imagem não carregou. Tentar de novo.`
            : `${name}${sideLabel ? ` (${sideLabel})` : ""}, ${entry.quantity > 1 ? `${entry.quantity} cópias, ` : ""}${source}. Trocar a arte ou comparar com a original.${current.draft && !current.url ? " Prévia rápida, acabamento em andamento." : ""}`
        }
      >
        {current.url ? (
          <img key={current.url} className="tile-img" src={current.url} alt="" draggable={false} />
        ) : current.draft ? (
          <>
            {/* rascunho: o português já no lugar, enquanto a rede neural refaz a arte atrás dele */}
            <img key={current.draft} className="tile-img tile-img--draft" src={current.draft} alt="" draggable={false} />
            <NeuralStage previewKey={current.key} />
          </>
        ) : current.error ? (
          <span className="tile-msg tile-msg--error">Não carregou. Toque para tentar de novo.</span>
        ) : (
          <span className="tile-msg">
            <span>{name}</span>
            {waitsForNeuralFill(entry, side) && <NeuralStage previewKey={current.key} />}
          </span>
        )}
        {LABEL_OF[outcome] !== "oficial" && side === 0 && <OutcomeTag outcome={outcome} />}
        {entry.quantity > 1 && side === 0 && (
          <span className="tile-qty" aria-hidden="true">
            ×{entry.quantity}
          </span>
        )}
      </button>
      <span className="tile-text">
        <span className="tile-name">{name}</span>
        <span className="tile-meta">
          {sideLabel && <span className="tile-side">{sideLabel} · </span>}
          {meta}
        </span>
      </span>
    </div>
  );
}

const EXAMPLE_NAMES = ["Lightning Bolt", "Sol Ring", "Llanowar Elves"];

/**
 * As três cartas de exemplo da tela inicial, montadas pelo motor como qualquer outra: a prova do
 * que o site faz antes de colar a lista. Sem a API, o leque fica vazio (e não ocupa espaço a mais).
 */
export function ExampleFan() {
  const [examples, setExamples] = useState<Entry[]>([]);
  useEffect(() => {
    const ctrl = new AbortController();
    resolveNames(EXAMPLE_NAMES, ctrl.signal)
      .then((res) =>
        setExamples(
          buildOrder(
            EXAMPLE_NAMES.map((name) => ({ quantity: 1, name, section: "main" })),
            res,
          ).entries,
        ),
      )
      .catch(() => undefined);
    return () => ctrl.abort();
  }, []);
  return (
    <figure className="fan" aria-label="Exemplos de cartas montadas pelo Proxinho">
      <ol className="fan-cards">
        {examples.map((e, i) => (
          <li key={e.key} className={`fan-card fan-card--${i}`}>
            <ExampleCard entry={e} />
          </li>
        ))}
      </ol>
      <figcaption className="fan-caption">Montadas agora, com o texto oficial em português.</figcaption>
    </figure>
  );
}

function ExampleCard({ entry }: { entry: Entry }) {
  const current = usePreview(entry, 0);
  const name = displayName(entry.card);
  return current.url || current.draft ? (
    <img className="fan-img" src={current.url ?? current.draft} alt={`Exemplo: ${name} em português`} draggable={false} />
  ) : (
    <span className="fan-img fan-img--blank" aria-hidden="true" />
  );
}
