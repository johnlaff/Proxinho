import { etaMs, type LamaStatus } from "../engine/lama";
import type { Backend, GpuProblem } from "../engine/lamaFiles";
import type { Outcome } from "./model";
import type { NeuralProgress } from "./preview";

/** Como cada resultado aparece escrito na interface (nunca só pela cor). */
export const OUTCOME_LABEL: Record<Outcome, string> = {
  reescrita: "Oficial: texto oficial em português",
  "nao-oficial": "Não oficial: tradução feita no padrão do Arena",
  "imagem-pt": "Oficial: imagem impressa em português",
  "sem-traducao": "Em inglês: ainda sem tradução oficial",
  moldura: "Em inglês: esta moldura ainda não é reescrita",
  apagador: "Em inglês: o apagador de texto não rodou neste navegador",
};

/**
 * As três etiquetas da Edição Brasileira (ADR 0053): oficial (o texto oficial escrito na arte ou a
 * imagem impressa em PT), não oficial (ADR 0025) e em inglês (os três motivos de sair na original).
 * São também os filtros da revisão; o motivo de cada carta fica em `OUTCOME_LABEL`, na gaveta.
 */
export type Label = "oficial" | "nao-oficial" | "ingles";

export const LABEL_OF: Record<Outcome, Label> = {
  reescrita: "oficial",
  "imagem-pt": "oficial",
  "nao-oficial": "nao-oficial",
  "sem-traducao": "ingles",
  moldura: "ingles",
  apagador: "ingles",
};

/** A etiqueta curta (na carta) e o nome do filtro. */
export const LABEL_SHORT: Record<Label, string> = { oficial: "Oficial", "nao-oficial": "Não oficial", ingles: "Em inglês" };
export const FILTER_LABEL: Record<Label, string> = { oficial: "Oficiais", "nao-oficial": "Não oficiais", ingles: "Em inglês" };
/** O aviso do filtro: "Mostrando só as cartas que saem em inglês". */
export const FILTER_NOTE: Record<Label, string> = {
  oficial: "com o texto oficial em português",
  "nao-oficial": "com a tradução não oficial",
  ingles: "que saem em inglês",
};

/** Quantas cartas (como no deck) há em cada etiqueta, pelas contas de `countOutcomes`. */
export function countLabels(counts: Record<Outcome, number>): Record<Label, number> {
  const out: Record<Label, number> = { oficial: 0, "nao-oficial": 0, ingles: 0 };
  for (const k of Object.keys(counts) as Outcome[]) out[LABEL_OF[k]] += counts[k];
  return out;
}

/** Tempo que falta, por extenso e arredondado: "alguns segundos", "cerca de 40 s", "cerca de 2 min". */
export function formatEta(ms: number): string {
  if (ms < 10_000) return "alguns segundos";
  if (ms < 55_000) return `cerca de ${Math.ceil(ms / 5000) * 5} s`;
  return `cerca de ${Math.max(1, Math.round(ms / 60_000))} min`;
}

/**
 * Andamento da rede neural numa carta que espera por ela (artes sem borda e planeswalkers), para a
 * prévia: `text` na gaveta, `short` na folha e `percent` para a barra (`null` sem medida: a barra
 * fica em movimento, sem número). Na fila, só diz que está na fila; na vez da carta, segue a
 * etapa do modelo (download com %, preparo) e depois os quadros da carta, com o tempo que falta
 * pela média dos quadros anteriores. `null` quando não há o que mostrar.
 */
export function neuralLine(
  s: LamaStatus,
  p: NeuralProgress | undefined,
  now = Date.now(),
): { text: string; short: string; percent: number | null } | null {
  if (!p || s.stage === "failed") return null;
  if (p.state === "queued") return { text: "Na fila do acabamento: as cartas antes desta vão primeiro.", short: "Na fila", percent: null };
  if (s.stage === "download") {
    const percent = s.total > 0 ? Math.min(99, Math.floor((100 * s.loaded) / s.total)) : null;
    return percent === null
      ? { text: "Baixando o apagador de texto…", short: "Baixando…", percent }
      : { text: `Baixando o apagador de texto: ${percent}%`, short: `Baixando ${percent}%`, percent };
  }
  if (s.stage === "prepare") return { text: "Preparando o apagador de texto…", short: "Preparando…", percent: null };
  if (!p.total) return { text: "Apagando o inglês…", short: "Apagando…", percent: null };
  const part = Math.min(p.done + 1, p.total);
  const eta = etaMs(s, p.total - p.done, now);
  // o quadro atual conta pelo tempo que já rodou dele (até 95%: a média é estimativa)
  const running = s.stage === "run" && s.since && s.frameMs ? Math.min(0.95, (now - s.since) / s.frameMs) : 0;
  const percent = Math.min(99, Math.floor((100 * (p.done + running)) / p.total));
  return {
    text: `Acabamento: parte ${part} de ${p.total}, ${eta === null ? "calculando o tempo" : formatEta(eta)}`,
    short: `Acabamento ${part}/${p.total}`,
    percent,
  };
}

/** O que o navegador oferece para a rede neural: WebGPU (`navigator.gpu`) e se é o Firefox. */
export type BrowserGpu = { gpu: boolean; firefox: boolean };

export function browserGpu(nav: { gpu?: unknown; userAgent?: string } = navigator): BrowserGpu {
  return { gpu: Boolean(nav.gpu), firefox: /\bFirefox\/\d/.test(nav.userAgent ?? "") };
}

/**
 * Onde o acabamento roda, para a gaveta. No processador a espera é bem maior (no celular, de 15 a
 * 60 s por quadro, contra 1 a 5 s na placa de vídeo), e a frase explica por quê, pelo que a worker
 * achou (`gpu`): sem adaptador (o Chrome do Android libera a placa de vídeo só em parte dos
 * aparelhos), só a simulada, ou a placa falhou no modelo. No Firefox, que ainda não deixa sites
 * usarem a placa de vídeo no Android nem no Linux, aponta o Chrome. `null` antes de o modelo
 * ficar pronto (ainda não se sabe onde ele roda).
 */
export function neuralWhere(backend: Backend | null, env: BrowserGpu, gpu: GpuProblem | null = null): string | null {
  if (backend === "webgpu") return "Rodando na placa de vídeo deste aparelho.";
  if (backend !== "wasm") return null;
  if (gpu === "falhou") return "Rodando no processador: a placa de vídeo deste aparelho falhou no acabamento.";
  if (gpu === "simulada")
    return "Rodando no processador: neste aparelho o navegador só oferece uma placa de vídeo simulada, mais lenta que o processador.";
  if (gpu === "sem-adaptador")
    return env.firefox
      ? "Rodando no processador: o Firefox não liberou a placa de vídeo deste aparelho para sites. No Chrome, o acabamento pode levar bem menos."
      : "Rodando no processador: o navegador não liberou a placa de vídeo deste aparelho para sites (no Android, o Chrome libera só em parte dos aparelhos).";
  if (env.gpu && !gpu) return "Rodando no processador: a placa de vídeo deste aparelho não serviu para o acabamento.";
  if (env.firefox)
    return "Rodando no processador: o Firefox ainda não deixa sites usarem a placa de vídeo neste aparelho. No Chrome, o acabamento costuma levar bem menos.";
  return "Rodando no processador: este navegador ainda não deixa sites usarem a placa de vídeo.";
}
