# Painel na v2

Todas as chamadas vão para `/v2/admin` (contrato em `api-agendadoutor/docs/ADMIN_BLOG_V2.md`).

- `VITE_API_BASE_URL` não muda: `src/utils/apiResponse.js` troca `.../admin` por `.../v2/admin`.
- Sucesso: o interceptor entrega o `data` do envelope. Listas: `{ items, pagination: { page, limit, total, pages } }`.
- Erro: `response.data.message`, `response.data.code` e `response.data.fields` (`{ campo: mensagem }`).
- A troca de senha pede a senha atual e devolve `token` e `refreshToken` novos; o painel guarda os dois.

Publicação: a API precisa estar publicada com a v2 antes do painel.
