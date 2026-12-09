# ADR 0025: tradução não oficial das cartas sem texto em PT

- Status: aceito
- Data: 21/11/2026
- Muda: ADR 0002 (o item 3, "nenhum: a carta sai em inglês") e a regra "Texto de carta nunca é traduzido por máquina" do `AGENTS.md`

## Contexto

Depois de corrigir a falsa imagem em PT do Scryfall (ADR 0024), 7.384 das 33.889 cartas ficavam sem nenhum texto oficial em português: nem no Arena, nem numa impressão em PT. Entre elas estão cartas muito jogadas, de produtos que nunca saíram em PT (boa parte dos de Commander, a Secret Lair, os crossovers de Fallout, Doctor Who, Assassin's Creed e Transformers) e as que saíram em PT só com o nome (o Scryfall tem a carta em inglês com o selo "Localized Image Not Available"). Nas 10 mil mais jogadas no EDHREC, 987 saíam em inglês.

O João pediu para traduzir essas cartas (21/11, "Transcrever e traduzir"), marcadas como tradução não oficial.

Pesquisa (no documento de evolução do projeto): o padrão de mercado é a tradução de máquina sem controle (o MtG Proxy Printer usa IA, Google ou Microsoft e põe um selo "MT"). O estado da arte é a tradução guiada por glossário e por exemplos aprovados, a memória de tradução: na tarefa de terminologia do WMT 2025, dar a terminologia certa melhorou a qualidade e o acerto dos termos; traduzir e depois revisar impondo os termos (DuTerm) e buscar exemplos aprovados na hora de traduzir são o que a localização de jogos usa hoje. E as 26.416 faces oficiais dão 29.629 linhas distintas pareadas com o Oracle: muitas linhas das cartas sem tradução já saíram iguais em alguma carta oficial.

## Decisão

**Uma linha de cada vez, da mais oficial para a menos.** `add_unofficial` (no fim de `build()`) monta o texto das cartas sem texto oficial, linha a linha do Oracle, sem o lembrete e com o nome da carta como "~" (`line_key`; depois de "a" ou "an" o nome é o de um tipo e fica: "becomes a Coward", no Coward // Killer, sai "se torna um Covarde"):

1. a linha que já saiu igual numa carta oficial leva o texto dela (`official_lines`, o do Arena na frente, que segue o padrão de hoje; só faces com o mesmo número de linhas nos dois idiomas). O texto das impressas antes do Magic 2010 fica de fora (`_old_text`), e a linha com um termo que saiu depois também ("custo de mana convertido", "a sua reserva de mana": `_OUTDATED_PT`): com eles, a tradução não oficial saía com "Quando ~ entrar em jogo" e "Toda vez que você jogar uma mágica" (adendo de 26/11/2026, com o ADR 0044);
2. a que só muda nos números e símbolos leva o molde da oficial (`mold`, `fill_mold`). O molde leva o plural: "1 ponto de vida" não serve a "3 pontos de vida";
3. o resto vem de `data/traducao/linhas.json`, traduzido nesta sessão no padrão do Arena, com o glossário das cartas oficiais ("card", "conjurar", "ficha", "marcador", "triturar", "entrar" sem "o campo de batalha") e conferido contra os pares oficiais parecidos. Um teste do pipeline confere cada linha traduzida: os mesmos símbolos, números, "X" e "~" nos dois idiomas. E o subtipo citado no texto tem de ser o da linha de tipo oficial (`subtype_mismatches`, que o `faltam.py` lista e o pipeline avisa): "Wall" é "Barreira", "Beast" é "Besta", "Tribble" é "Pingo".

Basta uma linha sem tradução, ou um tipo que não se traduz, para a carta seguir em inglês, como antes. A linha de tipo vem das oficiais (`official_types`: a parte antes do travessão inteira, os subtipos um a um, o Arena com peso dobrado, e a ordem oficial da sequência quando o PT não segue a do inglês: "Elder Dragon" é "Dragão Ancião") e de `data/traducao/tipos.json` para os subtipos que nunca saíram em PT ("Time Lord", "Dalek"); quando uma carta impressa em PT traz o subtipo no nome, ele vem dali ("Monger" é "Vendilhão", do Scandalmonger, Vendilhão de Escândalos; "Licid" é "Lícide"; "Soltari" é "Soltariano"; "Volver" é "Evolutor", do Anavolver, Evolutor de Ana; o `faltam.py` lista os subtipos sem nome que ainda deixam em inglês uma carta com todas as linhas traduzidas, inclusive o que só saiu em PT numa ficha, porque o pipeline não lê o tipo das fichas: "Germ" é "Germe" e "Spawn" é "Prole", da Prole Eldrazi); o subtipo de planeswalker é nome próprio e fica.

**O mesmo acabamento das cartas do Arena.** O custo de lealdade dos planeswalkers (`pw_costs`), o lembrete do alto das Sagas e Classes (`top_reminder`), o lembrete oficial de cada palavra-chave (`add_reminders`, ADRs 0018 e 0021) e as palavras de habilidade em itálico (`ability_word_lines`). Sem flavor: o flavor não oficial seria só enfeite inventado.

**O nome fica em inglês**, salvo quando existe o nome impresso em PT (as 2.636 que o Scryfall tem só com o nome). Nunca se inventa nome.

**Marcada em todo lugar, menos na carta.** A carta tem `source: "nao-oficial"` e o resultado `nao-oficial`, com a etiqueta "PT não oficial" (ciano lavado com contorno tracejado, `DESIGN.md`), a legenda "não oficial" sob a carta na folha, "Reescrita com tradução não oficial" no resumo, "Tradução não oficial" na escolha da arte e a explicação na gaveta. A carta impressa não leva marca: a proxy tem de parecer a física, e o PDF já diz em toda página que é conteúdo de fã não oficial. Quando há a imagem oficial em PT (as de Dragon's Maze só têm a imagem, sem o texto no Scryfall), ela é a escolha padrão, antes da tradução não oficial (`defaultChoice`).

**Custo zero.** A tradução roda uma vez, nesta sessão, e fica versionada no repositório; o pipeline diário só a aplica. Linha nova (carta nova sem texto oficial) entra num lote novo, revisado do mesmo jeito.

## Consequências

- Primeira entrega: 2.939 linhas traduzidas, das cartas mais jogadas para as menos. 3.307 cartas ganharam texto em PT, com 5.748 linhas: 2.411 (42%) iguais a uma oficial, 299 (5%) pelo molde de uma oficial e 3.038 (53%) traduzidas. Nas 10 mil mais jogadas, o PT foi de 90,0% para 100% (falta uma, de tipo sem tradução); no total, de 78,2% para 88,0% (nas legais no Commander, de 83,8% para 93,3%). Os próximos lotes seguem pela ordem do EDHREC.
- Depois dos lotes seguintes (21/11): 5.293 linhas traduzidas; 5.391 cartas com texto em PT, com 9.160 linhas: 3.174 (35%) iguais a uma oficial, 358 (4%) pelo molde e 5.628 (61%) traduzidas. No total, 94,1% das cartas em PT; nas legais no Commander, 99,8%: todas, fora as 48 folhas de adesivos de Unfinity, que não vão no deck e cujo tipo ("Stickers") nunca saiu em PT (o `faltam.py` as deixa de fora). Nenhuma linha falta; carta nova sem texto oficial entra num lote novo.
- A tradução não oficial nunca vence a oficial: quando o Arena ou uma impressão em PT trouxer a carta, ela passa sozinha para o texto oficial (o pipeline só traduz as que ficaram sem `source`).
- O montador do servidor (ADR 0022) já monta essas cartas: a fila pede `source` e `name_pt`, e as duas existem.
- Uma tradução errada só aparece quando alguém lê a carta. As linhas ficam num arquivo só (`data/traducao/linhas.json`, inglês → português) para corrigir sem mexer no código; o "reportar tradução" do roadmap passa a servir também para elas.
- As 87 cartas com a imagem em PT de verdade e sem o texto no Scryfall (86 de Dragon's Maze e a Sewers of Estark da promo da HarperPrism) foram transcritas da imagem (ADR 0026, 25/11): as 86 de Dragon's Maze passaram ao texto oficial, e a tradução não oficial ficou com 5.305 cartas e 9.030 linhas: 3.123 (35%) iguais a uma oficial, 340 (4%) pelo molde e 5.567 (62%) traduzidas.
- Em 02/12/2026 entraram no banco 1.061 cartas que faltavam, 1.045 delas legais no Commander: as duals (Bayou, Tundra), o Strip Mine, o Palinchron e mais de mil da Reserved List e das Masters Edition. O pipeline só pegava a carta se a impressão do arquivo do Oracle do Scryfall fosse de papel, e o arquivo traz uma impressão só por carta, a do Vintage Masters, do MTGO, nessas. Agora entra também a carta com outra impressão de papel em inglês (`in_paper`). 102 delas têm texto impresso em PT e 49 o do Arena; as outras 894 ganharam a tradução não oficial, com 711 linhas novas em `linhas.json` (6.162 no total). Nas legais no Commander, o texto oficial foi de 84,0% para 81,8% (as que entraram são quase todas antigas, sem texto oficial) e o PT, com a não oficial, de 99,8% para 99,9%. Pelo resumo do pipeline, a tradução não oficial ficou com 6.200 cartas e 10.432 linhas: 3.454 (33%) iguais a uma oficial, 417 (4%) pelo molde e 6.561 (63%) traduzidas. O Fading saía misturado ("Sumir 3" pela linha do Arena do Parallax Wave, que entrou, e "marcador de desvanecimento" nas traduzidas): as linhas traduzidas passaram aos termos do Arena, "Sumir N" e "marcador de sumiço".

## Alternativas descartadas

- **Seguir em inglês** (ADR 0002): 987 das 10 mil cartas mais jogadas no deck dos amigos do João saíam em inglês.
- **Tradução de máquina sem memória** (Google, DeepL, um modelo sem os exemplos oficiais): erra a terminologia ("terra" em vez de "terreno", "lançar" em vez de "conjurar") e muda de uma carta para outra a frase que o Arena escreve sempre igual.
- **Uma API de modelo de linguagem no pipeline diário**: custo e segredo novo a cada carta nova, sem revisão. A tradução fica no repositório, uma vez.

## Atualização (09/12/2026): a etiqueta "Não oficial"

Com a nova marca (ADR 0053), a etiqueta passou a ser "Não oficial" (superfície com contorno tracejado e um ponto vazado), uma das três da interface (Oficial, Não oficial, Em inglês), com o filtro "Não oficiais". A legenda sob a carta na folha saiu junto com a prévia das folhas; a gaveta continua dizendo "Não oficial: tradução feita no padrão do Arena". A regra não mudou: a carta impressa não leva marca.
