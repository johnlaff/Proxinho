---
paths:
  - "src/engine/token.ts"
---

# Motor: fichas e emblemas

- Nas fichas de duas faces a face de trás tem id `<id>#1` no banco: use `printImage`, nunca `scryfallImage(print.id)`.
- Emblemas e fichas sem P/R não têm a caixa de P/R: proteger o canto deixava o fim do texto em inglês aparecendo (`tokenPtBox`).
- Placa do nome de 2003 ao lado de arte escura (fichas pretas, sombra da ponta, céu estrelado): a cor do fundo não separa a placa da arte. Conta o fim do filete dourado (`plaqueRimEnd`) e a simetria da placa; a placa repintada nunca pode cobrir o filete, e cada linha vai até ele (`plaqueRowSpan`), senão o pé da última letra fica.
- Caixa translúcida metade sobre a arte (fichas de EVE, JOU, ISD): com um limiar só, a textura virava "texto" e saía um borrão liso. `textMask` mede o limiar por ladrilho (`tileNoise`) nas caixas de letra escura; letra clara fica de fora, porque a sombra dela sobe o ruído do lado oposto e as letras somem da máscara.
- Emblemas antigos têm só "Emblem" no título (Vraska GRN, Wrenn and Six MH1); os novos, o nome do planeswalker. O Scryfall chama todos de "Vraska Emblem": o título vem da largura medida na imagem (`titleIsEmblemWord`). Texto de emblema pode ser centrado (Domri, Basri; com uma linha só, Wrenn and Seven): `textCentered` mede as linhas em inglês antes de apagar.
- O fio entre as regras e o flavor das fichas escurece a largura toda como o pé da caixa (Boo, AFR): `findTokenBoxBottom` exige que o escuro continue (contra o papel 8 px acima, porque um filete claro logo abaixo do fio enganava, SLD 1681), e `dividerRows` põe o fio inteiro na máscara, senão a ponta clara sobra.
- Ficha com texto alinhado à esquerda não sai centralizada só por caber em uma linha (Druida Elfo, CMM): `textCentered` devolve `false` para a linha que começa na margem e acaba longe do fim. E ficha na moldura de carta, com o nome à esquerda (Marit Lage, SLD 1681), recebe o nome como as cartas (`titleIsLeftAligned`).
- Nome comprido que chega às pontas claras da barra das fichas: o brilho do alto da ponta (Icingdeath, AFR) e o contorno dela (Sephiroth, FIN) ficavam a menos de 40 px das letras, o bloco do nome ia até o fim da barra, as pontas perdiam a proteção e saíam como retângulos lisos. `centralSpan` só conta as manchas da máscara que passam pela faixa do meio da altura (40 a 60%); o braço do "T" vai junto com a haste.
- Um pingo da textura longe das letras (as bolhas da caixa da ficha Pássaro, P03) fazia a linha centralizada "começar" na margem, e o português saía à esquerda, no alto: em `textCentered` cada linha fica com o trecho de mais letra e os vizinhos a até 40 px.
