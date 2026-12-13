<div align="center">

# Proxinho

**Free, no-account web app that builds print-ready Magic: The Gathering paper proxies with the official Portuguese text over any English printing.**

[proxinho.johnlaff.com](https://proxinho.johnlaff.com) · [README em português](README.md) · [Architecture (PT)](docs/arquitetura.md) · [Decisions (PT)](docs/adr/README.md)

<img src="docs/img/tela-revisao.webp" alt="Proxinho's Revisão screen in the dark theme: the Lista, Revisão and Impressão steps at the top, filters on the left, a grid of cards already in Portuguese, and a drawer comparing the Portuguese card with the English original" width="900">

</div>

> Detailed documentation (architecture, ADRs, known limits and build log) is in Portuguese, in [README.md](README.md) and `docs/`.

## The problem

The last Magic set printed in Portuguese came out in June 2024. Since then, physical cards exist only in English in Brazil, where around 5% of people speak English, while the digital game (MTG Arena) is still translated. Out of 38,832 Portuguese card images on Scryfall, only 4% are high resolution.

## What it does

- **Re-typesets any English printing:** erases the English name, type line and rules text, then writes the official Portuguese text from MTG Arena or official printings (88 transcribed from card images). Art, frame, mana cost, artist and copyright stay untouched.
- **Commander coverage:** 81.8% of Commander-legal cards have official Portuguese text ("Oficial"), rising to 98.4% among the 1,000 most played. Cards never released in Portuguese get an unofficial translation labeled "Não oficial" (ADR 0025), reaching 99.9% in Portuguese (measured December 2, 2026).
- **Deck import and search:** imports lists from Archidekt, Moxfield, Liga Magic, MTGO and Arena; accepts links from Archidekt, Scryfall, TappedOut, EDHREC and CubeCobra; searches by Portuguese name with "Você quis dizer…?" suggestions.
- **Two print outputs:** an exact-size PDF (63 × 88 mm) with crop marks and a scale ruler, or a ZIP with bleed-margin card images and an order ready for MPC Autofill (MakePlayingCards).
- **Private and shareable:** orders stay in the browser and go to a friend in a link, with no account and nothing stored on the server (ADR 0028).

## How it works

One Canvas 2D engine renders cards in both the browser and the batch builder. The most played cards are pre-rendered in batch on GitHub Actions into Cloudflare R2 (ADR 0022), and the rest render on the user's device. For planeswalkers and borderless printings, where text sits over artwork, a quantized LaMa model (37 MB) runs in a Web Worker with ONNX Runtime Web (WebGPU on the GPU, CPU fallback) to erase the text over the art directly in the browser.

## Stack

| Area | Technologies |
| --- | --- |
| Frontend | React 19, Vite 8, TypeScript 7 strict |
| Card and PDF | Canvas 2D (shared browser and batch engine), `pdf-lib`, quantized LaMa (37 MB) with ONNX Runtime Web |
| Edge and storage | Cloudflare Worker, D1, R2, Cache API (pre-rendered cards under 6 GB, within the R2 free tier) |
| Batch and data | Chromium with Playwright on 12 GitHub Actions runners writing to R2; daily Python (stdlib only) data pipeline on GitHub Actions |
| Quality and security | `oxlint`, `oxfmt`, Vitest, Playwright (desktop and mobile), pixel-by-pixel visual regression of ~630 cards against `main` (ADR 0027); SHA-pinned Actions, minimal permissions, OIDC to R2 with no stored secrets (ADR 0023) |

## Running locally

Requires Node 24, pnpm 12 and Python 3.12+ (full pipeline only).

```bash
git clone https://github.com/johnlaff/proxinho.git
cd proxinho
pnpm install
pnpm db:seed:local  # local DB with 14 cards, 1 token and 1 emblem
pnpm dev            # http://localhost:5173
```

Other commands: `pnpm check`, `pnpm test:e2e`, `pnpm build`.

## How it was built

Built with **AI-DLC** (AI-Driven Development Lifecycle): research and specification before code, recorded decisions (ADRs), tests as gates, and the product owner deciding what is irreversible. The step-by-step walkthrough is in [docs/aidlc.md](docs/aidlc.md) (in Portuguese).

## Legal

Proxinho is free, unofficial Fan Content permitted under the [Wizards of the Coast Fan Content Policy](https://company.wizards.com/en/legal/fancontentpolicy). Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC. Proxies are for personal use; do not sell.

Credits: card images from [Scryfall](https://scryfall.com); MTG Arena texts from public files by [Untapped.gg](https://untapped.gg); [LaMa](https://github.com/advimman/lama) (Apache 2.0) in the [lama-int4-int8](https://huggingface.co/othytenk/lama-int4-int8) build, running on [ONNX Runtime Web](https://onnxruntime.ai) (MIT).

## License

Code under the [MIT license](LICENSE). Card fonts (Beleren, Matrix Bold, Goudy Medieval, MPlantin) are not part of this repository; free fallbacks are used under the SIL Open Font License.

Made by [@johnlaff](https://github.com/johnlaff).
