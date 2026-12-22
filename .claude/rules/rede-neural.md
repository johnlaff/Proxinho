---
paths:
  - "src/engine/{lama,lamaFiles,lamaWorker}.ts"
  - "vite.config.ts"
  - "scripts/modelo.mjs"
---

# Rede neural (LaMa) e o runtime do ONNX

- As threads do WebAssembly do ONNX reabrem o arquivo que tem o runtime com o nome "em-pthread" (hoje o pedaço do runtime, à parte da worker; ver a linha do formato iife abaixo): o handler de mensagens da worker só pode existir fora delas.
- O .wasm do ONNX (28 MiB) não cabe nos assets do Cloudflare: o Vite não pode copiá-lo (plugin em `vite.config.ts`); ele vai compactado por `scripts/modelo.mjs`.
- No Firefox do celular a rede neural travava sem erro (uma thread do WebAssembly que não sobe deixa o carregamento do ONNX Runtime esperando para sempre) e a prévia da Konia sem borda (DSK 358) ficava em "Montando a prévia…". `lama.ts` vigia cada etapa (`LIMITS`: 60 s sem byte novo no download, 120 s preparando, e o quadro pelo ritmo medido, `runLimit`), troca a worker pela do degrau seguinte (`MODES`, `nextMode`) e, sem degrau que funcione, desiste na página: planeswalker volta ao push-pull, sem borda sai na original (`lamaBox` com `simple: false`) e a etiqueta diz "Em inglês". Nunca espere a worker sem limite de tempo, e mostre a etapa (`lamaStatus`, `NeuralStage`).
- A placa de vídeo nunca rodou o LaMa: o runtime JSEP (o padrão de `import "onnxruntime-web"`) falha na soma da convolução de Fourier (`[WebGPU] Kernel "[Add] /generator/model/model.5/conv1/ffc/convg2g/Add" failed`), e toda carta caía para a CPU; no Chrome do celular, o recuo direto para uma thread também falhava e a Konia sem borda saía na hora em inglês. A worker importa `onnxruntime-web/webgpu` (mesmo resultado da CPU, conferido no quadro real) ou `onnxruntime-web/wasm`, e a falha passa para o degrau seguinte ao que a worker de fato usou (`nextMode`). Adaptador de software (SwiftShader, `isFallbackAdapter`) conta como sem placa de vídeo: leva minutos por quadro. Ao mexer no runtime, confira um quadro na placa de vídeo contra a CPU.
- Com a worker do Vite no formato iife (o padrão), os dois runtimes do ONNX ficavam embutidos nela e só iniciavam quando importados: as threads do WebAssembly, que reabrem o arquivo do runtime, nunca subiam, e a preparação do modelo travava só no build (no `dev` funcionava). `worker: { format: "es" }` em `vite.config.ts`; confira no build que `ort.webgpu.bundle.min-*.js` e `ort.wasm.bundle.min-*.js` saem à parte e rode a prévia de uma sem borda no `vite preview`.
- O preparo do LaMa levava 10 a 13 s na CPU: o grafo exportado (16 mil nós) recalcula as medidas e as matrizes da transformada de Fourier a partir da entrada, e com o lote livre o ONNX Runtime não as calcula de antemão. `sessionOptions` fixa o lote em 1 (`freeDimensionOverrides`): 3,2 s, saída idêntica. E o MI-GAN, 11 vezes mais rápido, foi testado nos quadros reais e reprovado (riscos na barra do nome do Ulamog 2X2 577, bloco branco no Roaming Throne LCI 344): não troque o modelo sem passar a regressão das artes sem borda.
