# Meu Cartão SUS

Web app instalável (PWA) para montar um cartão do SUS personalizado com seus próprios dados,
validar CPF e CNS de verdade e exportar em PNG ou PDF — tudo direto no navegador, sem cadastro.

> ⚠️ **Aviso:** é uma réplica pessoal para organização e apresentação. Não substitui o Cartão
> Nacional de Saúde oficial e não tem validade legal. Os dados ficam no seu aparelho; apenas os
> dígitos verificadores são conferidos no servidor.

## O que faz

- **Prévia ao vivo** do cartão enquanto você digita, com 3 paletas (Oceano, Aurora, Meia-noite) e
  o tema **Sua imagem**.
- **Seu fundo, suas cores, sua fonte**: envie uma foto (ou use uma sugestão) e o cartão usa a imagem
  de fundo, tirando dela a cor de destaque e a cor do texto. A fonte (clássica, serifada,
  manuscrita, mono) e a cor do texto/logo também são escolhidas por você.
- **Validação real** de:
  - **CNS** de 15 dígitos pelo algoritmo oficial da ANS/SIB-XML (módulo 11), incluindo a regra
    do sufixo `000`/`001` do cartão definitivo e o cartão provisório (inicia em 7, 8 ou 9);
  - **CPF** (dígitos verificadores);
  - **data de nascimento** (data real, não futura, a partir de 1900) e **UF**.
- **Fundo com IA (Gemini)**: descreva o fundo que imagina e o servidor gera a imagem com a chave
  `GEMINI_API_KEY`. A chave fica só no servidor; o navegador nunca a recebe.
- **Exportação PNG em 3x** (nítida para tela/impressão) e **PDF/impressão em tamanho real de
  cartão** (85,6 × 54 mm).
- **PWA instalável**: manifest, ícones, service worker com shell offline. Depois da primeira
  visita o app abre sem internet.
- **Privacidade**: nada de conta, anúncio ou banco de dados. Os dados ficam no `localStorage` e
  podem ser apagados com um clique.
- Acessibilidade básica: labels associados, `aria-invalid`, mensagens de erro por campo, respeito
  a `prefers-reduced-motion`.

## Stack

| Camada | Tecnologia |
| --- | --- |
| Frontend | React 19 + TypeScript + Vite 7, CSS próprio (sem framework) |
| Exportação | `html-to-image` (PNG) e CSS `@media print` (PDF) |
| Backend | Express 5 + Zod 4, headers de segurança e rate limit em memória |
| IA | Gemini (`generateContent` de imagem) chamado pelo servidor com `GEMINI_API_KEY` |
| PWA | manifest + service worker escritos à mão |
| Testes | Vitest (unitários + API via `fetch`) |

## Rodando localmente

```bash
npm install
npm run dev        # Vite em :5173 + API em :3001
npm test           # 36 testes (validadores + API)
npm run build      # typecheck + build de produção em dist/
npm start          # servidor Express servindo dist/ em :3001
```

Para o fundo com IA, crie um `.env` na raiz (fica fora do Git):

```bash
GEMINI_API_KEY=sua-chave-do-google-ai-studio
```

O servidor carrega esse arquivo sozinho (`process.loadEnvFile`); em produção use a variável de
ambiente do Render. Sem a chave, o app funciona normalmente e só a geração por IA responde
"não configurada".

> No Termux os binários do npm não executam por causa do shebang `/usr/bin/env`; por isso os
> scripts chamam os CLIs com `node` explicitamente. Funciona igual em Linux/macOS/Render.

### Ícones do PWA

```bash
npm run icons      # gera public/icons/*.png com um encoder PNG próprio, sem dependências
```

## API

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/health` | status do serviço (usado pelo health check do Render) |
| `POST` | `/api/validate` | valida e normaliza os dados do cartão |
| `POST` | `/api/background` | gera uma imagem de fundo com o Gemini (`{"prompt":"..."}`) |

```bash
curl -s -X POST http://localhost:3001/api/validate \
  -H 'Content-Type: application/json' \
  -d '{"fullName":"Maria da Silva","motherName":"Joana da Silva","birthDate":"1990-05-10","sex":"Feminino","cpf":"11144477735","cns":"898000000043208","city":"São Paulo","state":"SP"}'
```

Resposta `200`:

```json
{
  "ok": true,
  "card": { "fullName": "Maria da Silva", "cpf": "11144477735", "cns": "898000000043208", "...": "..." },
  "cns": { "type": "provisorio", "formatted": "898 0000 0004 3208" }
}
```

Dados inválidos retornam `422` com `errors` por campo; JSON malformado retorna `400`; acima de
60 requisições por minuto por IP a API responde `429`. A geração por IA tem limite próprio de 6
pedidos por 10 minutos e responde `503` quando `GEMINI_API_KEY` não está configurada.

## Estrutura

```
src/            React (App, componentes, temas, persistência, estilos)
server/         Express (app + entrypoint)
shared/         validadores usado pelo cliente e pelo servidor
tests/          Vitest: validadores e API
public/         manifest, service worker, ícones
scripts/        gerador de ícones
render.yaml     blueprint de deploy
```

## Deploy no Render

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/wendziin/meu-cartao-sus)

1. Suba o repositório no GitHub.
2. No Render: **New → Blueprint**, escolha o repositório e aplique o `render.yaml`
   (ou **New → Web Service** com build `npm install && npm run build`, start `npm start`).
3. O plano free já funciona: o app é um único processo Node que serve a API e o `dist/`.
4. Health check em `/api/health`.
5. Para o fundo com IA, cadastre `GEMINI_API_KEY` em **Environment** no serviço do Render (o `.env`
   do repositório local não é versionado). Os modelos de imagem exigem cota/faturamento ativos no
   Google AI Studio — uma chave do plano gratuito costuma responder `429` com `limit: 0`.

## Testes e evidências

```bash
npm test
# ✓ tests/validators.test.ts (28 tests)
# ✓ tests/api.test.ts (8 tests)
# Tests 36 passed (36)
```

O fluxo visual (prévia, imagem de fundo, fontes, download do PNG, instalação do PWA) foi
implementado, mas depende de um navegador para ser conferido — não foi validado em navegador nesta
máquina. A geração por IA está integrada e testada no caminho de erro (`429` por falta de cota na
chave atual); uma imagem gerada de verdade ainda não foi confirmada.
