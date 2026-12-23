// Operação: leads, atendimentos e protocolos dos agentes. Ver docs/OPERACAO.md.
import api from './api'

export const getOperation = () => api.get('/operation')
export const createLead = (payload) => api.post('/operation/leads', payload)
export const updateLead = (id, payload) => api.patch(`/operation/leads/${id}`, payload)

/** O que não foi feito, por quê e o próximo passo. A API já manda o motivo pronto quando sabe. */
export function failureMessage(error, what) {
  if (!error.response) return `${what} porque a conexão com o servidor falhou. Verifique sua internet e tente de novo.`
  return error.response.data?.message || `${what} porque o servidor não respondeu como esperado. Tente de novo em alguns instantes.`
}

// `auto`: a etapa segue a conta do cliente e ninguém escolhe à mão.
export const STAGES = [
  { value: 'new', label: 'Novo', hint: 'Ainda sem contato' },
  { value: 'preparing', label: 'Preparando mensagem', hint: 'Abordagem sendo escrita' },
  { value: 'ready', label: 'Pronto para enviar', hint: 'Esperando aprovação' },
  { value: 'talking', label: 'Em conversa', hint: 'Falando no WhatsApp' },
  { value: 'trial', label: 'Em teste', hint: 'Muda sozinho', auto: true },
  { value: 'signed', label: 'Assinou', hint: 'Muda sozinho', auto: true },
  { value: 'lost', label: 'Perdido', hint: 'Com motivo' },
]
export const stageLabel = (value) => STAGES.find((s) => s.value === value)?.label || value

export const TEMPERATURES = [
  { value: 'cold', label: 'Frio', variant: 'info' },
  { value: 'warm', label: 'Morno', variant: 'warning' },
  { value: 'hot', label: 'Quente', variant: 'danger' },
]
export const temperatureOf = (value) => TEMPERATURES.find((t) => t.value === value) || TEMPERATURES[0]

const AGENTS = { sofia: 'Sofia', lucas: 'Lucas', helena: 'Helena' }
export const agentLabel = (agent) => AGENTS[agent] || agent
/** Quem cuida do lead agora: pessoa da equipe, agente ou ninguém. */
export function responsibleOf(lead) {
  if (!lead.conversation) return { value: 'none', label: 'Sem responsável' }
  if (lead.conversation.mode === 'HUMAN') return { value: 'team', label: 'Equipe' }
  return { value: lead.conversation.agent, label: agentLabel(lead.conversation.agent) }
}

export const AREA_LABELS = { tecnica: 'Técnica', financeiro: 'Financeiro', administrativo: 'Administrativo', desenvolvimento: 'Desenvolvimento' }
export const REASON_LABELS = {
  technical: 'Problema técnico', billing: 'Cobrança', cancellation: 'Cancelamento', registration: 'Cadastro', suggestion: 'Sugestão',
  complaint: 'Reclamação', health_data: 'Dado de saúde', client_request: 'Pediu uma pessoa', unsure: 'Agente em dúvida',
  attempts_exhausted: 'Agente não conseguiu responder', nobody_claimed: 'Ninguém atendeu', delivery_failed: 'Mensagem não entregue',
}
export const HANDOFF_STATUS = {
  OPEN: { label: 'Aberto', variant: 'danger' },
  ASSUMED: { label: 'Assumido', variant: 'warning' },
  RESOLVED: { label: 'Resolvido', variant: 'success' },
}

const STALLED_MS = 10 * 60_000
/** Situação da conversa. Parada = cliente esperando há 10 minutos ou mais. */
export function conversationStatus(c, now = Date.now()) {
  const stalled = c.waiting_since && now - new Date(c.waiting_since).getTime() >= STALLED_MS
  if (stalled) return { value: 'stalled', label: 'Parada', variant: 'danger' }
  if (c.mode === 'HUMAN') return { value: 'human', label: 'Com a equipe', variant: 'violet' }
  if (c.waiting_since) return { value: 'waiting', label: 'Respondendo', variant: 'warning' }
  return { value: 'ok', label: 'Em dia', variant: 'success' }
}

export function ago(date, now = Date.now()) {
  if (!date) return '—'
  const minutes = Math.max(0, Math.floor((now - new Date(date).getTime()) / 60_000))
  if (minutes < 1) return 'agora'
  if (minutes < 60) return `há ${minutes} min`
  if (minutes < 1440) return `há ${Math.floor(minutes / 60)} h`
  const days = Math.floor(minutes / 1440)
  return days === 1 ? 'há 1 dia' : `há ${days} dias`
}

export function formatPhone(phone = '') {
  const d = phone.replace(/^55/, '')
  if (d.length === 10) return `(${d.slice(0, 2)}) ${/[6-9]/.test(d[2]) ? '9' : ''}${d.slice(2, 6)}-${d.slice(6)}`
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : phone
}

const plain = (text) => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
/** Busca sem acento por texto, ou por telefone quando há dígitos. */
export function matches(search, texts, phone = '') {
  const term = plain(search).trim()
  if (!term) return true
  if (texts.some((t) => plain(t).includes(term))) return true
  const digits = term.replace(/\D/g, '')
  return digits.length >= 3 && !/[a-z]/.test(term) && (phone.includes(digits) || formatPhone(phone).replace(/\D/g, '').includes(digits))
}
