/**
 * Gaveta de uma carta: comparar a edição brasileira com a original em inglês, trocar a arte,
 * mudar a quantidade, ver no tamanho real e entender de onde veio o texto em português.
 *
 * Em telas largas (`docked`) ela fica fixa ao lado da grade, como a terceira coluna da revisão;
 * nas outras, abre por cima numa janela (ADR 0053).
 */
import { FlipHorizontal2, Minus, MousePointerClick, Plus, Ruler, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  displayName,
  frontFace,
  hasPtText,
  missKey,
  outcomeOf,
  selectedPrint,
  sideCount,
  yearOf,
  type Choice,
  type Entry,
  type Outcome,
  type Side,
} from "../app/model";
import { engineMisses, hurry, onEngineMiss, waitsForNeuralFill } from "../app/preview";
import { NeuralStage } from "./NeuralStage";
import { usePreview } from "./usePreview";
import { lamaStatus, onLamaStatus } from "../engine/lama";
import { printImage, scryfallImage, type PrintRecord } from "../engine/types";
import { LABEL_OF, OUTCOME_LABEL, type Label } from "../app/labels";
import { LabelIcon, OutcomeTag } from "./OutcomeTag";

interface Props {
  entry: Entry | null;
  /** fixa ao lado da grade (telas largas), em vez da janela por cima */
  docked?: boolean;
  onClose: () => void;
  onChoice: (key: string, choice: Choice) => void;
  onQuantity: (key: string, quantity: number) => void;
  onRemove: (key: string) => void;
}

function sourceNote(entry: Entry, outcome: Outcome): string {
  const c = entry.card;
  if (outcome === "imagem-pt") return "Imagem oficial impressa em português, sem reescrita.";
  if (outcome === "moldura") return "Esta arte tem uma moldura que ainda não é reescrita, então sai como a original, em inglês.";
  if (outcome === "apagador") return "O apagador de texto não rodou neste navegador, então esta arte saiu como a original, em inglês.";
  if (!hasPtText(c))
    return "Esta carta ainda não tem tradução oficial em português, então sai em inglês. Quando a tradução existir, ela aparece aqui sozinha.";
  if (c.source === "arena") return "Texto do MTG Arena, com a terminologia mais atual.";
  if (c.source === "nao-oficial") {
    const name =
      c.name_pt === c.name_en
        ? "O nome fica em inglês, porque a carta nunca saiu em português."
        : "O nome é o da impressão oficial em português.";
    return `Esta carta não tem texto oficial em português. A tradução é não oficial: as frases que já existem em cartas oficiais vêm iguais, e as outras foram traduzidas no padrão do Arena. ${name}`;
  }
  const tp = c.text_print;
  return tp
    ? `Texto oficial da impressão em português (${tp.set.toUpperCase()} ${tp.number}).`
    : "Texto oficial de uma impressão em português.";
}

export function CardDrawer({ entry, docked = false, onClose, onChoice, onQuantity, onRemove }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (entry && !docked && !d.open) d.showModal();
    if ((!entry || docked) && d.open) d.close();
  }, [entry, docked]);

  if (docked)
    return (
      <aside
        className="drawer drawer--docked"
        aria-label={entry ? "Carta escolhida" : "Nenhuma carta escolhida"}
        onKeyDown={(e) => e.key === "Escape" && entry && onClose()}
      >
        {entry ? (
          <DrawerBody key={entry.key} entry={entry} onClose={onClose} onChoice={onChoice} onQuantity={onQuantity} onRemove={onRemove} />
        ) : (
          <div className="drawer-empty">
            <MousePointerClick size={28} aria-hidden="true" />
            <p>Escolha uma carta para trocar a arte, mudar a quantidade ou comparar com a original em inglês.</p>
          </div>
        )}
      </aside>
    );

  return (
    <dialog
      ref={ref}
      className="drawer"
      aria-labelledby="drawer-title"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      {entry && (
        <DrawerBody key={entry.key} entry={entry} onClose={onClose} onChoice={onChoice} onQuantity={onQuantity} onRemove={onRemove} />
      )}
    </dialog>
  );
}

