// Painel na v2 (API: docs/ADMIN_BLOG_V2.md e docs/PADRAO_V2.md).
// Sucesso: { success, data, meta }. Listas: data = { items, pagination: { page, limit, total, pages } }.
// Erro: { success: false, code, message, error: { details: { fields: [{ field, message }] } } }.

/** `VITE_API_BASE_URL` segue apontando para `.../admin`; o painel chama `.../v2/admin`. */
export const toAdminV2 = (base = '') => `${String(base).replace(/\/+$/, '').replace(/(\/v[12])?(\/admin)?$/, '')}/v2/admin`

export const API_BASE_URL = toAdminV2(import.meta.env.VITE_API_BASE_URL)

/** Toda chamada usa a sessão em cookie (API: docs/SESSAO_EM_COOKIE.md#painel-admin). */
export const COOKIE_REQUEST = { withCredentials: true, headers: { 'X-Auth-Mode': 'cookie' } }

/** Entrega o `data` do envelope: as telas trabalham com o conteúdo. */
export function unwrapResponse(response) {
  const body = response?.data
  if (body && body.success === true && body.meta && 'data' in body) response.data = body.data
  return response
}

/**
 * Deixa o erro fácil de ler: os extras de `error.details` sobem para a raiz e
 * `fields` vira `{ campo: mensagem }`, para marcar o campo no formulário.
 */
export function normalizeError(error) {
  const body = error?.response?.data
  const details = body?.error?.details
  if (body && details && !body.normalized) {
    const { fields, ...extra } = details
    const byField = Array.isArray(fields)
      ? Object.fromEntries(fields.map((item) => [item.field, item.message]))
      : fields
    error.response.data = { ...extra, ...body, ...(byField ? { fields: byField } : {}), normalized: true }
  }
  return error
}

/** Liga os dois tratamentos num cliente axios. */
export function useApiEnvelope(client) {
  client.interceptors.response.use(unwrapResponse, (error) => Promise.reject(normalizeError(error)))
}
