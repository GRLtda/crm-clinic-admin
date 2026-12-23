# Imagem do painel admin (SPA Vite) para a VPS (docs/DEPLOY_VPS.md).
# Build no Coolify (build pack "dockerfile"). Variaveis VITE_* entram no bundle na hora do build
# e sao PUBLICAS: nunca coloque segredo nelas.

FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .

ARG VITE_API_BASE_URL
ARG VITE_LANDING_URL
RUN npx vite build

FROM nginxinc/nginx-unprivileged:stable-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY security-headers.conf /etc/nginx/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8080/health || exit 1
