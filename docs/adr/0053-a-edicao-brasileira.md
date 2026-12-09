# ADR 0053: Nova marca e interface: a edição brasileira

- Status: aceito
- Data: 09/12/2026
- Substitui: o sistema visual "Prova de Gráfica" de 17/11/2026 (`DESIGN.md` e o contrato em `.impeccable/surfaces/`), com a prévia das folhas 3×3 na tela (`ProofSheets.tsx`, `RegMark.tsx`)
- Muda: o nome do uso sem sangria do ADR 0005 ("dentro do sleeve"), a etiqueta da tradução não oficial do ADR 0025, o filtro pela legenda do ADR 0028, o verso neutro das imagens para gráfica do ADR 0051 e a aba "Colar lista" do ADR 0052 (agora o campo "Lista ou link do deck")

## Contexto

Em 09/12/2026 o João pediu um rebranding completo do Proxinho (marca, cores, tipografia, layout e experiência), com várias propostas antes de mexer no site. O visual de 17/11 era uma prova de gráfica: faixa ciano de processo, folhas 3×3 brancas na tela com marcas de corte e de registro, Archivo em várias larguras, magenta para avisos. Funcionava, mas a tela mostrava a folha de impressão em miniatura, as cartas ficavam pequenas, o caminho da lista ao PDF não tinha passos à vista e a origem do texto vinha em seis resultados com cinco etiquetas diferentes ("PT", "PT não oficial", "PT img", "EN" e "EN" com contorno).

Foram três propostas num canvas (marca, tela do computador e tela do celular de cada uma), todas com a mesma base de experiência: os passos Lista › Revisar › Imprimir, um campo só para a lista, o link ou o nome, a grade grande de cartas com a origem do texto, a barra fixa com "Baixar PDF", a gaveta com Português | Original e os temas claro e escuro. O João escolheu o visual da primeira (a mesa, o papel e o amarelo-ipê) com o texto da segunda ("Edição Brasileira"), sem o mote da primeira, que achou forçado; pediu o nome escrito "Proxinho", com P maiúsculo, e a versão do tema claro. Aprovou a proposta única no mesmo dia.

## Decisão

**A marca.** O mote é "A edição brasileira de qualquer carta." O símbolo são duas cartas sobrepostas, a de trás só no contorno (a edição em inglês) e a da frente cheia em amarelo-ipê, com a caixa de texto vazada (a edição brasileira): `src/components/Mark.tsx` na interface, `public/favicon.svg` (com a versão escura dentro do próprio SVG, por `prefers-color-scheme`) e `scripts/marca.mjs` para os ícones do app e a prévia do link. O nome vem escrito "Proxinho", na Funnel Display.

