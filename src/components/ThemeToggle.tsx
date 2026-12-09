/** Botão do tema no cabeçalho: troca entre o claro e o escuro e lembra a escolha (src/app/theme.ts). */
import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { currentTheme, onThemeChange, setTheme } from "../app/theme";

export function ThemeToggle() {
  const theme = useSyncExternalStore(onThemeChange, currentTheme, () => "claro" as const);
  const next = theme === "escuro" ? "claro" : "escuro";
  return (
    <button type="button" className="icon-btn theme-btn" onClick={() => setTheme(next)} aria-label={`Mudar para o tema ${next}`}>
      {theme === "escuro" ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
    </button>
  );
}
