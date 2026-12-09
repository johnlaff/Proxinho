---
name: Proxinho
description: A edição brasileira de qualquer carta. Proxies com o texto oficial em português, conferidas carta a carta antes de imprimir.
colors:
  # tema claro (padrão)
  papel: "#f7f6f0"
  superficie: "#ffffff"
  relevo: "#ecece4"
  relevo-hover: "#e1e2d8"
  filete: "#d6d9d0"
  filete-forte: "#7c857e"
  borda-campo: "#7c857e"
  tinta: "#141d19"
  tinta-2: "#262f2a"
  tinta-3: "#45504b"
  apagado: "#566059"
  ipe: "#f8cc2f"
  ipe-hover: "#f0c01c"
  ipe-lavado: "#fff3c4"
  coral: "#f68771"
  perigo: "#a8321c"
  perigo-lavado: "#fde8e3"
  texto-perigo: "#9e2f1a"
  # tema escuro
  mesa: "#0a110e"
  superficie-escura: "#131c18"
  feltro: "#1d2823"
  feltro-hover: "#26332d"
  filete-escuro: "#26312c"
  filete-forte-escuro: "#45504b"
  borda-campo-escura: "#6b766f"
  texto-claro: "#f7f6f0"
  texto-claro-2: "#e3e6e1"
  texto-claro-3: "#b8c0b9"
  apagado-escuro: "#929b94"
  ipe-hover-escuro: "#fbd84f"
  ipe-lavado-escuro: "#2a2713"
  perigo-lavado-escuro: "#2a1712"
  texto-perigo-escuro: "#fbb4a5"
typography:
  display:
    fontFamily: "Funnel Display Variable, Funnel Sans Variable, system-ui, sans-serif"
    fontSize: "clamp(2rem, 1.25rem + 3.2vw, 3.75rem)"
    fontWeight: 700
    lineHeight: 1.04
    letterSpacing: "-0.035em"
  wordmark:
    fontFamily: "Funnel Display Variable, Funnel Sans Variable, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Funnel Display Variable, Funnel Sans Variable, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Funnel Display Variable, Funnel Sans Variable, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 650
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Funnel Sans Variable, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  lead:
    fontFamily: "Funnel Sans Variable, system-ui, sans-serif"
    fontSize: "clamp(0.9375rem, 0.85rem + 0.4vw, 1.1875rem)"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Funnel Sans Variable, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
  eyebrow:
    fontFamily: "Funnel Sans Variable, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    letterSpacing: "0.12em"
    textTransform: "uppercase"
  tag:
    fontFamily: "Funnel Sans Variable, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.2
  caption:
    fontFamily: "Funnel Sans Variable, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.35
rounded:
  small: "10px"
  base: "12px"
  field: "14px"
  panel: "16px"
  dock: "22px"
  pill: "999px"
  card: "4.6% / 3.3%"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "48px"
  gutter: "clamp(16px, 3vw, 32px)"
components:
  button-primary:
    backgroundColor: "{colors.ipe}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.base}"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.ipe-hover}"
  button-cta:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.papel}"
    rounded: "{rounded.field}"
    height: "52px"
  button-cta-dark:
    backgroundColor: "{colors.ipe}"
    textColor: "{colors.mesa}"
  button-soft:
    backgroundColor: "{colors.relevo}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.base}"
    height: "48px"
  button-soft-hover:
    backgroundColor: "{colors.relevo-hover}"
  icon-button:
    rounded: "{rounded.base}"
    size: "44px"
  input:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.base}"
    borderColor: "{colors.borda-campo}"
  step-current:
    backgroundColor: "{colors.ipe}"
    textColor: "{colors.tinta}"
    size: "24px"
  tag-oficial:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.papel}"
    typography: "{typography.tag}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  tag-nao-oficial:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.tinta}"
    typography: "{typography.tag}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  tag-ingles:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.mesa}"
    typography: "{typography.tag}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  card-tile:
    rounded: "{rounded.card}"
    minWidth: "136px"
  drawer-docked:
    backgroundColor: "{colors.superficie}"
    rounded: "{rounded.dock}"
    width: "380px"
  print-bar:
    backgroundColor: "{colors.superficie}"
  message-error:
    backgroundColor: "{colors.perigo-lavado}"
    textColor: "{colors.texto-perigo}"
    rounded: "{rounded.base}"
