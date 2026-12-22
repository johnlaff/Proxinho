# AGENTS.md

Regras deste repositório para agentes de IA (e pessoas). O que só vale para uma parte do código está em `.claude/rules/`.

## O que é

Proxinho: site que gera proxies de cartas com o texto oficial em português, sobre qualquer arte em inglês, e entrega um PDF no tamanho real (63 × 88 mm). Produção: https://proxinho.johnlaff.com. Produto em `PRODUCT.md`, decisões em `docs/adr/`, mapa dos arquivos em `docs/mapa-do-codigo.md`.

## Comandos

```bash
pnpm install                # pnpm 12, Node 24
pnpm db:seed:local          # cria o D1 local com uma amostra de cartas
pnpm dev                    # site + API em http://localhost:5173
pnpm exec vitest run tests/unit/<arquivo>.test.ts   # só os testes do que mudou
pnpm check                  # tipos + lint + formatação + testes de unidade
pnpm test:e2e               # Playwright, computador e celular (sobe o site sozinho)
pnpm test:data              # testes do pipeline (Python)
pnpm data:build             # pipeline completo de dados (~500 MB, ~5 min)
node scripts/codigo.ts      # resumo do código que desenha (o mesmo de `codigo` em /api/health)
pnpm regressao              # regressão visual contra a main (ADR 0027), mais de 2 h
```

Sem download de navegador: `PW_CHROMIUM_PATH=/caminho/do/chrome` antes do e2e e da regressão. Montagem das cartas no servidor e publicação: `docs/operacao.md`. Formatação é com o oxfmt (`pnpm exec oxfmt <arquivo>`): o prettier reformata arquivos inteiros.

## Pronto quando

1. Os testes do que você mudou passam, e o `pnpm check` passa uma vez no fim, antes do push. Não repita um teste que já passou se nenhum arquivo mudou.
2. Mudou a interface ou o fluxo do pedido: o `pnpm test:e2e` também passa. Mudou o pipeline: o `pnpm test:data`.
3. Mudou o resumo do código que desenha (`node scripts/codigo.ts`): uma rodada do `pnpm regressao`, com cada carta que mudou conferida no relatório, antes de pedir para publicar. As imagens ficam em `.regressao/`, porque o repositório é público.
4. Defeito corrigido tem um teste que falha sem a correção.

Se a mesma verificação falhar três vezes seguidas, pare e mostre o que falha. Faça o que foi pedido: outro trabalho que valha a pena vai numa lista no fim da resposta.

## Commits e pull requests

- Nenhuma linha de atribuição a IA, nem `Co-Authored-By` nem "Generated with Claude Code", em commit, título ou descrição, e o autor do commit não pode ser `noreply@anthropic.com`: o workflow "No AI attribution" reprova o PR. O container da nuvem vem com essa identidade; antes do primeiro commit, use a do dono, tirada do último commit dele:
  `a='repos/johnlaff/proxinho/commits?author=johnlaff&per_page=1'; git config user.name "$(gh api "$a" --jq '.[0].commit.author.name')"; git config user.email "$(gh api "$a" --jq '.[0].commit.author.email')"`
- Mudança de comportamento vem com teste. Mudança de arquitetura vem com ADR novo.
- A documentação que ficou errada com a mudança é corrigida no mesmo PR: README, `docs/arquitetura.md`, `docs/mapa-do-codigo.md`, `docs/operacao.md`, `docs/specs/`, `docs/roadmap.md`. Este arquivo só muda quando muda uma regra ou um comando.
- Publicar (deploy, D1, R2, merge na main) pede o ok do João a cada vez.

## Regras do produto

- Português do Brasil em código, comentários, interface e docs, com o jargão da comunidade ("deck", "sleeve", "proxy").
- Texto oficial primeiro: Arena (arquivos públicos da Untapped), impressões oficiais em PT (Scryfall e `data/traducao/transcritas.json`, ADR 0026) e, nas palavras-chave nunca impressas em PT, as dicas do Arena (ADR 0021). Só sem nenhuma delas entra a tradução não oficial (ADR 0025), sempre marcada como não oficial, porque quem joga precisa saber de onde vem o texto.
- Nunca monte um lembrete que nenhuma carta impressa tem nem troque palavras do texto oficial: o pipeline só conserta pontuação, espaço e palavra repetida.
- Nada extraído do cliente do Arena entra no repositório, salvo as dicas das palavras-chave (ADR 0021). O servidor só guarda cartas montadas pelo próprio motor, no R2 privado e com `noindex` (ADR 0022), nunca a imagem do Scryfall como veio.
- Tudo grátis: no GitHub, só `ubuntu-latest` e com o repositório público; o depósito das cartas não passa de 6 GB, porque a cota grátis do R2 (10 GB) é da conta inteira; nenhum segredo da montagem no GitHub (ADR 0023).
- Não use "Magic", "MTG" nem logos da Wizards como marca. O aviso de conteúdo de fã fica no site e no PDF.
- Interface segue `DESIGN.md` e `.impeccable/surfaces/`: contraste AA nos dois temas, alvos de toque de 44 px, nada só por cor. A marca é "a edição brasileira de qualquer carta" (ADR 0053); o João recusou o mote "na frente da carta".

## Regras por pasta

Carregam sozinhas no Claude Code quando ele lê um arquivo da pasta. Em outra ferramenta, leia a da parte que vai mudar antes de editar:

| Parte | Regra em `.claude/rules/` |
|---|---|
| `src/engine/` | `motor-caixa`, `motor-barras`, `motor-texto` e a da moldura: `motor-2003`, `motor-antigas`, `motor-sem-borda`, `motor-fichas`, `motor-planeswalker`, `motor-colunas`, `motor-divididas`, `motor-mecanicas` |
| `src/engine/lama*`, `vite.config.ts` | `rede-neural` |
| `data/`, `migrations/` | `dados` |
| `worker/` | `worker` |
| `src/app/`, `src/lib/` | `app` |
| `src/components/`, tema | `interface` |
| `scripts/`, `src/montagem/`, `.github/` | `montagem-e-ci` |

Linha nova numa regra só quando um teste não pega o caso (navegador, serviço externo, dado de terceiro). Escreva a regra de hoje, com o motivo e uma carta de exemplo como "SET NÚMERO", que entra sozinha na amostra da regressão; a história fica no ADR.
