// Disparos de WhatsApp do admin (v2). Contrato da API: api-clinic/docs/ADMIN_DISPAROS.md
// Tela: docs/DISPAROS.md
import api from './api'

export const BROADCAST_STATUS = {
  running: { label: 'Enviando', variant: 'info' },
  paused: { label: 'Pausado', variant: 'warning' },
  completed: { label: 'Concluído', variant: 'success' },
  canceled: { label: 'Cancelado', variant: 'neutral' },
}

export const RECIPIENT_STATUS = {
  pending: { label: 'Na fila', variant: 'neutral' },
  sending: { label: 'Enviando agora', variant: 'info' },
  sent: { label: 'Enviada', variant: 'success' },
  failed: { label: 'Falhou', variant: 'danger' },
  canceled: { label: 'Não enviada', variant: 'neutral' },
}

export const DELIVERY_LABEL = {
  queued: 'Na fila do WhatsApp',
  sent: 'Enviada',
  delivered: 'Entregue',
  read: 'Lida',
  failed: 'Não entregue',
}

/** Situações de assinatura que podem compor o público, na ordem em que aparecem no formulário. */
export const AUDIENCE_OPTIONS = [
  { value: 'active', label: 'Ativas', hint: 'Assinatura em dia' },
  { value: 'past_due', label: 'Pagamento atrasado', hint: 'Cobrança vencida' },
  { value: 'trialing', label: 'Em teste grátis', hint: 'Período de teste' },
  { value: 'lifetime', label: 'Vitalícias', hint: 'Acesso sem cobrança' },
  { value: 'unpaid', label: 'Inadimplentes', hint: 'Cobrança não paga' },
  { value: 'incomplete', label: 'Assinatura incompleta', hint: 'Pagamento inicial pendente' },
  { value: 'incomplete_expired', label: 'Incompleta expirada', hint: 'Não concluiu a assinatura' },
  { value: 'canceled', label: 'Canceladas', hint: 'Ex-clientes' },
]

export const audienceLabel = (statuses = []) =>
  statuses.map((s) => AUDIENCE_OPTIONS.find((o) => o.value === s)?.label || s).join(', ')

/** Atalhos da janela de tempo. Quanto maior a espera, menor o risco de bloqueio do número. */
export const INTERVAL_PRESETS = [
  { key: 'cautious', label: 'Cauteloso', minSeconds: 60, maxSeconds: 180 },
  { key: 'balanced', label: 'Equilibrado', minSeconds: 45, maxSeconds: 120 },
  { key: 'fast', label: 'Rápido', minSeconds: 25, maxSeconds: 60 },
]
export const DEFAULT_INTERVAL = { minSeconds: 45, maxSeconds: 120 }
export const INTERVAL_LIMITS = { minSeconds: 20, maxSeconds: 900, minSpreadSeconds: 10 }

export const getBroadcastConfig = () => api.get('/broadcasts/config')
export const getAudience = () => api.get('/broadcasts/audience')
export const previewBroadcast = (payload) => api.post('/broadcasts/preview', payload)
export const createBroadcast = (payload, requestKey) =>
  api.post('/broadcasts', payload, { headers: { 'idempotency-key': requestKey } })
export const listBroadcasts = (params) => api.get('/broadcasts', { params })
export const getBroadcast = (id) => api.get(`/broadcasts/${id}`)
export const listBroadcastRecipients = (id, params) => api.get(`/broadcasts/${id}/recipients`, { params })
export const pauseBroadcast = (id) => api.post(`/broadcasts/${id}/pause`)
export const resumeBroadcast = (id) => api.post(`/broadcasts/${id}/resume`)
export const cancelBroadcast = (id) => api.post(`/broadcasts/${id}/cancel`)

export const newRequestKey = () =>
  (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`)

/** Mensagem pronta da API; sem resposta, explica que a conexão falhou. */
export function errorMessage(error, action) {
  const message = error?.response?.data?.message
  if (message) return message
  if (!error?.response) return `Não foi possível ${action} porque o painel não conseguiu falar com o servidor. Confira sua internet e tente de novo.`
  return `Não foi possível ${action} agora porque o servidor não respondeu como esperado. Tente de novo em alguns instantes.`
}

/**
 * Texto da mensagem como o WhatsApp mostra: escapa o HTML e só então aplica
 * *negrito*, _itálico_ e ~riscado~. Seguro para v-html.
 */
export function whatsappHtml(text = '') {
  const escaped = String(text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  return escaped
    .replace(/\*([^*\n]+)\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])_([^_\n]+)_(?=$|[\s).,!?])/g, '$1<em>$2</em>')
    .replace(/~([^~\n]+)~/g, '<s>$1</s>')
}

/** 75000 → "1 min 15 s"; 5400000 → "1 h 30 min". */
export function formatDuration(ms) {
  if (ms == null || Number.isNaN(ms)) return '—'
  const total = Math.max(0, Math.round(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h) return m ? `${h} h ${m} min` : `${h} h`
  if (m) return s && m < 10 ? `${m} min ${s} s` : `${m} min`
  return `${s} s`
}

/** Contagem regressiva curta: "em 1 min 12 s", "agora". */
export function formatCountdown(targetIso, nowMs) {
  if (!targetIso) return '—'
  const diff = new Date(targetIso).getTime() - nowMs
  if (diff <= 1000) return 'agora'
  return `em ${formatDuration(diff)}`
}

/**
 * Fração da espera atual que já passou (0 a 1), para o anel de espera.
 * `gapMs` é a espera sorteada desta vez; sem ela, usa o meio da janela.
 */
export function waitProgress(nextSendAt, gapMs, nowMs, interval) {
  if (!nextSendAt) return 0
  const total = gapMs || (interval ? ((interval.minSeconds + interval.maxSeconds) / 2) * 1000 : 60_000)
  const left = new Date(nextSendAt).getTime() - nowMs
  if (left <= 0) return 1
  return Math.min(1, Math.max(0, 1 - left / total))
}

/** Tempo que falta até `targetIso`, sem o "em": "1 min 12 s", "agora". */
export function formatRemaining(targetIso, nowMs) {
  if (!targetIso) return '—'
  const diff = new Date(targetIso).getTime() - nowMs
  return diff <= 1000 ? 'agora' : formatDuration(diff)
}

const TIMEZONE = 'America/Sao_Paulo'
/** "08/12 às 14:32" */
export const formatDateTime = (iso) => {
  if (!iso) return '—'
  const d = new Date(iso)
  const day = d.toLocaleDateString('pt-BR', { timeZone: TIMEZONE, day: '2-digit', month: '2-digit' })
  const time = d.toLocaleTimeString('pt-BR', { timeZone: TIMEZONE, hour: '2-digit', minute: '2-digit' })
  return `${day} às ${time}`
}
export const formatTime = (iso) => (iso
  ? new Date(iso).toLocaleTimeString('pt-BR', { timeZone: TIMEZONE, hour: '2-digit', minute: '2-digit' })
  : '—')
