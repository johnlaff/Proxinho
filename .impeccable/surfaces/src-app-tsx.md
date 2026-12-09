---
version: 2
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets:
  - "src/components/CardGrid.tsx"
  - "src/components/CardDrawer.tsx"
  - "src/components/FinishDialog.tsx"
  - "src/components/Mark.tsx"
  - "src/index.css"
---

# App do Proxinho (página única)

Mode: Operate. Visitante: jogador brasileiro de Commander com a lista pronta em outro site. Tarefa: colar a lista ou o link, conferir as cartas e as artes, baixar o PDF em tamanho real. Prova: a própria carta em português na tela, grande. Restrições: PT-BR, WCAG 2.2 AA nos dois temas, celular e desktop, nada de marcas da Wizards. Marca aprovada em 09/12/2026 (ADR 0053): o visual da proposta "A" com o texto da "Edição Brasileira".

## Direction contract

THESIS: O Proxinho faz a edição brasileira de qualquer carta. A tela é a mesa de quem joga, com as cartas já em português no centro, grandes, e a origem do texto de cada uma à vista. Recusa o "formulário à esquerda, lista de nomes à direita" de ferramenta de deck e a folha de impressão miniatura como objeto principal.

OWN-WORLD: Mesa de jogo brasileira. De dia, papel creme (#F7F6F0) com tinta verde quase preta (#141D19); de noite, a mesa (#0A110E) e o feltro (#1D2823) com texto papel. Amarelo-ipê (#F8CC2F) como a cor da edição brasileira: o símbolo, o passo atual, o botão principal, o anel da carta escolhida. Coral (#F68771) só para "Em inglês" e erros. Funnel Display nos títulos e no nome, Funnel Sans no resto. O símbolo: duas cartas sobrepostas, a de trás em contorno (a edição em inglês) e a da frente cheia em ipê (a brasileira).

STORY: A pessoa entende em segundos que cola a lista e recebe a edição brasileira das cartas; acredita porque vê as cartas de exemplo e depois as dela já em português; confere as que dizem "Não oficial" ou "Em inglês"; age em "Baixar PDF".

FIRST VIEWPORT: Topo com o símbolo e o nome Proxinho à esquerda, os passos Lista › Revisão › Impressão no meio e o botão do tema à direita. Tela inicial em duas colunas: o sobretítulo "Edição brasileira", o título "A edição brasileira de qualquer carta.", o parágrafo e um leque de três cartas montadas na hora; ao lado, um campo só, "Lista ou link do deck", o botão "Montar as cartas" e o link "Buscar uma carta". No celular, título, campo e leque, um embaixo do outro.

FORM: Mesa com a grade de cartas. Assinatura: cada carta da grade, no canto real e na proporção 63:88, com a etiqueta de origem quando não é oficial, o número de cópias e a legenda (coleção, número, artista); a escolhida ganha um anel de ipê. Interação assinada: tocar numa carta abre a gaveta, encaixada à direita no desktop largo, com o seletor Português | Original em inglês, as artes para trocar e o contador de cópias. Raises: filtros por etiqueta (Todas, Oficiais, Não oficiais, Em inglês) com contagem; barra de impressão fixa com o acabamento em uma linha; janela "Impressão" curta (papel, uso, qualidade); tema claro e escuro antes da primeira pintura.

VOICE: Formal e direta, da Edição Brasileira: "Montar as cartas", "Confira a edição brasileira", "Confira a grafia", "Baixar PDF". Nunca o mote "na frente da carta".

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance (os PNGs de `public/` saem de `scripts/marca.mjs`).
