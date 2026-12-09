# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Delegated: o João pediu "stack recomendada" e autorizou adaptar a arquitetura. Escolha: React 19 + Vite 8 + TypeScript 7 no navegador; um Cloudflare Worker (API + arquivos estáticos) com banco D1; pipeline de dados em Python (só biblioteca padrão) no GitHub Actions. Deploy no plano Workers Paid que o João já paga, no domínio proxinho.johnlaff.com.

## Users

Jogadores brasileiros de Magic: The Gathering, principalmente de Commander, que:
- têm cartas físicas em inglês e querem jogar com o deck "100% em português" pondo um proxy traduzido sobre a carta original, dentro do sleeve;
- estão começando (muitos aprenderam no Arena em português) e não leem inglês, ou jogam com família e amigos que não leem;
- querem uma arte específica que nunca saiu impressa em português.
Situação de uso: montando ou atualizando um deck no computador ou no celular, com a lista já pronta em outro site (Archidekt, Moxfield, Liga Magic), e depois imprimindo em casa ou numa copiadora.

## Product Purpose

Pegar qualquer carta, em qualquer arte, e entregar um PDF pronto para imprimir no tamanho exato de uma carta de Magic (63 × 88 mm), com nome, tipo e texto oficiais em português. Sucesso: a pessoa cola a lista, confere a edição brasileira das cartas e baixa o PDF em poucos minutos, e a carta impressa fica indistinguível da original quando vista dentro do sleeve.

## Positioning

É a única ferramenta que reescreve o texto em português sobre qualquer impressão em inglês, em vez de depender de existir uma imagem em português. O texto vem do próprio MTG Arena (que continua em PT-BR) e das impressões oficiais em português, e as cartas que nunca saíram em PT ganham uma tradução não oficial feita com as frases das oficiais, marcada como tal; a arte, a moldura, o artista e o copyright são os da carta original.

## Operating Context

- Listas chegam coladas (formatos MTGO, Arena, Moxfield, Archidekt, Liga Magic) ou por link (Archidekt, Scryfall, TappedOut, EDHREC e CubeCobra; Moxfield, MTGGoldfish, Deckstats e Liga Magic bloqueiam leitura por terceiros).
- Impressão em impressora caseira ou copiadora, papel sulfite 75–90 g ou couché 115 g, corte com tesoura ou guilhotina.
- A carta impressa e recortada vai sobre a carta original, dentro do sleeve (de preferência com sleeve interno).
- Vocabulário da comunidade: "proxy", "sleeve", "deck", "comandante", "arte", "impressão", "coleção".

## Capabilities and Constraints

- Moldura moderna (2015+) é reescrita em português nas cartas normais (e a de 2003 a 2014, com as marcas-d'água das guildas e das facções, e a antiga, de 1997 a 2003 e das reimpressões retrô, sem marca-d'água, também), de duas faces, planeswalkers, fichas (tokens, também na moldura de 2003), emblemas, Sagas, Aventuras, cartas com Preparar, cartas divididas (as Salas de Duskmourn, as da moldura atual, as de 2003 e as da antiga, inclusive as com Fundir, e as com Consequência), Classes, naves e planetas com "Posicionar" e artes sem borda; outras molduras (showcase, a de 1993) mostram a imagem oficial em português quando existe, ou a original em inglês com aviso. Novas molduras entram por etapas.
- Tradução oficial cobre 82% das cartas legais no Commander (Arena + impressões em português). A tradução não oficial (ADR 0025) leva a 99,9%: todas, fora as 48 folhas de adesivos de Unfinity, que não vão no deck. Carta nova sem texto oficial aparece em inglês, marcada, até ganhar a tradução.
- O mesmo motor monta as cartas no navegador da pessoa e, de antemão, no servidor (ADR 0022): as cartas já montadas lá chegam prontas, num depósito privado, sem galeria nem listagem pública. Uso do dono do projeto e de amigos próximos (decisão de 20/11/2026).
- Gratuito, sem venda de impressão, aviso de conteúdo de fã da Wizards no site e no PDF.
- O texto usa as fontes das cartas reais (Beleren e MPlantin, a Matrix Bold no nome e no tipo da moldura de 2003 e a Goudy Medieval no nome da antiga), servidas pelo próprio site e fora do repositório público; sem elas, fontes livres (OFL) parecidas.

## Brand Commitments

- Nome: Proxinho (escolhido pelo João), escrito com P maiúsculo. Projeto brasileiro: linguagem do Brasil, sem referências a Portugal.
- Marca (aprovada em 09/12/2026, ADR 0053): "A edição brasileira de qualquer carta." O símbolo são duas cartas sobrepostas, a de trás em contorno e a da frente em amarelo-ipê; temas claro (papel) e escuro (mesa). Nunca o mote "na frente da carta", que o João recusou.
- Não usar "Magic", "MTG" nem logos da Wizards como marca do produto.
- Copy em português do Brasil, formal e direta, na voz da Edição Brasileira ("Montar as cartas", "Confira a grafia"), com o jargão da comunidade. A origem do texto sempre numa das três etiquetas: Oficial, Não oficial, Em inglês.

## Evidence on Hand

- Medição de 02/12/2026: 81,8% das 32.642 cartas de Commander têm texto PT oficial; 98,4% das 1.000 mais jogadas. (A de 25/11, 84,0% de 31.597, não tinha 1.045 cartas legais cuja impressão no arquivo do Oracle do Scryfall é só do MTGO, como as duals, o Strip Mine e o Palinchron: elas têm impressões de papel e entraram, quase todas sem texto oficial. A de 21/11, 83,8%, ainda não tinha o texto das 86 impressões de Dragon's Maze que o Scryfall tem só na imagem, ADR 0026. A de 17/11, 92,4%, contava as impressões em PT que o Scryfall tem sem imagem e sem texto, só com o nome.)
- Só 4% das imagens em português do Scryfall têm alta resolução (1.620 de 38.832).
- Não há depoimentos, usuários ou números de uso ainda. Não inventar.

## Product Principles

1. A carta impressa precisa parecer a original: fidelidade de tamanho, moldura e tipografia vem antes de qualquer recurso.
2. Do colar ao PDF sem fricção: nenhum cadastro, nenhuma configuração obrigatória.
3. Honestidade sobre a tradução: sempre mostrar de onde veio o texto, quando a tradução é não oficial e quando não há tradução nenhuma. A oficial sempre ganha da não oficial.
4. Seguro por construção: gratuito, nada extraído do cliente do Arena além das dicas das palavras-chave do arquivo do dono do projeto (ADR 0021), e as cartas prontas só pelo próprio site, sem galeria, listagem nem indexação (ADR 0022).

## Accessibility & Inclusion

WCAG 2.2 AA. Público inclui iniciantes e pessoas com pouca familiaridade com tecnologia: linguagem simples, alvos de toque grandes no celular, nada que dependa só de cor.
