# ADR 0052: Importar de mais sites, e achar os nomes sem varrer o banco

- Status: aceito
- Data: 02/12/2026
- Complementa: ADR 0003 (um Worker com D1, importador com lista fechada de hosts) e ADR 0028 ("Você quis dizer…?", com os nomes na memória do Worker)

## Contexto

O link do deck lia só o Archidekt; o Moxfield recusa quem não é o site dele (403), e o site explica como copiar a lista. A etapa 5 do plano "Proxinho perfeito e completo" pedia importar também do MTGGoldfish, do TappedOut, do Deckstats, do Scryfall e do CubeCobra. Conferido em 02/12/2026, pedindo como o Worker pede, sem navegador (ver "Importação de decks" em `docs/pesquisa.md`):

- **Scryfall.** O deck público tem a exportação em JSON (`api.scryfall.com/decks/{id}/export/json`), com as seções (comandante, as do deck, fora do jogo, maybeboard) e a impressão de cada carta; `printing_specified` diz se a pessoa escolheu a impressão ou se o Scryfall pôs uma qualquer.
- **TappedOut.** A página do deck e a exportação em texto pedem o desafio do Cloudflare (403 com `cf-mitigated: challenge`). O widget que o TappedOut oferece para outros sites mostrarem o deck (`/api/deck/widget/?deck={slug}`) responde, com a lista num HTML agrupado por títulos ("Commander", "Sideboard", um por tipo de carta).
- **EDHREC.** O deck médio de cada comandante, também por tema e por orçamento, fica em `json.edhrec.com/pages/average-decks/{comandante}[/{tema}][/{orçamento}].json`, e o deck de um jogador em `edhrec.com/api/deckpreview/{id}`; os dois trazem o comandante à parte. A página do deck médio mudou de `/average-decks/…` para `/commanders/…/average-deck`.
- **CubeCobra.** A lista do cubo, um nome por linha (`/cube/api/cubelist/{id}`).
- **MTGGoldfish, Deckstats e Liga Magic.** A página do deck e a exportação pedem o desafio do Cloudflare, e não há API pública.

E, ao conferir um cubo de 515 cartas no site no ar, o `/api/resolve` respondeu 500: "D1 DB is overloaded. Too many resources consumed within a 10 second window" (no `wrangler tail`). Cada nome era uma busca no banco que varre a tabela inteira (os apelidos ficam juntos numa coluna, "a | b", e o `LIKE '% | ' || nome` não usa o índice), e o site manda 250 nomes por vez. Um deck de Commander, com umas 90 linhas, passava; um cubo, ou uma lista colada de 250 linhas, não.

## Decisão

**Os sites que lemos.** `worker/importers.ts` lê o Archidekt, o Scryfall, o TappedOut, o EDHREC e o CubeCobra, e continua tentando o Moxfield:

- Scryfall: o comandante, as cartas do deck e as de fora do jogo (no sideboard), sem o maybeboard. A coleção e o número só vão quando a pessoa escolheu a impressão lá; sem isso, a arte fica com a escolha do Proxinho (a oficial em PT primeiro).
- TappedOut: o widget, lido título por título; "Commander" é o comandante, "Sideboard" o sideboard, o maybeboard fica de fora e o resto é o deck. As entidades do HTML viram letras (`htmlText`: "Sun&#x27;s" é "Sun's").
- EDHREC: o link do deck médio (o de hoje e o antigo) e o do deck de jogador. A página do comandante, de um tema ou de um orçamento importa o deck médio dela (`edhrecSource`). O nome diz qual é: "Kona, Rescue Beastie (deck médio)", "Atraxa, Praetors' Voice (deck de jogador)".
- CubeCobra: a lista do cubo, com as cópias repetidas somadas.

**Os que não deixam.** O link do MTGGoldfish, do Deckstats e da Liga Magic é reconhecido e a mensagem diz como copiar a lista lá e colar na aba "Colar lista" (no MTGGoldfish, Download → Text File). O Worker nem pede nada a eles: o desafio do Cloudflare existe para recusar robôs, e contorná-lo não é uma opção.

**Lista fechada.** Cada leitura é um endereço fixo montado aqui com um código conferido do link (o número do Archidekt, o uuid do Scryfall, o slug do TappedOut e do EDHREC, o código do cubo), nunca o link colado. Cada site tem 15 s para responder (`AbortSignal.timeout`); depois, a mensagem pede para tentar de novo.

**A lista na aba "Colar lista".** O deck importado volta com as seções ("Comandante", "Deck", "Sideboard", `deckText` em `src/app/order.ts`) e o comandante primeiro: antes saía uma lista só, e quem mexesse nela perdia o comandante.

**Os nomes, na memória.** `/api/resolve` acha cada nome num índice dos apelidos (`nameIndex` e `exactName`, em `src/lib/suggest.ts`), feito da lista de todos os nomes que o "Você quis dizer…?" já guardava na memória do Worker (`allNames`: uma leitura do banco por hora em cada instância), com o mesmo desempate da busca antiga (a ficha ou a carta, conforme a seção; a mais jogada no EDHREC; a que tem nome em PT). Depois lê as cartas achadas pela chave, de 50 em 50. A busca pela impressão (`findByPrint`) continua no banco: ela começa pelo índice da coleção e do número. Conferido contra a busca antiga, no banco de 27/11/2026 (34.832 cartas, 64.326 apelidos), nos 412 apelidos que levam a mais de uma carta e em 1.500 sorteados dos outros, pedindo a carta e a ficha: a mesma carta em todos.

## Consequências

- Os links do Scryfall, do TappedOut, do EDHREC e do CubeCobra importam o deck; os do MTGGoldfish, do Deckstats e da Liga Magic dizem o que fazer.
- Cubos e listas grandes passam a ser achados: 250 nomes custam 5 leituras pela chave em vez de 250 varreduras da tabela.
- Os nomes ficam até uma hora atrás dos dados do dia, como as sugestões já ficavam. A carta que entra no banco nesse meio-tempo aparece como não encontrada até o Worker ler os nomes de novo.
- A leitura depende de endereços que os sites não documentam (a exportação do Scryfall, o widget do TappedOut, o JSON do EDHREC): se um deles mudar, a importação daquele site cai na mensagem de erro. Os testes cobrem a leitura, com respostas no formato que cada site deu, não os sites.
- A conferir depois de publicar: se os sites respondem ao Worker como responderam daqui (o Cloudflare pode tratar de outro jeito o pedido que sai de outro Worker).

## Atualização (09/12/2026): o campo da lista

Com a nova marca (ADR 0053), as abas "Colar lista" e "Link do deck" viraram um campo só, "Lista ou link do deck", que reconhece o link colado. A lista importada volta nele, e a mensagem dos sites que recusam robôs diz para colar a lista ali.
