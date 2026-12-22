---
paths:
  - "scripts/**"
  - "src/montagem/**"
  - "vite.montagem.config.ts"
  - ".github/**"
  - "vitest.config.ts"
  - "package.json"
  - "pnpm-workspace.yaml"
---

# Montagem no servidor, scripts e CI

## Regras

- `pnpm montagem:build` monta a página do montador em lote (ADR 0022) em `.montagem/`; `pnpm montagem:serve` a serve em http://localhost:5198; `pnpm montagem -- --enviar` grava no servidor as cartas que faltam (`CARTAS_TOKEN`; no GitHub, o workflow "Montagem", sem senha).
- Fonte nova que ainda não está no KV do site: ponha em `.fontes-oficiais/` e a regressão a usa.

## Erros que já aconteceram

- A carta do servidor (ADR 0022) só é achada com a chave que o site calcula: o montador roda o build do mesmo commit do site (`vite.montagem.config.ts` leva o mesmo `drawingHash`, de `scripts/codigo.ts`), só grava se o site no ar é desse código (`codigo` em `/api/health`) e confere as fontes oficiais (`o|o`) antes de começar; montar de outro commit grava cartas que ninguém acha. Arquivo novo que muda o desenho entra na lista de `scripts/codigo.ts`, senão o servidor (e o navegador) servem a carta velha. E a carta que saiu na original porque a rede neural não rodou nunca vai para o servidor (`reason: "neural"`).
- Os testes do motor processam a carta inteira pixel a pixel e, na máquina do GitHub com a cobertura, levam de 4 a 6 vezes o tempo daqui: o da moldura de 1993 com o bisel (Mountain, CED 297) levava 4,3 s e um dia passou dos 5 s do padrão do Vitest, e a esteira falhou sem nada quebrado. O limite é `testTimeout` em `vitest.config.ts` (30 s); teste novo do motor que leve mais de 1 s aqui usa uma imagem menor.
- O pnpm 12 no CI (`--frozen-lockfile`) falha com `ERR_PNPM_IGNORED_BUILDS` quando uma dependência nova tem script de instalação: decida em `pnpm-workspace.yaml` (`allowBuilds`, `true` ou `false`) no mesmo commit da dependência.
