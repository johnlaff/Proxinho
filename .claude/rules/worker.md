---
paths:
  - "worker/**"
  - "src/lib/suggest.ts"
---

# API no Worker

- O Moxfield bloqueia leitura por terceiros (403): oriente a colar o texto. O MTGGoldfish, o Deckstats e a Liga Magic (e a página do TappedOut) pedem o desafio do Cloudflare a quem não é navegador: nunca o contorne; o link é reconhecido e a mensagem diz como colar (`PASTE_ONLY` em `worker/importers.ts`). O TappedOut se lê pelo widget feito para outros sites, o Scryfall pela exportação em JSON (a coleção e o número só com `printing_specified`), o EDHREC pelo JSON do deck médio e do deck de jogador (a página do deck médio mudou para `/commanders/…/average-deck`) e o CubeCobra pela lista em texto (ADR 0052).
- Uma busca no banco por nome (`LIKE '% | ' || nome` nos apelidos) varre a tabela inteira: 250 de uma vez, num cubo de 515 cartas, davam 500 no `/api/resolve` ("D1 DB is overloaded. Too many resources consumed within a 10 second window", só visível no `wrangler tail`). Os nomes são achados na memória (`findByNames`: `nameIndex` e `exactName` sobre `allNames`) e as cartas lidas pela chave; nunca volte a uma consulta por linha da lista.
