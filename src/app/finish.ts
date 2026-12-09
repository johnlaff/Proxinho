/**
 * O acabamento do PDF (papel, uso, redução para o sleeve e qualidade), guardado no navegador, e a
 * linha que o resume na barra de impressão (ADR 0053).
 */
import type { Quality } from "./printFaces";
import type { Paper, PrintMode } from "../lib/pdf";

export interface Settings {
  paper: Paper;
  mode: PrintMode;
  shrink: boolean;
  quality: Quality;
}
export const DEFAULT_SETTINGS: Settings = { paper: "a4", mode: "sleeve", shrink: false, quality: "padrao" };

export const PAPER_LABEL: Record<Paper, string> = { a4: "A4", letter: "Carta" };
export const MODE_LABEL: Record<PrintMode, string> = { sleeve: "dentro do sleeve", full: "carta inteira" };

/** "A4 · dentro do sleeve · 300 dpi": o acabamento numa linha, na barra de impressão. */
export const finishLine = (s: Settings) =>
  [PAPER_LABEL[s.paper], MODE_LABEL[s.mode], s.quality === "alta" ? "480 dpi" : "300 dpi"].join(" · ");
