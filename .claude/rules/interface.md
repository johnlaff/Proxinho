---
paths:
  - "src/components/**"
  - "src/index.css"
  - "src/app/theme.ts"
  - "public/tema.js"
  - "index.html"
---

# Interface

## Regras

- Cor nova entra com o par do tema escuro, os dois com contraste AA.

## Erros que já aconteceram

- O tema escuro precisa valer antes da primeira pintura, senão a página pisca clara: o CSP (`script-src 'self'`) recusa script embutido no `index.html`, então o tema vai num arquivo do próprio site, `public/tema.js`, síncrono no `<head>`. As variáveis do escuro ficam em `:root[data-theme="escuro"]` e, repetidas, no `prefers-color-scheme: dark` com `:root:not([data-theme="claro"])`: o CSS não junta as duas condições num seletor só, e mudar um bloco sem o outro deixa o tema do sistema diferente do escolhido (ADR 0053).
