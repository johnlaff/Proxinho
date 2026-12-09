# ADR 0051: Imagens para gráfica (ZIP com sangria e o pedido do MPC Autofill)

- Status: aceito
- Data: 02/12/2026
- Complementa: ADR 0014 (PDF adiantado e cartas guardadas) e ADR 0022 (cartas montadas no servidor)

## Contexto

O PDF serve à impressora de casa e à copiadora: folhas A4 ou Carta, 3 × 3, com marcas de corte. Quem quer as proxies com cara de carta manda imprimir numa gráfica de cartas, e a da comunidade é a MakePlayingCards (MPC). Ela não aceita o PDF em folhas: pede uma imagem por carta, com sangria. O roadmap tinha "Exportar PNGs avulsos", e a etapa 5 do plano "Proxinho perfeito e completo" pedia "exportar imagens (ZIP e o formato com sangria das gráficas)".

O que a gráfica e a ferramenta da comunidade pedem (ver "Imagens para gráfica" em `docs/pesquisa.md`):

- **MakePlayingCards.** O produto de 63 × 88 mm é o "Custom Game Cards (63 × 88 mm)". A imagem tem 1/8 de polegada (3,175 mm) de sangria em cada lado, que some no corte, e pelo menos 816 × 1111 px. O projeto tem no máximo 612 cartas.
- **MPC Autofill.** Ninguém monta 100 cartas à mão no site da MPC: o MPC Autofill (github.com/chilli-axe/mpc-autofill) lê um pedido em XML e monta o projeto sozinho, com as imagens e os versos. Desde a versão 4.7 o `<id>` de cada carta pode ser o caminho de um arquivo, relativo à pasta do pedido: o programa entra na pasta (`os.chdir`) e, se o arquivo existe, usa ele (`SourceType.LOCAL_FILE`). Cada cópia é uma vaga (slot), numerada de 0; o verso de cada vaga vem de `<backs>`, e as vagas sem verso levam o verso comum (`<cardback>`).
- **A imagem da carta.** A face montada tem 745 × 1040 px (63 mm a 300 dpi) na qualidade padrão e 1,6 vez isso na alta. Os cantos arredondados da imagem do Scryfall (raio de ~31 px em 745) saem pretos da montagem. As digitalizações das artes sem borda têm uma beira escura de ~5 px, a sombra da carta fotografada.
- **A sangria do PDF.** Nas artes sem borda, o PDF estica a carta inteira até a beira da célula (`bleedLayers`, ADR 0014): com 1 ou 2 mm de sangria o esticão é de 4 a 6% e passa. Com 3 mm, a sangria vira uma cópia da carta deslocada uns 33 px, e a emenda cai bem no corte: um corte um pouco fora do lugar mostra a beira da arte repetida (conferido na Torre de Comando sem borda, REX 26).

## Decisão

**Botão.** Abaixo do "Baixar PDF", com um filete entre os dois, um botão de contorno "Baixar imagens para gráfica (ZIP)" e a dica de para que serve. Ele usa a qualidade escolhida no acabamento (padrão ou alta); papel, sangria e encolher são do PDF e não valem aqui. O andamento é o mesmo do PDF, com as fases "Pondo a sangria: imagem n de N" e "Juntando as imagens no ZIP".

**As faces.** As mesmas do PDF: o laço que montava as faces saiu de `exportPdf.ts` para `exportFaces.ts` (`mountFaces`), e os dois arquivos o usam. Vale tudo o que o PDF já tinha: as faces adiantadas enquanto a pessoa revisa, as guardadas no navegador e as do servidor (ADRs 0014 e 0022).

**A sangria** (`src/lib/mpc.ts`, só funções sobre os pixels, com teste):

- 36 px em cada lado na escala de 745 (817 × 1112 na qualidade padrão, 1308 × 1780 na alta), acima do mínimo da MPC.
- Os cantos pretos de fora do arco ganham a cor de 7 px para dentro do arco, pelo raio (`fillCorners`): sem isso, o anel escuro do arco aparecia na sangria e no corte arredondado.
- Carta com borda: a cor é medida, a mediana da faixa de 4 a 10 px para dentro da beira, nos quatro lados, sem os cantos (`edgeColor`). Medida, e não a cor fixa do PDF: a borda branca vai do branco ao creme, a preta das digitalizações não é preto puro (22, 19, 14 no Sol Ring de C21), e as prateadas e douradas também passam por aqui. Se a faixa não é de uma cor só (menos de 9 em 10 pixels a até 40 tons da mediana), a arte vai até a beira mesmo com os dados dizendo borda, e a sangria é o espelho.
- Carta sem borda: a beira da carta espelhada (`bleedPixels` com `"mirror"`), que continua a arte sem emenda. O espelho começa 5 px para dentro, e esses 5 px da carta também viram espelho: espelhada como estava, a beira escura da digitalização saía dobrada, um filete escuro de 10 px bem no corte.

**O ZIP** (`exportImages.ts`):