**Cores e temas.** Tema claro (papel #F7F6F0, tinta #141D19) e escuro (mesa #0A110E, feltro #1D2823, texto #F7F6F0), cada cor com par no outro tema e cada par conferido no contraste AA (tabela em `docs/pesquisa.md`). O ipê (#F8CC2F) é a cor da marca e da ação; o coral (#F68771) só avisa. Sem escolha da pessoa, vale o tema do sistema; o botão do topo troca e guarda a escolha no navegador (`proxinho:tema`, `src/app/theme.ts`). O tema é posto antes da primeira pintura por `public/tema.js`, um script síncrono no `<head>`: o CSP do site (`script-src 'self'`) recusa script embutido na página. As variáveis do escuro ficam em `:root[data-theme="escuro"]` e, repetidas, no `prefers-color-scheme: dark` sem tema escolhido. O `theme-color` tem uma meta por tema (com `media`), e `color-scheme` diz ao navegador que a página tem os dois.

**Tipografia.** Funnel Display nos títulos e no nome, Funnel Sans no resto, servidas pelo próprio site pelos pacotes `@fontsource-variable/funnel-display` e `funnel-sans` (os dois em SIL OFL), no lugar do `@fontsource-variable/archivo`.

**Três passos.** O topo mostra Lista › Revisão › Impressão, com o passo atual em ipê (`aria-current="step"`): "Lista" abre a lista inteira para editar e "Impressão" abre a janela de acabamento. Sem cartas no pedido, a tela inicial tem um campo só, "Lista ou link do deck" (colado um link, o botão vira "Importar o deck"; "Buscar uma carta" troca o campo pela busca pelo nome), ao lado de um leque de três cartas montadas na hora pelo próprio motor (Lightning Bolt, Sol Ring, Llanowar Elves). Abaixo de 900px os passos somem e a tela fica numa coluna.

**A revisão em grade.** A prévia das folhas 3×3 sai da tela (o PDF continua em folhas 3×3, como no ADR 0005). Cada carta do pedido aparece uma vez, grande, na proporção 63:88, com o número de cópias, a etiqueta de origem quando não é oficial e a legenda (coleção e número · artista): `CardGrid.tsx`. A página é uma grade com o cabeçalho do deck, as ferramentas (adicionar carta, editar a lista, fichas), as cartas e a gaveta; a partir de 1200px a gaveta fica encaixada à direita, com um texto de espera quando nenhuma carta está aberta, e abaixo disso abre por cima (`useMedia`). A gaveta ganha o seletor "Ver a carta em" (Português | Original em inglês) e diz o motivo da etiqueta. Uma barra presa ao pé da janela tem a contagem, a linha do acabamento ("A4 · dentro do sleeve · 300 dpi"), as imagens para gráfica e o "Baixar PDF".

**Três etiquetas.** Os seis resultados de `outcomeOf` continuam iguais e se juntam em três etiquetas (`LABEL_OF` em `src/app/labels.ts`): **Oficial** (reescrita com o texto oficial e imagem impressa em PT), **Não oficial** (a tradução do ADR 0025) e **Em inglês** (sem tradução, moldura não reescrita e apagador que não rodou). Cada uma tem palavra e forma (✓, ponto vazado com contorno tracejado, ponto cheio em coral). Os filtros (Todas, Oficiais, Não oficiais, Em inglês, com a contagem) mostram só as cartas da etiqueta; o PDF continua com todas. A gaveta diz qual dos resultados é (por exemplo, "a moldura desta arte ainda não é reescrita").

**A impressão.** O acabamento sai da coluna da esquerda para a janela "Impressão" (`FinishDialog.tsx`, com as escolhas em `src/app/finish.ts`): papel, uso ("Dentro do sleeve" ou "Carta inteira"), reduzir 0,5 mm, qualidade e fonte, com o "Baixar PDF" e as imagens para gráfica no pé. O PDF é o mesmo; muda só o nome do uso sem sangria.

**Ícones, prévia e verso.** Os ícones do app são o símbolo sobre o ipê; a prévia do link é a mesa com o símbolo grande, o nome, o mote e os três passos; o verso neutro das imagens para gráfica é o símbolo sobre a mesa. Todos saem de `scripts/marca.mjs` e de `plainBack` em `exportImages.ts`.

**Nada no desenho da carta.** Nenhum arquivo do motor nem da lista de `scripts/codigo.ts` muda: o resumo do código que desenha é o mesmo, as cartas montadas no servidor e as guardadas no navegador continuam valendo, e não há regressão visual a rodar.

## Consequências

- As cartas aparecem grandes na revisão, e a pessoa acha num deck de 100 as que dizem "Em inglês" pelo filtro, sem ler seis legendas.
- Quem quiser ver a folha como sai da impressora vê o PDF: a tela não mostra mais as marcas de corte. A régua de 5 cm e o aviso de imprimir em 100% continuam no PDF.
- Um tema a mais pede cada cor nova em dois valores, com o contraste conferido nos dois.
- O script do tema é um pedido a mais no carregamento (pequeno e guardado pelo navegador), em troca de a página nunca piscar no tema errado.
- `DESIGN.md` e o contrato em `.impeccable/surfaces/src-app-tsx.md` descrevem o sistema novo; `.impeccable/design.json` acompanha o `DESIGN.md`.
