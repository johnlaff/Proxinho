---
paths:
  - "src/engine/text.ts"
  - "src/engine/fonts.ts"
  - "scripts/consertar-fontes.py"
  - "scripts/acentuar-medieval.py"
---

# Motor: quebra do texto e fontes

- Os arquivos originais da MPlantin eram recusados pelo Chrome e pelo Firefox (OTS: tabelas sobrepostas e `cmap` com idioma 1), e o site caía calado para a fonte livre. Passe toda fonte nova por `scripts/consertar-fontes.py` e confira no navegador.
- Travessão solto ("escolha um —") podia cair sozinho no começo da linha seguinte (Druida do Pólen Brilhante, CMM): `toChunks` cola o travessão na palavra de antes. O número no fim da habilidade também ("use vidência / 1.", Templo da Epifania, CLB). E a continuação de uma opção "•" começa embaixo do texto dela, não do marcador, como na carta impressa (Brecha na Quilha, SDS): `layoutAt` recua essas linhas (`indent`) e tira o recuo da largura delas.
- Alguns feitiços curtos têm o texto centrado (Triumphant Reckoning e Counterspell de CMR, Wrath of God de DMR): o motor mede o alinhamento da caixa das cartas antes de apagar (`measureCentered`), como nas fichas, e só centraliza quando o inglês é centrado.
- O flavor em PT marca com asteriscos o trecho que a carta imprime em pé no meio do itálico: o título do livro citado e a palavra enfatizada ("— *Pergaminho dos Primórdios*" na Glory, DMR 264; "Reforço *e* refresco!" nos Bottle Golems). O motor escrevia os asteriscos. `tokenize` com `italicAll` tira os asteriscos aos pares e escreve o trecho em pé; asterisco sozinho e os das regras ficam como estão.