- `imagens/NNN Nome.jpg`, na ordem das folhas, com `a` e `b` na frente e no verso das de duas faces; o nome em português, sem acentos e sem os caracteres que o Windows recusa (`safeFileName`), com até 80 letras. JPEG com qualidade 0,92, como as faces do PDF.
- `verso.png`: um verso neutro do tamanho das imagens, a marca de registro do Proxinho em ciano sobre a tinta preta, com um filete. Nunca o verso oficial.
- `pedido-mpc.xml`: o pedido do MPC Autofill no formato que o site deles gera (`downloadXML.ts`) e o programa lê (`order.py`), conferido no código deles: `<details>` com a quantidade, o papel "(S30) Standard Smooth" e sem foil; cada imagem com o caminho no `<id>`, `<sourceType>Local File</sourceType>`, as vagas, o nome do arquivo e o nome em inglês em minúsculas como busca; o verso das de duas faces na mesma vaga da frente; `<backs>` só quando há verso; `verso.png` como `<cardback>`. Acima de 612 cartas, um XML para cada 612 (`pedido-mpc-1.xml`, `pedido-mpc-2.xml`).
- `LEIA-ME.txt`, com quebras de linha do Windows: o aviso de conteúdo de fã, o tamanho das imagens, os passos no MPC Autofill, como trocar o verso, como mandar a outra gráfica e a lista das cartas com as quantidades e os arquivos.
- O ZIP é montado sem biblioteca (`src/lib/zip.ts`): sem compressão (o JPEG não encolhe no deflate, e guardar como está não prende a página), com os nomes em UTF-8 (o bit 11) e sem ZIP64 (o arquivo fica abaixo de 4 GiB e de 65.535 arquivos).

**Fora do resumo do código que desenha.** Os arquivos novos não estão na lista de `scripts/codigo.ts`: o resumo continua o mesmo, e as cartas guardadas e as do servidor continuam valendo. Sem mudança no desenho, sem regressão.

## Consequências

- Quem imprime na MakePlayingCards descompacta o ZIP, põe o MPC Autofill na pasta e roda: o projeto sai montado, com os versos das de duas faces. As outras gráficas recebem as imagens com sangria e a lista.
- Um deck de 100 cartas dá de 25 a 40 MB na qualidade padrão (uns 250 KB por face de borda preta) e umas 2,5 vezes isso na alta.
- O pedido depende do formato do MPC Autofill: se ele mudar, o `pedido-mpc.xml` muda junto. A busca (`<query>`) é o nome em inglês, que o programa só usa se não achar a imagem.
- O PDF continuava com a sangria esticada nas sem borda (até 2 mm, conferida na impressão caseira). Trocar pelo espelho ficou para um passo à parte: feito no mesmo dia, ver o adendo abaixo.
- Não conferido aqui: o envio de verdade à MakePlayingCards pelo MPC Autofill, que pede o programa no computador da pessoa e uma conta no site. O XML foi conferido contra o código do leitor deles, não rodando o programa.

## Adendo (02/12/2026): a sangria do PDF pelo espelho

O PDF com sangria ("Carta inteira") esticava a carta sem borda inteira até a beira da célula: com 2 mm, a sangria era uma cópia da arte deslocada ~2 mm (uns 22 px), com a emenda bem no corte, e o canto preto de fora do arco ficava dentro da carta. A carta de borda branca tinha a sangria creme fixa e os cantos pretos da montagem em cima dela; e a de borda branca nos dados com a arte até a beira (Llanowar Elves, FDN 439) ganhava a sangria creme em volta da arte.

Agora o PDF usa a mesma sangria das imagens para gráfica. `withBleed` saiu de `exportImages.ts` para `exportFaces.ts` e recebe a sangria em px (`bleedOf`): no PDF, a da folha (2 mm na A4, 1 mm na Carta) em px da carta, arredondada para cima para cobrir a célula (`faceBleed`, em `src/lib/pdf.ts`: 24 px em 745 na A4). Só as faces sem borda e as de borda branca são refeitas; a de borda preta fica como está, com o retângulo preto da célula atrás, para não refazer (e recomprimir) a imagem de quase todas as cartas. A imagem com sangria vai à célula com a carta exatamente entre as marcas de corte, e a sangria em volta passa da célula por uns centésimos de milímetro (`facePlacement`). No modo "Na frente da carta", sem sangria, nada muda.

Conferido no PDF de verdade, renderizado a 600 dpi: a Torre de Comando sem borda (SLD 917) com a arte espelhada na sangria, sem emenda nem canto preto, e o Llanowar Elves de FDN 439 com o espelho em vez do creme. O resumo do código que desenha não muda (os três `export*` e `src/lib` ficam fora da lista).

## Atualização (09/12/2026): o verso com o símbolo novo

Com a nova marca (ADR 0053), o verso neutro (`plainBack` em `exportImages.ts`) é o símbolo das duas cartas sobre a mesa (#0A110E), a da frente em amarelo-ipê, com um filete. E o uso sem sangria se chama "Dentro do sleeve". As imagens das cartas não mudaram.
