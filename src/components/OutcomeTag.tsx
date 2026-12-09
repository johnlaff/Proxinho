/**
 * A etiqueta do resultado de uma carta, sempre com texto e forma, nunca só cor (ADR 0053):
 * "Oficial" com o visto, "Não oficial" com o círculo tracejado e "Em inglês" com o ponto coral.
 * `long` escreve o motivo inteiro (na gaveta).
 */
import { Check } from "lucide-react";
import { LABEL_OF, LABEL_SHORT, OUTCOME_LABEL, type Label } from "../app/labels";
import type { Outcome } from "../app/model";

export function LabelIcon({ label }: { label: Label }) {
  if (label === "oficial") return <Check className="label-icon" size={13} strokeWidth={3} aria-hidden="true" />;
  return <span className={`label-dot label-dot--${label}`} aria-hidden="true" />;
}

export function OutcomeTag({ outcome, long = false }: { outcome: Outcome; long?: boolean }) {
  const label = LABEL_OF[outcome];
  return (
    <span className={`tag tag--${label}`} title={OUTCOME_LABEL[outcome]}>
      <LabelIcon label={label} />
      {long ? OUTCOME_LABEL[outcome] : LABEL_SHORT[label]}
    </span>
  );
}
