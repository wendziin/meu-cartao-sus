# TASK: Meu Cartão SUS — webapp instalável de cartão personalizado
> Created: 2026-12-14 | Updated: 2026-12-14 16:35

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
- [ ] Deploy no Render (bloqueado: sem credencial/API key do Render nesta máquina)

## Log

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
- Verificação remota: `gh repo view --json visibility,url` → `"visibility":"PUBLIC"`; `git ls-remote --heads origin` → `d4428835a76f45dc44ca740d3eb3fac5f3a9aacb refs/heads/main` = `git rev-parse HEAD`, ou seja, commit local e remoto idênticos.
- `command -v render` → vazio; `env | grep -i render` → nada; `ls ~/.config/render ~/.render` → nada. Sem credencial do Render para deploy por CLI/API.

## Unverified / Pending
- **Interface visual**: NÃO conferida em navegador — não há Chrome disponível nesta máquina. Layout, responsividade e contraste foram implementados mas não vistos.
- **Export PNG (`html-to-image`)**: não executado; depende de navegador.
- **Instalação PWA / service worker**: não testados em dispositivo; manifest e SW válidos por inspeção, instalabilidade Lighthouse não medida.
- **Deploy Render**: NÃO executado. Não há CLI, API key nem configuração do Render no ambiente do Termux; só é possível criar o serviço pela dashboard do Render (ou com `RENDER_API_KEY`, que não existe aqui).
- Push GitHub: concluído e verificado (ver Log).

## Errors & Fixes
| Error | Cause | Fix | Evidence |
|-------|-------|-----|----------|
| `vite: not found` / `bad interpreter: /usr/bin/env` | Termux não tem `/usr/bin/env`, quebra shebang dos binários do npm | scripts chamam os CLIs via `node node_modules/...` | `npm test`, `npm run build` e `npm start` rodando com exit 0 |
| `TS2345` sex `string` vs união em `validateCard` | Schema Zod devolve `string` genérica | `validateCard` passou a aceitar `Partial<Record<CardField, string>>` e normaliza o sexo | `tsc --noEmit` exit 0 |
| `TS2769` em `app.listen(0, host, resolve)` | Callback do Express 5 recebe `Error \| undefined` | callback embrulhado em `() => resolve()` | `tsc --noEmit` exit 0, testes de API passando |
| Asset inexistente devolvia `index.html` com 200 | Fallback SPA aplicado a qualquer GET | fallback só para caminho sem extensão; arquivo ausente → 404 | `curl /assets/nao-existe.js` → 404 |
| `/tmp/vite-build.log` permission denied | Termux não permite escrita em `/tmp` | log gravado no diretório do projeto | build concluído, exit 0 |
| Primeiro `npm run build` estourou 300 s | comando combinado (ícones + build + `file`) sem diagnóstico | etapas separadas; build real leva ~4 s | `built in 4.20s`, exit 0 |

## Current State
App completo, testado por terminal e publicado: 34 testes passando, typecheck limpo, build de
produção em ~4 s, API e estáticos respondendo, PWA com manifest/SW/ícones, repositório público em
https://github.com/wendziin/meu-cartao-sus. Falta somente o deploy no Render, que exige uma
credencial do Render (ou o clique no link de Blueprint do README), e a verificação visual/PNG/PWA
em navegador, impossível nesta máquina.
