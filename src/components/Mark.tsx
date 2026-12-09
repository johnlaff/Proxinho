/**
 * O símbolo do Proxinho (ADR 0053): duas edições da mesma carta, a original (o contorno, atrás) e
 * a brasileira (em amarelo-ipê, na frente, com a caixa de texto vazada). As cores vêm do tema
 * (`--mark-back`, `--accent`, `--mark-cut`); o mesmo desenho está em `public/favicon.svg` e em
 * `scripts/marca.mjs`.
 */
export function Mark({ size = 30, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <rect x="17" y="3" width="24" height="33.6" rx="3.6" fill="none" stroke="var(--mark-back)" strokeWidth="3.2" />
      <rect x="7" y="11.4" width="24" height="33.6" rx="3.6" fill="var(--accent)" />
      <rect x="10.6" y="30.4" width="16.8" height="10.6" rx="1.4" fill="var(--mark-cut)" />
    </svg>
  );
}
