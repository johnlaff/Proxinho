/**
 * Fichas e emblemas que o deck cria: aparecem ao lado da revisão para a pessoa escolher
 * quais imprimir, uma de cada (a quantidade muda depois, como nas cartas).
 */
import type { Resolved } from "../app/api";
import { hasPtText, isEmblem, tokenDetails } from "../app/model";

interface Props {
  tokens: Resolved[];
  onAdd: (items: Resolved[]) => void;
  onDismiss: () => void;
}

export function TokenSuggestions({ tokens, onAdd, onDismiss }: Props) {
  if (!tokens.length) return null;
  const emblems = tokens.some((t) => t.card && isEmblem(t.card));
  return (
    <section className="tokens" aria-labelledby="tokens-title">
      <h2 id="tokens-title" className="tokens-title">
        {emblems ? "Fichas e emblemas que o deck cria" : "Fichas que o deck cria"}
      </h2>
      <p className="hint">Elas entram com uma cópia cada, no fim das folhas.</p>
      <ul className="token-list">
        {tokens.map((t) => {
          const card = t.card!;
          const pt = hasPtText(card);
          return (
            <li key={card.oracle_id} className="token-row">
              <span className="token-name">
                {card.name_pt ?? card.name_en}
                <span className="token-meta">
                  {tokenDetails(card)}
                  {!pt && " · em inglês, sem tradução oficial"}
                  {pt && card.source === "nao-oficial" && " · tradução não oficial"}
                </span>
              </span>
              <button
                type="button"
                className="btn btn--soft btn--small token-add"
                onClick={() => onAdd([t])}
                aria-label={
                  isEmblem(card)
                    ? `Incluir o ${card.name_pt ?? card.name_en}`
                    : `Incluir a ficha ${card.name_pt ?? card.name_en} ${tokenDetails(card)}`
                }
              >
                Incluir
              </button>
            </li>
          );
        })}
      </ul>
      <div className="token-actions">
        {tokens.length > 1 && (
          <button type="button" className="btn btn--soft btn--small" onClick={() => onAdd(tokens)}>
            {emblems ? `Incluir todos (${tokens.length})` : `Incluir as ${tokens.length} fichas`}
          </button>
        )}
        <button type="button" className="link-btn" onClick={onDismiss}>
          Agora não
        </button>
      </div>
    </section>
  );
}