---

# Design System: Proxinho

## Overview

**Creative North Star: "A Edição Brasileira"**

O Proxinho faz a edição brasileira de qualquer carta. A tela é a mesa de quem joga: papel creme de dia, feltro verde quase preto de noite, e em cima dela as cartas já montadas em português, grandes, uma ao lado da outra. O amarelo-ipê é a cor da edição brasileira: está no símbolo, no passo em que a pessoa está e no botão que leva adiante. Todo o resto recua para as cartas aparecerem.

O caminho tem três passos, sempre à vista no topo: **Lista › Revisão › Impressão**. A tela inicial é um campo só (a lista ou o link do deck, com a busca pelo nome a um toque) ao lado de um leque de cartas de exemplo montadas na hora. A revisão é uma grade de cartas com a origem do texto em cada uma, uma gaveta para trocar a arte ou comparar com a original e uma barra fixa com o "Baixar PDF". A impressão é uma janela curta com o papel, o uso e a qualidade.

Duas famílias da mesma casa fazem o trabalho: a Funnel Display, de traço largo e cantos vivos, no nome, nos títulos e nas chamadas; a Funnel Sans, legível e tranquila, em todo o resto. A voz é formal e direta ("Confira a grafia", "Montar as cartas").

**Key Characteristics:**
- As cartas são o objeto principal; a interface é a mesa em volta delas.
- Dois temas completos, claro (papel) e escuro (mesa), escolhidos pelo sistema ou pelo botão do topo.
- O ipê é a única cor de marca; o coral só avisa ("Em inglês" e erros).
- Três etiquetas para a origem do texto, sempre com palavra e forma: Oficial, Não oficial, Em inglês.
- Cantos generosos (12 a 22 px) na casca; o canto real da carta (4,6% / 3,3%) nas cartas.
- O símbolo: duas cartas sobrepostas, a de trás em inglês e a da frente, em ipê, a edição brasileira.

## Colors

Uma mesa e um papel, com o ipê para a marca e a ação e o coral para o aviso.

