#!/usr/bin/env node
/**
 * Gera as imagens da marca em public/: os ícones do app instalado (manifest.webmanifest) e a
 * prévia do link (og.png, 1200 × 630), desenhados aqui em HTML e SVG e fotografados no Chromium.
 * Tudo vem do DESIGN.md (ADR 0053): o símbolo das duas cartas, a mesa, o papel, o amarelo-ipê e a
 * Funnel Display. Nenhuma arte de carta entra (as artes são da Wizards e dos artistas).
 *
 *     node scripts/marca.mjs     # regrava os PNGs; rode de novo ao mudar a marca
 *
 * Sem download de navegador: PW_CHROMIUM_PATH=/caminho/do/chrome node scripts/marca.mjs
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = join(ROOT, "public");
const fontFile = (pkg, file) => readFileSync(join(ROOT, "node_modules/@fontsource-variable", pkg, "files", file)).toString("base64");
const display = fontFile("funnel-display", "funnel-display-latin-wght-normal.woff2");
const sans = fontFile("funnel-sans", "funnel-sans-latin-wght-normal.woff2");

const MESA = "#0a110e";
const FELTRO = "#1d2823";
const PAPEL = "#f7f6f0";
const IPE = "#f8cc2f";
const TINTA = "#141d19";

/**
 * O símbolo (src/components/Mark.tsx), em `size` px: a carta original em contorno (`back`), a
 * brasileira na frente (`front`) e a caixa de texto vazada (`cut`).
 */
const mark = (size, { back = PAPEL, front = IPE, cut = MESA, stroke = 3.2 } = {}) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 48 48"><rect x="17" y="3" width="24" height="33.6" rx="3.6" fill="none" stroke="${back}" stroke-width="${stroke}"/><rect x="7" y="11.4" width="24" height="33.6" rx="3.6" fill="${front}"/><rect x="10.6" y="30.4" width="16.8" height="10.6" rx="1.4" fill="${cut}"/></svg>`;

const page = (body, width, height) => `<!doctype html><html><head><style>
@font-face { font-family: "Funnel Display"; src: url(data:font/woff2;base64,${display}) format("woff2"); font-weight: 300 800; }
@font-face { font-family: "Funnel Sans"; src: url(data:font/woff2;base64,${sans}) format("woff2"); font-weight: 300 800; }
* { margin: 0; box-sizing: border-box; }
html, body { width: ${width}px; height: ${height}px; overflow: hidden; }
body { font-family: "Funnel Sans", sans-serif; color: ${PAPEL}; }
</style></head><body>${body}</body></html>`;

/** Ícone quadrado: o símbolo em tinta sobre o ipê, a cor da edição brasileira. `pad`: área segura do ícone mascarável. */
const icon = (size, pad) =>
  page(
    `<div style="width:${size}px;height:${size}px;background:${IPE};display:grid;place-items:center">${mark(Math.round(size * (1 - 2 * pad)), { back: TINTA, front: TINTA, cut: IPE, stroke: 2.8 })}</div>`,
    size,
    size,
  );

/** A prévia do link: o nome, o mote e o símbolo grande, na mesa. */
const og = page(
  `<div style="position:relative;width:1200px;height:630px;background:${MESA};padding:72px 80px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden">
    <div style="position:absolute;right:-130px;top:50%;transform:translateY(-50%) rotate(-6deg)">${mark(540, { stroke: 1.6 })}</div>
    <div style="position:relative;display:flex;align-items:center;gap:16px">
      ${mark(64)}
      <span style="font-family:'Funnel Display';font-weight:700;font-size:52px;letter-spacing:-0.04em">Proxinho</span>
    </div>
    <div style="position:relative;max-width:700px">
      <div style="font-size:20px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#b8c0b9">Edição brasileira</div>
      <div style="margin-top:18px;font-family:'Funnel Display';font-weight:700;font-size:84px;line-height:1.02;letter-spacing:-0.035em">A edição brasileira de qualquer carta.</div>
      <div style="margin-top:26px;font-size:28px;line-height:1.4;color:#b8c0b9;max-width:620px">Texto oficial em português sobre a arte que você quiser, pronto para imprimir em 63 × 88 mm.</div>
    </div>
    <div style="position:relative;display:flex;gap:12px;font-size:22px;font-weight:700">
      <span style="padding:10px 18px;border-radius:999px;background:${FELTRO}">Lista</span>
      <span style="padding:10px 18px;border-radius:999px;background:${FELTRO}">Revisão</span>
      <span style="padding:10px 18px;border-radius:999px;background:${IPE};color:${MESA}">Impressão</span>
    </div>
  </div>`,
  1200,
  630,
);

const SHOTS = [
  ["icone-192.png", icon(192, 0.16), 192, 192],
  ["icone-512.png", icon(512, 0.16), 512, 512],
  ["icone-mascaravel-512.png", icon(512, 0.24), 512, 512],
  ["apple-touch-icon.png", icon(180, 0.16), 180, 180],
  ["og.png", og, 1200, 630],
];

const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
try {
  for (const [file, html, width, height] of SHOTS) {
    const tab = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await tab.setContent(html);
    await tab.evaluate(() => document.fonts.ready);
    await tab.screenshot({ path: join(PUBLIC, file), type: "png" });
    await tab.close();
    console.log(`public/${file}`);
  }
} finally {
  await browser.close();
}