function DrawerBody({ entry, onClose, onChoice, onQuantity, onRemove }: Omit<Props, "entry" | "docked"> & { entry: Entry }) {
  const [trueSize, onTrueSize] = useState(false);
  const [sideWanted, setSide] = useState<Side>(0);
  const [view, setView] = useState<"pt" | "original">("pt");
  const twoSided = sideCount(entry) === 2;
  const side: Side = twoSided ? sideWanted : 0;
  const face = side === 1 ? (entry.card.faces[1] ?? frontFace(entry.card)) : frontFace(entry.card);
  const preview = usePreview(entry, side);
  const url = preview.url ?? null;
  // a carta aberta passa na frente da fila da rede neural
  useEffect(() => {
    hurry(entry, side);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview.key]);
  const misses = useSyncExternalStore(onEngineMiss, engineMisses);
  const outcome = outcomeOf(entry, misses);
  // a rede neural não rodou em nenhum modo: as artes sem borda saem na original
  const neural = useSyncExternalStore(onLamaStatus, lamaStatus);
  const neuralFailed = neural.stage === "failed";
  // arte que o motor já tentou e não reconheceu (Garruk espelhado da Secret Lair) sai em inglês;
  // sem a rede neural, a sem borda também
  const rewritable = (p: PrintRecord) => p.supported && !misses.has(missKey(p.id, 0)) && !(neuralFailed && p.border === "borderless");
  const name = displayName(entry.card);
  const translatable = hasPtText(entry.card);
  const unofficial = entry.card.source === "nao-oficial";

  const pt = entry.card.pt_print;
  const selectedId = entry.choice.kind === "print" ? entry.choice.printId : "pt";
  const print = selectedPrint(entry);
  // a original só faz sentido ao lado de uma reescrita: em inglês, a prévia já é a original
  const compare = entry.choice.kind === "print" && print !== null && LABEL_OF[outcome] !== "ingles";
  const showOriginal = compare && view === "original";
  const faceLabel = twoSided ? (side === 0 ? ", frente" : ", verso") : "";
  const where =
    entry.choice.kind === "pt"
      ? pt
        ? `${pt.set.toUpperCase()} ${pt.number}`
        : ""
      : print
        ? `${print.set_code.toUpperCase()} ${print.number}`
        : "";
  const subtitle = [entry.card.name_pt && entry.card.name_pt !== entry.card.name_en ? entry.card.name_en : "", where]
    .filter(Boolean)
    .join(" · ");
  const options = entry.prints.length + (pt ? 1 : 0);

  return (
    <div className="drawer-inner">
      <header className="drawer-head">
        <div>
          <h2 id="drawer-title" className="drawer-title">
            {name}
          </h2>
          {subtitle && <p className="drawer-en">{subtitle}</p>}
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
          <X size={20} aria-hidden="true" />
        </button>
      </header>

      <div className="drawer-scroll">
        {compare && (
          <div className="view-toggle" role="radiogroup" aria-label="Ver a carta em">
            {(
              [
                ["pt", "Português"],
                ["original", "Original em inglês"],
              ] as const
            ).map(([v, label]) => (
              <label key={v} className="view-opt" data-checked={view === v}>
                <input type="radio" name={`ver-${entry.key}`} value={v} checked={view === v} onChange={() => setView(v)} />
                <span>{label}</span>
              </label>
            ))}
          </div>
        )}

        <div className={trueSize ? "preview-card preview-card--real" : "preview-card"}>
          {showOriginal && print ? (
            <img
              key={`original-${print.id}-${side}`}
              src={printImage(print, "normal", side)}
              alt={`${entry.card.name_en}${faceLabel}, a carta original em inglês`}
            />
          ) : url ? (
            <img key={url} src={url} alt={`Prévia de ${name}${faceLabel}`} />
          ) : preview.draft ? (
            <img
              key={preview.draft}
              className="preview-draft"
              src={preview.draft}
              alt={`Prévia rápida de ${name}${faceLabel}, acabamento em andamento`}
            />
          ) : (
            <span className="tile-msg">
              <span>Montando a prévia…</span>
            </span>
          )}
        </div>

        <div className="drawer-facts">
          {!url && waitsForNeuralFill(entry, side) ? (
            <div className="drawer-finishing" role="status">
              <NeuralStage previewKey={preview.key} long />
              {preview.draft && (
                <p className="drawer-note">Já dá para ver o português. O acabamento refaz a arte atrás do texto, e o PDF sai com ele.</p>
              )}
            </div>
          ) : (
            <p className="drawer-source">
              <OutcomeTag outcome={outcome} />
              <span>{sourceNote(entry, outcome)}</span>
            </p>
          )}
          {outcome === "moldura" && (
            <p className="drawer-note">
              Escolha uma arte marcada “{unofficial ? "Não oficial" : "Oficial"}” para reescrever o texto, ou a imagem impressa em
              português, se houver.
            </p>
          )}
          {outcome === "apagador" && (
            <>
              <p className="drawer-note">Escolha uma arte de moldura comum, marcada “Oficial”, ou tente em outro navegador.</p>
              {neural.reason && (
                <details className="drawer-details">
                  <summary>Detalhe técnico</summary>
                  <code>{neural.reason}</code>
                </details>
              )}
            </>
          )}
          {face?.type_pt && translatable && <p className="drawer-type">{face.type_pt}</p>}
          <div className="drawer-actions">
            {twoSided && (
              <button
                type="button"
                className="btn btn--soft btn--small"
                aria-pressed={side === 1}
                onClick={() => setSide(side === 0 ? 1 : 0)}
              >
                <FlipHorizontal2 size={16} aria-hidden="true" />
                {side === 0 ? "Ver o verso" : "Ver a frente"}
              </button>
            )}
            <button type="button" className="btn btn--soft btn--small" aria-pressed={trueSize} onClick={() => onTrueSize(!trueSize)}>
              <Ruler size={16} aria-hidden="true" />
              {trueSize ? (
                <span>Voltar ao tamanho da prévia</span>
              ) : (
                <span>
                  Ver no tamanho real <span className="nowrap">(63 × 88 mm)</span>
                </span>
              )}
            </button>
          </div>
          {twoSided && <p className="hint">Carta de duas faces: a frente e o verso saem lado a lado na folha.</p>}
          {trueSize && <p className="hint">O tamanho na tela depende do seu monitor; no PDF ele é exato.</p>}
        </div>

        <div className="qty-row">
          <span className="field-label" id={`qtd-${entry.key}`}>
            Cópias
          </span>
          <div className="stepper" role="group" aria-labelledby={`qtd-${entry.key}`}>
            <button
              type="button"
              className="icon-btn"
              onClick={() => onQuantity(entry.key, entry.quantity - 1)}
              disabled={entry.quantity <= 1}
              aria-label="Uma cópia a menos"
            >
              <Minus size={18} aria-hidden="true" />
            </button>
            <output className="stepper-value" aria-live="polite">
              {entry.quantity}
            </output>
            <button
              type="button"
              className="icon-btn"
              onClick={() => onQuantity(entry.key, entry.quantity + 1)}
              disabled={entry.quantity >= 99}
              aria-label="Uma cópia a mais"
            >
              <Plus size={18} aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            className="btn btn--danger btn--small"
            onClick={() => {
              onRemove(entry.key);
              onClose();
            }}
          >
            <Trash2 size={16} aria-hidden="true" />
            Tirar do pedido
          </button>
        </div>

        <fieldset className="arts">
          <legend className="arts-title">
            Trocar a arte <span className="arts-count">· {options === 1 ? "1 opção" : `${options} opções`}</span>
          </legend>
          <div className="arts-grid">
            {pt && (
              <ArtOption
                name={entry.key}
                checked={selectedId === "pt"}
                onSelect={() => onChoice(entry.key, { kind: "pt" })}
                thumb={scryfallImage(pt.id, "small")}
                title="Impressão oficial em português"
                meta={`${pt.set.toUpperCase()} ${pt.number}${pt.hires ? "" : " · baixa resolução"}`}
                tag="Já em português"
                label="oficial"
              />
            )}
            {entry.prints.map((p) => (
              <ArtOption
                key={p.id}
                name={entry.key}
                checked={selectedId === p.id}
                onSelect={() => onChoice(entry.key, { kind: "print", printId: p.id })}
                thumb={printImage(p, "small")}
                title={p.set_name}
                meta={[`${p.set_code.toUpperCase()} ${p.number}`, yearOf(p), p.artist].filter(Boolean).join(" · ")}
                tag={translatable && rewritable(p) ? (unofficial ? "Não oficial" : "Oficial") : "Em inglês"}
                label={translatable && rewritable(p) ? (unofficial ? "nao-oficial" : "oficial") : "ingles"}
              />
            ))}
          </div>
        </fieldset>
      </div>
      <p className="sr-only" aria-live="polite">
        {OUTCOME_LABEL[outcome]}
      </p>
    </div>
  );
}

function ArtOption(props: {
  name: string;
  checked: boolean;
  onSelect: () => void;
  thumb: string;
  title: string;
  meta: string;
  tag: string;
  label: Label;
}) {
  return (
    <label className="art" data-checked={props.checked}>
      <input type="radio" name={`arte-${props.name}`} checked={props.checked} onChange={props.onSelect} className="art-radio" />
      <img className="art-thumb" src={props.thumb} alt="" loading="lazy" decoding="async" width={146} height={204} />
      <span className="art-text">
        <span className="art-title">{props.title}</span>
        <span className="art-meta">{props.meta}</span>
        <span className={`tag tag--${props.label}`}>
          <LabelIcon label={props.label} />
          {props.tag}
        </span>
      </span>
    </label>
  );
}
