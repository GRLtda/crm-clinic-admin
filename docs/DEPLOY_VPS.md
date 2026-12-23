# Deploy do painel admin na VPS (Docker e Coolify)

O painel admin é uma SPA Vite servida por nginx, construída pelo Coolify a partir do
`Dockerfile` da raiz (build pack "dockerfile", porta 8080).

## Arquivos

- `Dockerfile`: build em Node 22 (`npm ci` + `vite build`) e runtime `nginx-unprivileged`.
- `nginx.conf`: equivale ao `vercel.json` (fallback do SPA em `index.html`), mais `/health`
  (JSON fixo, usado pelo healthcheck do Coolify) e `X-Robots-Tag: noindex`. Cache longo só
  em `/assets/`; `index.html` nunca fica em cache.
- `.dockerignore`: mantém `.env`, `node_modules` e `dist` fora da imagem.

## Variáveis de build

As variáveis `VITE_*` entram no bundle e são públicas: nunca coloque segredo nelas.
No Coolify devem estar marcadas como variáveis de build.

| Variável | Uso |
|---|---|
| `VITE_API_BASE_URL` | URL da API (DEV: `https://api-dev.agendadoutor.com`) |
| `VITE_LANDING_URL` | Opcional; links do blog e campanhas (padrão `https://www.agendadoutor.com`) |

## DEV

Domínio `https://admin-dev.agendadoutor.com`, branch `infra/vps-frontend`, deploy manual.
A API DEV precisa listar esse domínio em `ADMIN_ALLOWED_ORIGINS`; sem isso ninguém entra no painel
([Sessão](SEGURANCA_CONTA.md#sessão)). Publique a API antes do painel.
