/**
 * Tema claro e escuro (ADR 0053). Sem escolha, o site segue o tema do aparelho, só pelo CSS
 * (`prefers-color-scheme`). O botão do cabeçalho grava a escolha em `proxinho:tema` e põe
 * `data-theme` no `<html>`; `public/tema.js` faz o mesmo antes da primeira pintura, para a página
 * não piscar no tema errado ao abrir.
 */
export type Theme = "claro" | "escuro";

const KEY = "proxinho:tema";
const DARK = "(prefers-color-scheme: dark)";
/** A cor da barra do navegador no celular, a mesma do fundo de cada tema. */
const BAR: Record<Theme, string> = { claro: "#f7f6f0", escuro: "#0a110e" };

export function storedTheme(): Theme | null {
  try {
    const t = localStorage.getItem(KEY);
    return t === "claro" || t === "escuro" ? t : null;
  } catch {
    return null;
  }
}

export function systemTheme(): Theme {
  return typeof matchMedia === "function" && matchMedia(DARK).matches ? "escuro" : "claro";
}

/** O tema em uso: o escolhido no botão ou, sem escolha, o do aparelho. */
export function currentTheme(): Theme {
  return storedTheme() ?? systemTheme();
}

const listeners = new Set<() => void>();

/** Grava a escolha e aplica: `data-theme` no `<html>` e a cor da barra do navegador. */
export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* modo anônimo: vale só nesta visita */
  }
  document.documentElement.dataset.theme = theme;
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) meta.content = BAR[theme];
  listeners.forEach((l) => l());
}

/** Para o `useSyncExternalStore`: avisa quando a escolha ou o tema do aparelho mudam. */
export function onThemeChange(listener: () => void): () => void {
  listeners.add(listener);
  const media = typeof matchMedia === "function" ? matchMedia(DARK) : null;
  media?.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    media?.removeEventListener("change", listener);
  };
}
