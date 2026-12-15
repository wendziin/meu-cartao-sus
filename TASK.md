# TASK: Meu Cartão SUS — webapp instalável de cartão personalizado
> Created: 2026-12-14 | Updated: 2026-12-15 01:20

## Goal
Criar um webapp instalável (PWA) com design elegante para montar um cartão do SUS
personalizado com dados reais do usuário, validando CNS/CPF e exportando PNG/PDF.
Stack moderna de frontend e backend, testável no terminal, com repositório público
no GitHub e deploy no Render no fim.

## Plan
- [x] Estrutura Vite + React 19 + TypeScript e backend Express 5 + Zod
- [x] Validadores CNS (ANS/SIB-XML), CPF, data e UF compartilhados
- [x] API `/api/health` e `/api/validate` + testes
- [x] UI: formulário, prévia ao vivo, 3 temas, export PNG/PDF
- [x] PWA: manifest, service worker e ícones gerados sem dependência
- [x] Testes, typecheck, build e smoke test no terminal
- [x] TASK.md com evidências
- [x] Push no repositório público do GitHub
- [x] Deploy no Render feito pelo próprio usuário (https://meu-cartao-sus.onrender.com/)
- [x] Tema "Sua imagem": foto do usuário como fundo, paleta extraída da imagem
- [x] Fonte e cor de texto/logo escolhidas pelo usuário
- [x] Geração de fundo por IA (Gemini) via servidor, com `GEMINI_API_KEY`
- [x] Tema "Cartão SUS" no modelo enviado: frente (faixa, logo, título) e verso (painel branco, dados, código de barras ITF)
- [x] Cor personalizável da faixa/logo (`accent`) e dos textos (`ink`)
- [x] Layout refeito pelas 9 referências de `/storage/emulated/0/sus` (posições e cores medidas)
- [x] Personalização total do tema oficial: arrastar na prévia, sliders de posição/tamanho, cores por elemento, textos editáveis, caixa de dados, zoom/cantos
- [x] Exportar PNG da face atual e PNG com frente + verso juntos
- [x] Verificação visual real com Chromium headless (Debian via proot): estático, arraste e download
- [ ] Impressão/PDF com frente e verso na mesma folha (hoje imprime a face visível)
- [ ] Chave do Gemini tem cota 0 para imagens: precisa ativar faturamento

## Log

### 2026-12-15
- Referências: 9 PNGs em `/storage/emulated/0/sus` (todos 2480×690; cartão 967×616, proporção 1,57). Medidas: faixa frente 7,4% da largura; faixa verso 12,3% da altura; painel branco 18,8%/16,2% com 62,4%×51,3%; logo frente em 10,8%/11,4%; título em 35,4%; pílula em 72,9%; avisos em 82,3%; logo verso em 76,5%/82,5%. Cores: faixa `#fdd200`, texto da faixa `#008000`, logo/título `#005baa`, avisos `#111827`.
- `src/lib/layout.ts`: `OfficialLayout` com 35 campos (posições, escalas, tamanhos em cqw, cores, textos, zoom, raio), defaults medidos, `normalizeLayout` para o armazenamento e `DRAG_FIELDS`.
- `src/components/LayoutPanel.tsx`: painel em 6 seções (`details`) com cores, sliders por elemento e textos editáveis; aparece só no tema Cartão SUS.
- `src/components/CardPreview.tsx`: elementos do tema oficial posicionados por estilo inline (left/top em %), `SusLogo` com cor própria, `SusBarcode` usando `currentColor`, drag por `PointerEvent` (window listeners) quando `onMove` é passado; frente sem dados, verso com painel, selo, avisos e logo separados.
- `src/styles.css`: bloco `.card--oficial` refeito (fundo listrado derivado da faixa, `.sus-drag`, `.export-stage` oculto para exportar as duas faces); `.sus-front__body` absoluto para posições relativas ao cartão inteiro.
- `src/App.tsx`: estado `layout`, `moveLayout`/`updateLayout`, `Baixar as duas` (compõe frente+verso em canvas), duas instâncias ocultas (`frontRef`/`backRef`) usadas no download.
- `node node_modules/typescript/bin/tsc --noEmit` → sem saída, exit 0.
- `node node_modules/vitest/vitest.mjs run` → 4 arquivos, "Tests 49 passed (49)", exit 0 (7 de `card.test.tsx`, incluindo layout, cores, drag e barcode opcional).
- `node node_modules/vite/bin/vite.js build` → `dist/assets/index-CtGrgUY3.js 269.71 kB │ gzip 83.97 kB`, `dist/assets/index-C_fuoKBP.css 26.26 kB`, exit 0.
- Verificação visual: Debian via `proot-distro` + `chromium` headless (Termux não tem navegador). Render do `CardPreview` com 3 blocos (padrão, layout personalizado, com foto) → `.preview/render3.png` (1400×2200), conferido: logo e título alinhados, painel, selo, avisos, logo do verso, listras e layout personalizado aplicado.
- App real aberto em Chromium (`PORT=3106`, CDP `:9222`), script `.preview/cdp-test.mjs`: face inicial `frente`; arraste sintético do logo → `style.left` de `10.8%` para `20.8%` e `top` de `11.4%` para `16.4%`, slider mostrando `20.8%`; clique em Verso → `aria-label` "Prévia do cartão do SUS — verso" e `1` painel no verso.
- Download testado com gesto de usuário (CDP `userGesture: true` + `Browser.setDownloadBehavior`): `Browser.downloadWillBegin` → `Browser.downloadProgress` com `state: completed`, `/root/dl/cartao-sus-personalizado-frente-verso.png`, 787.988 bytes; cópia em `.preview/export.png` com `3917×1224` (frente + verso), conferida visualmente (logo na posição arrastada, frente e verso completos).

### 2026-12-14
- `npm install --no-audit --no-fund` → "added 203 packages in 56s", exit 0 (esbuild postinstall bloqueado, irrelevante: binário `@esbuild/android-arm64` presente).
- `node node_modules/typescript/bin/tsc --noEmit` → sem saída, exit 0.
- `node node_modules/vitest/vitest.mjs run` → `tests/validators.test.ts (28 tests)` + `tests/api.test.ts (6 tests)`, "Tests 34 passed (34)", exit 0.
- `node node_modules/vite/bin/vite.js build` → "45 modules transformed", `dist/assets/index-*.js 240.93 kB │ gzip 75.58 kB`, "built in 4.20s", exit 0.
- `node scripts/generate-icons.mjs` → `icon-192.png` 20.986 B, `icon-512.png` 58.112 B, `icon-maskable-512.png` 57.468 B, exit 0; ícone conferido visualmente (cruz branca em gradiente azul→verde).
- Smoke test com `PORT=3101 node node_modules/tsx/dist/cli.mjs server/index.ts`:
  - `GET /api/health` → `{"ok":true,"service":"meu-cartao-sus","version":"1.0.0","uptime":3}`, HTTP 200.
  - `POST /api/validate` (dados válidos) → `{"ok":true,...,"cns":{"type":"provisorio","formatted":"898 0000 0004 3208"}}`, HTTP 200.
  - `POST /api/validate` (dados inválidos) → 8 erros por campo, HTTP 422.
  - `GET /` → 200 text/html; `/sw.js` → 200 text/javascript; `/manifest.webmanifest` → 200 application/manifest+json; `/icons/icon-512.png` → 200 image/png.
  - `/assets/nao-existe.js` → 404 (corrigido: antes o fallback SPA devolvia index.html com 200).
  - `/painel` → 200 text/html (fallback de rota do SPA).
  - HTML servido referencia `assets/index-BFx_m1Kh.js` (mesmo hash do build).
- Testes automatizados cobrem: CNS definitivo com sufixo `000`, caso de DV 10 com soma +2 e sufixo `001` (`100000000060018`), CNS provisório (7/8/9), rejeição de 16 dígitos/zeros/inicial 5, CPF, datas (futuro, 29/02 inválido, 1900+), normalização, 200/400/404/422 da API e headers de segurança.
- GitHub: `gh repo create meu-cartao-sus --public --source=. --remote=origin --push` → `https://github.com/wendziin/meu-cartao-sus`, `* [new branch] HEAD -> main`, exit 0.
- Verificação remota: `gh repo view --json visibility,url` → `"visibility":"PUBLIC"`; `git ls-remote --heads origin` → `d4428835a76f45dc44ca740d3eb3fac5f3a9aacb refs/heads/main` = `git rev-parse HEAD`.
- Usuário informou deploy feito e testado em https://meu-cartao-sus.onrender.com/.

#### Tema personalizado, fonte/cor e IA (14/12, 17:00–18:00)
- Novo tema `personalizado` em `src/lib/themes.ts` + `src/lib/palette.ts` (extrai cor de destaque e luminância da imagem em canvas 64×64 e escolhe texto claro/escuro).
- `src/lib/fonts.ts`: 4 pilhas de fonte do próprio aparelho (clássica, serifada, manuscrita, mono), sem download.
- `src/lib/storage.ts`: guarda `veil`, `font`, `ink` e a imagem em chave separada (`meu-cartao-sus:photo:v1`).
- `src/lib/image.ts`: reduz qualquer imagem para 1600 px e JPEG 82% antes de salvar (foto de celular não estoura o localStorage).
- `src/lib/gemini.ts` (cliente) + `server/gemini.ts` (servidor) + rota `POST /api/background` com rate limit de 6 por 10 min; chave lida de `GEMINI_API_KEY`/`gemini_api_key`/`GOOGLE_API_KEY`; CSP não precisou liberar domínio externo (o navegador só fala com o próprio servidor).
- `server/index.ts` carrega `.env` local via `process.loadEnvFile` (produção usa env do Render).
- `node node_modules/typescript/bin/tsc --noEmit` → sem saída, exit 0 (após ajustar imports de `DEFAULT_FONT`/`DEFAULT_THEME`).
- `npm test` → `tests/validators.test.ts (28)` + `tests/api.test.ts (8)` → "Tests 36 passed (36)", exit 0 (novos casos: 503 sem chave, 400 para descrição curta).
- `node node_modules/vite/bin/vite.js build` → "49 modules transformed", `dist/assets/index-*.css 20.04 kB`, "built in 3.69s", exit 0.
- Smoke com `PORT=3103`: `GET /api/health` → 200; `GET /` veio do `dist/` com "Fundo com IA" no bundle (`grep -c` → 1).
- `POST /api/background` com a chave do `.env` → `{"ok":false,"error":"Sua chave do Gemini não tem cota para gerar imagens (limite 0 no plano gratuito)..."}` HTTP 429 em 1,20 s.
- Teste direto nos 4 modelos (`gemini-3.1-flash-image`, `gemini-nano-banana-2.1`, `gemini-2.5-flash-image`, `gemini-3.1-flash-lite-image`) → todos HTTP 429 em ~0,4 s; mensagem do Google: `generate_content_free_tier_input_token_count, limit: 0`.
- Conclusão: chave válida (não dá 401), mas sem cota de imagens no plano gratuito.
- Commit `e70a841` + `git push origin HEAD:main` → `3bb3a0b..e70a841`, `git ls-remote` = `git rev-parse HEAD` = `e70a8415b0e884b040bd7cc219140868d544aa60`.
- Deploy conferido em https://meu-cartao-sus.onrender.com/: HTML servindo `assets/index-BFzfB5z5.js` (mesmo hash do build local), `GET /api/health` → 200, `POST /api/background` → 503 `{"ok":false,"error":"Geração por IA não configurada: defina GEMINI_API_KEY no servidor."}` — ou seja, a versão nova está no ar e falta só cadastrar a variável no painel do Render.

#### Modelo oficial do cartão, frente/verso (14/12, 18:20–18:35)
- Referências: pin `https://pin.it/2N7QCUw3H` (resolvido para `pinterest.com/pin/887068457872132055`, imagem `i.pinimg.com/1200x/58/c6/2b/...jpg`, cartão oficial verde/amarelo) e mockup `cdn.awsli.com.br/.../princesas-mockup-iqsvja.jpg` (cartão personalizado rosa com frente + verso).
- `shared/barcode.ts`: codificador Interleaved 2 of 5 (`itfModules`, `itfBars`) usado no código de barras do verso.
- `src/lib/themes.ts`: tema `oficial` ("Cartão SUS") como padrão, tipo `CardFace`, `OFFICIAL_ACCENT`/`OFFICIAL_INK`.
- `src/lib/storage.ts`: `SavedState` ganhou `face`, `accent` e `themeChosen` (estado antigo sem `themeChosen` cai no tema novo sem perder os dados).
- `src/components/CardPreview.tsx`: frente com faixa vertical "Cartão do Usuário", logo SUS (cruz + SUS + Sistema Único de Saúde), título e "*Documento não oficial"; verso com tarja "Sistema Único de Saúde", painel branco (nome, filiação, município/UF, nascimento, sexo, CPF), CNS e código de barras, "Disque Saúde 136" e aviso legal; imagem do usuário continua servindo de fundo.
- `src/App.tsx`: seletor Frente/Verso e dois seletores de cor (faixa/logo e textos) com "Automática".
- `src/styles.css`: bloco `.card--oficial` (fundo derivado do `--card-accent` via `color-mix`), `.sus-*` e `.face-picker`.
- `node node_modules/typescript/bin/tsc --noEmit` → sem saída, exit 0.
- `node node_modules/vitest/vitest.mjs run` → 4 arquivos, "Tests 47 passed (47)", exit 0 (novos: 6 de código de barras, 5 de render da frente/verso e das cores escolhidas).
- `node node_modules/vite/bin/vite.js build` → "50 modules transformed", `dist/assets/index-Do9IZaFW.js 257.37 kB │ gzip 80.78 kB`, "built in 4.99s", exit 0.
- Smoke com `PORT=3105 node node_modules/tsx/dist/cli.mjs server/index.ts`: `/api/health` → 200; `/` referencia `assets/index-Do9IZaFW.js` (mesmo hash do build); `grep -c "Cartão do Usuário"` no bundle → 1; `grep -c "Disque Saúde 136"` → 1; asset do bundle → 200.

## Unverified / Pending
- **Impressão/PDF frente e verso na mesma folha**: `Baixar as duas` gera o PNG com as duas faces (verificado); o `Imprimir / PDF` ainda imprime só a face visível.
- **Uso em celular/tablet real**: o arraste e os downloads foram verificados em Chromium headless (desktop, 1400px); o toque em tela pequena não foi testado em aparelho.
- **Temas antigos** (Oceano, Aurora, Meia-noite, Sua imagem): não recebem o layout editável; seguem com o visual anterior e só o tema "Sua imagem" tem cor de texto própria.
- **Export PNG (`html-to-image`) com foto de fundo**: não executado; depende de navegador.
- **Geração de fundo real (imagem voltando do Gemini)**: NÃO concluída — a API responde 429 por falta de cota na chave. O caminho de erro (429) foi verificado; o caminho de sucesso não.
- **Instalação PWA / service worker**: não testados em dispositivo.
- **Deploy atualizado**: versão nova publicada e conferida; falta cadastrar `GEMINI_API_KEY` em Environment no Render (evidência: `/api/background` → 503 lá).
- **Cota da chave Gemini**: 429 com `limit: 0` em todos os modelos de imagem — precisa ativar faturamento no Google AI Studio ou usar outra chave.

## Errors & Fixes
| Error | Cause | Fix | Evidence |
|-------|-------|-----|----------|
| `vite: not found` / `bad interpreter: /usr/bin/env` | Termux não tem `/usr/bin/env`, quebra shebang dos binários do npm | scripts chamam os CLIs via `node node_modules/...` | `npm test`, `npm run build` e `npm start` com exit 0 |
| `TS2345` sex `string` vs união em `validateCard` | Schema Zod devolve `string` genérica | `validateCard` aceita `Partial<Record<CardField, string>>` e normaliza o sexo | `tsc --noEmit` exit 0 |
| `TS2769` em `app.listen(0, host, resolve)` | Callback do Express 5 recebe `Error \| undefined` | callback embrulhado em `() => resolve()` | `tsc --noEmit` exit 0, testes de API passando |
| Asset inexistente devolvia `index.html` com 200 | Fallback SPA aplicado a qualquer GET | fallback só para caminho sem extensão; arquivo ausente → 404 | `curl /assets/nao-existe.js` → 404 |
| `/tmp/vite-build.log` permission denied | Termux não permite escrita em `/tmp` | log no diretório do projeto | build concluído, exit 0 |
| `POST /api/background` travava >180 s sem resposta | `req.on('close')` dispara ao terminar de ler o corpo e abortava a chamada antes de responder | escutar `res.on('close')` só se `!res.writableEnded` + timeout de 75 s → 504 | antes: curl sem resposta; depois: HTTP 429 em 1,20 s |
| `TS2459 DEFAULT_THEME/DEFAULT_FONT não exportados` | App importava constantes de `storage` | importar de `themes.ts`/`fonts.ts` | `tsc --noEmit` exit 0 |

## Current State
App com o tema padrão **Cartão SUS** refeito pelas 9 referências: frente (faixa lateral, logo SUS, título) e verso
(faixa, painel branco de dados, selo Disque Saúde, 3 avisos, logo SUS), tudo editável — arrastar na prévia,
sliders de posição/tamanho, cores por elemento, textos, caixa de dados (largura/altura/opacidade), zoom da imagem
e cantos. Exporta PNG da face atual e PNG com frente + verso juntos. Temas fixos e "Sua imagem" mantidos,
validação CNS/CPF na API, PWA e geração de fundo por IA via servidor. Verificado: `tsc` exit 0, 49 testes
passando, build exit 0, render visual em Chromium headless, arraste (10,8%→20,8%), troca de face e download
frente+verso (787.988 bytes, 3917×1224). Repositório público em https://github.com/wendziin/meu-cartao-sus.
Não verificado: impressão/PDF das duas faces juntas, toque em aparelho real e geração de imagem pelo Gemini
(a chave atual sem cota de imagens).