### Primary
- **Ipê** (ipe, #f8cc2f): a cor da edição brasileira. A carta da frente do símbolo, o fundo dos ícones do app, o passo atual, o botão principal ("Baixar PDF", "Montar as cartas" no tema escuro), o anel da carta escolhida na grade, a seleção de texto e, no tema escuro, os links e o contorno de foco. Recebe sempre texto em tinta ou mesa, nunca branco. Passa a **Ipê Hover** (#f0c01c no claro, #fbd84f no escuro) com o ponteiro em cima.
- **Ipê Lavado** (ipe-lavado, #fff3c4 no claro, #2a2713 no escuro): o fundo da arte escolhida na gaveta e dos avisos de sucesso.

### Secondary
- **Coral** (coral, #f68771): a etiqueta "Em inglês" e o ponto dela no filtro, com texto em mesa. Os dois temas usam o mesmo coral.
- **Perigo** (perigo, #a8321c no claro; coral no escuro): texto de erro, o botão de tirar do pedido e a borda da lista de nomes não encontrados. As mensagens de erro usam o **Perigo Lavado** (#fde8e3 / #2a1712) com o **Texto de Perigo** (#9e2f1a / #fbb4a5).

### Neutral
- **Papel** (papel, #f7f6f0) e **Mesa** (mesa, #0a110e): o fundo da página em cada tema, e o `theme-color` da barra do navegador.
- **Superfície** (#ffffff / #131c18): campos, gaveta, janela da impressão, barra de impressão.
- **Relevo** (#ecece4) e **Feltro** (#1d2823): botões suaves, filtros, o espaço da carta que ainda monta, o hover dos links do topo; passam a #e1e2d8 / #26332d no hover.
- **Tinta** (tinta, #141d19) e **Texto Claro** (#f7f6f0): o texto principal. No tema claro a tinta também é o botão de chamada da tela inicial, a etiqueta "Oficial", o número de cópias e o contorno de foco.
- **Tinta 2** (#262f2a / #e3e6e1), **Tinta 3** (#45504b / #b8c0b9) e **Apagado** (#566059 / #929b94): texto de apoio, legendas das cartas, rótulos e passos ainda não feitos.
- **Filete** (#d6d9d0 / #26312c) e **Filete Forte** (#7c857e / #45504b): divisórias e o fio entre os passos. A **Borda do Campo** (#7c857e / #6b766f) tem 3:1 contra o fundo nos dois temas.

### Named Rules
**The Ipê É a Edição Rule.** O ipê marca o que é da edição brasileira e o próximo passo; não vira fundo de seção nem decoração. Nunca com texto branco.

**The Coral Só Avisa Rule.** O coral diz "esta carta sai em inglês" ou "algo deu errado". Nunca é botão principal, nunca é marca.

**The Dois Temas Rule.** Toda cor tem par no outro tema (variáveis em `:root` e em `:root[data-theme="escuro"]`, repetidas no `prefers-color-scheme: dark`). Cada par passa no contraste AA; a regra vale para a cor nova antes de ela entrar.

## Typography

**Display Font:** Funnel Display Variable (com Funnel Sans e system-ui)
**Body Font:** Funnel Sans Variable (com system-ui, -apple-system, Segoe UI)

**Character:** Uma grotesca de traço largo e cantos vivos para nomear, e a irmã de texto, aberta e calma, para explicar. As duas vêm do pacote `@fontsource-variable`, servidas pelo próprio site (o CSP não aceita fontes de fora).

### Hierarchy
- **Display** (Funnel Display 700, clamp de 2rem a 3.75rem, entrelinha 1.04, espaçamento -0.035em): o título da tela inicial, "A edição brasileira de qualquer carta.", com `text-wrap: balance`.
- **Wordmark** (Funnel Display 700, 1.5rem, -0.04em): o nome Proxinho, com P maiúsculo, ao lado do símbolo no topo e no rodapé.
- **Headline** (Funnel Display 700, 1.75rem, -0.03em): o nome do deck no alto da revisão (o comandante, o nome do link ou "Seu pedido").
- **Title** (Funnel Display 650, 1.375rem, -0.02em): títulos de bloco ("Confira a edição brasileira", "Impressão", "Como funciona").
- **Lead** (Funnel Sans 400, clamp de 0.9375rem a 1.1875rem, entrelinha 1.45, até 44ch): o parágrafo de abertura.
- **Body** (Funnel Sans 400, 1rem, entrelinha 1.5): texto corrido e campos.
- **Label** (Funnel Sans 700, 0.875rem): rótulos de campo e de grupo, filtros, passos.
- **Eyebrow** (Funnel Sans 700, 0.75rem, maiúsculas, espaçamento 0.12em): o sobretítulo ("Edição brasileira", "Passo 3 de 3").
- **Tag** (Funnel Sans 700, 0.75rem): as etiquetas de origem e o número de cópias.
- **Caption** (Funnel Sans 400, 0.75rem, entrelinha 1.35): a legenda sob cada carta (coleção e número · artista).

### Named Rules
**The Duas Irmãs Rule.** Funnel Display para nomear, Funnel Sans para o resto. Nenhuma terceira família na interface (as fontes da carta, Beleren e MPlantin, são do motor, não da casca).

**The Número Tabular Rule.** Contagens, quantidades, passos e folhas usam algarismos tabulares.

## Layout

Largura máxima de 1480px com respiro lateral fluido (gutter, de 16 a 32px).

**Tela inicial** (pedido vazio): duas colunas a partir de 900px. À esquerda o sobretítulo, o título, o parágrafo e o leque de três cartas de exemplo; à direita o campo único, "Lista ou link do deck", com o botão "Montar as cartas" ("Importar o deck" quando é um link). Abaixo de 900px, uma coluna: título, campo e leque.

**Revisão** (pedido com cartas): uma grade com as áreas cabeçalho do deck, ferramentas, mais opções, cartas, gaveta e barra.
- A partir de 1200px: 280px | 1fr | 380px. A gaveta fica encaixada à direita, presa ao rolar.
- De 900 a 1199px: 260px | 1fr. A gaveta abre por cima, da direita.
- Abaixo de 900px: uma coluna; os passos do topo somem, a gaveta ocupa a tela inteira.
- A grade de cartas é `repeat(auto-fill, minmax(136px, 1fr))` (132px no celular), com 24px entre linhas e 18px entre colunas, cada carta na proporção 63:88 com a legenda embaixo.
- A barra de impressão fica presa ao pé da janela, com a faixa de fundo de beira a beira.

O ritmo de espaçamento usa 8, 12, 16, 24 e 48px.

## Elevation & Depth

Plano, com sombras só no que de fato levanta: a carta sob o ponteiro, a gaveta e a janela por cima da página, a lista da busca. O tema escuro usa sombras pretas mais densas, para a carta se destacar do feltro.

### Shadow Vocabulary
- **Carta** (`--shadow-card`: `0 10px 24px -12px` tinta a 55%; preto a 75% no escuro): a carta que sobe 3px no hover.
- **Levantada** (`--shadow-lift`): as cartas do leque de exemplo.
- **Painel** (`--shadow-panel`: `0 24px 60px -20px`): a gaveta que abre por cima e a janela da impressão, sobre o fundo `--backdrop` (mesa a 50%, preto a 60% no escuro).
- **Etiqueta colada** (`0 2px 6px rgb(0 0 0 / 0.25)`): a etiqueta de origem e o número de cópias sobre a carta.

### Named Rules
**The Só o Que Levanta Rule.** Painéis da casca se separam por fundo (superfície contra papel ou mesa) e por filete de 1px, nunca por sombra. A gaveta encaixada é uma superfície com filete, sem sombra.

## Shapes

Cantos generosos e suaves na casca: 10px nos botões pequenos e nos passos, 12px em botões, campos e filtros, 14px no botão de chamada e na busca, 16px nos blocos de fichas e de nomes não encontrados, 22px na gaveta encaixada e na janela da impressão. Etiquetas e número de cópias em pílula. A carta usa o canto proporcional `4.6% / 3.3%`, que reproduz o arredondado real em qualquer escala.

O símbolo (`src/components/Mark.tsx`, `public/favicon.svg`, `scripts/marca.mjs`) é feito de retângulos com o mesmo canto da carta: a de trás só no contorno, a da frente cheia em ipê, com a caixa de texto recortada.

## Components

### Buttons
- **Shape:** 12px, altura mínima de 48px, descida de 1px ao pressionar.
- **Primary:** ipê com texto em tinta, peso 800. O "Baixar PDF" da barra e da janela da impressão.
- **Chamada (cta):** 52px, 14px de canto. Tinta com texto papel e ícone ipê no tema claro; ipê com texto mesa no escuro. Só o "Montar as cartas" da tela inicial.
- **Soft:** relevo (feltro no escuro), texto principal; para as saídas secundárias ("Imagens para gráfica", "Incluir" nas fichas).
- **Danger:** texto de perigo, sem fundo; só para tirar do pedido.
- **Ícone:** 44×44px, transparente, relevo no hover (o botão do tema, fechar).
- **Link:** texto sublinhado, sem fundo ("Editar a lista inteira", "Agora não").
- **Desabilitado:** opacidade 0.5 e cursor proibido.

### Steps
Os três passos no topo, ligados por um fio de 28px. Cada um tem um círculo de 24px com o número: contorno no passo por fazer, relevo com o número em tinta (ipê no escuro) no feito, ipê cheio no atual (`aria-current="step"`). "Lista" abre a lista inteira para editar; "Impressão" abre a janela de acabamento. Somem abaixo de 900px.

### Inputs / Fields
- **Style:** superfície, borda de 1.5px na cor de borda do campo, 12px de canto. O campo da lista aceita o deck colado ou o link dele.
- **Focus:** contorno de 3px na cor de foco (tinta no claro, ipê no escuro).

### Label Tags
A origem do texto de cada carta, sempre com palavra e forma, nunca só cor.
- **Oficial:** tinta com texto papel (o contrário do fundo), com um ✓. Junta o texto oficial reescrito e a imagem impressa em português. Na grade não aparece: a carta oficial é o normal.
- **Não oficial:** superfície com contorno tracejado de 1.5px e um ponto vazado. A tradução feita no padrão do Arena.
- **Em inglês:** coral com texto mesa e um ponto cheio. Sem tradução, moldura não reescrita ou o apagador que não rodou; a gaveta diz qual.

### Filters
"Mostrar": Todas, Oficiais, Não oficiais, Em inglês, cada um com o ponto da etiqueta e a contagem. Botões de 12px com `aria-pressed`; o marcado ganha o fundo em relevo (feltro no escuro) e o texto em peso 700. Abaixo de 900px viram fichas numa linha que rola de lado, em superfície com filete, e a marcada fica com o contrário do fundo (tinta no claro, papel no escuro). Com um filtro ativo, um aviso diz que o PDF continua com todas.

### Card Tile (assinatura)
A carta montada, grande, na proporção 63:88, com o canto real. Sobe 3px no hover; a escolhida ganha um anel de ipê de 3px separado da carta por 3px do fundo (com um fio de tinta por fora no tema claro). No alto, a etiqueta (quando não é Oficial) e o número de cópias "×N" em pílula. Embaixo, o nome em PT e a legenda (coleção e número · artista, ou "imagem impressa em PT"). A carta que espera a rede neural mostra o rascunho com a etiqueta do acabamento ("Acabamento 2/3") e um trilho de andamento.

### Example Fan
Três cartas de exemplo (Lightning Bolt, Sol Ring, Llanowar Elves) montadas na hora, em leque, com a legenda "Montadas agora, com o texto oficial em português." Só na tela inicial.

### Card Drawer
A gaveta da carta: encaixada à direita a partir de 1200px (superfície, 22px de canto, filete de 1px, com um texto de espera quando nenhuma carta está aberta), por cima da página abaixo disso (até 480px, entra deslizando 40px da direita em 0.32s). Tem o nome em PT e em inglês, o seletor "Ver a carta em" (Português | Original em inglês), a prévia, a etiqueta com o motivo, "Ver no tamanho real", o contador de cópias, "Tirar do pedido" e a grade "Trocar a arte", com a escolhida em ipê lavado.

### Print Bar
Presa ao pé da janela na revisão: "N cartas · M folhas", a linha do acabamento ("A4 · dentro do sleeve · 300 dpi") com "Alterar acabamento", "Imagens para gráfica" e o "Baixar PDF". No celular ficam só a contagem e o "Baixar PDF".

### Finish Dialog
A janela "Impressão" (passo 3 de 3): papel (A4 | Carta (EUA)), uso (Dentro do sleeve | Carta inteira), reduzir 0,5 mm, qualidade e fonte; no pé, "Baixar PDF · N folhas" e "Imagens para gráfica (ZIP)". No celular, abre de baixo para cima.

### Theme Toggle
Botão de ícone no topo: lua no tema claro, sol no escuro, com o nome do tema de destino no `aria-label`. A escolha fica no navegador (`proxinho:tema`) e vale antes da primeira pintura (`public/tema.js`).

## Do's and Don'ts

### Do:
- **Do** deixar as cartas grandes e no centro; a casca recua.
- **Do** usar o ipê só para a marca, o passo atual e a ação principal, sempre com texto em tinta ou mesa.
- **Do** conferir toda cor nova nos dois temas, com contraste AA.
- **Do** acompanhar toda etiqueta de origem com a palavra (Oficial, Não oficial, Em inglês) e uma forma (✓, ponto vazado, ponto cheio).
- **Do** manter alvos de toque de 44px ou mais.
- **Do** escrever na voz formal da Edição Brasileira: "Confira a grafia", "Montar as cartas", "Baixar PDF".
- **Do** respeitar `prefers-reduced-motion` (animações a 0.01ms) e `forced-colors`.

### Don't:
- **Don't** usar o coral como ação ou marca.
- **Don't** pôr texto branco sobre o ipê.
- **Don't** introduzir uma terceira família tipográfica na casca.
- **Don't** dar sombra a painéis parados; só a carta no hover, a gaveta por cima, a janela e a lista flutuam.
- **Don't** voltar ao mote "na frente da carta": a marca é a edição brasileira.
- **Don't** usar "Magic", "MTG" ou logos da Wizards como marca; a marca é o símbolo das duas cartas e o nome Proxinho.
