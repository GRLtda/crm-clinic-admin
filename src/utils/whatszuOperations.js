
export const OPERATIONS_API = '/whatsapp/operacao'

const states = {
  ACTIVE: ['Conectada', 'success'],
  RECONNECTING: ['Reconectando', 'warning'],
  PENDING: ['Aguardando conexão', 'warning'],
  DISCONNECTED: ['Desconectada', 'danger'],
  SUSPENDED: ['Suspensa', 'warning'],
  CANCELLED: ['Cancelada', 'neutral'],
  QUEUED: ['Na fila', 'warning'],
  PROCESSING: ['Processando', 'info'],
  SCHEDULED: ['Agendada', 'neutral'],
  SENT: ['Enviada', 'info'],
  DELIVERED: ['Entregue', 'success'],
  READ: ['Lida', 'success'],
  PLAYED: ['Reproduzida', 'success'],
  FAILED: ['Falhou', 'danger'],
  EXPIRED: ['Expirada', 'warning'],
  PENDING_CONNECTION: ['Aguardando conexão', 'warning'],
}

const reasons = {
  stream_ack: 'Confirmação de protocolo pendente',
  stream_unavailable: 'Conexão indisponível',
  stream_error: 'Interrupção da conexão',
  decrypt: 'Falha ao descriptografar',
  conflict: 'Conflito entre conexões',
  timeout: 'Tempo de conexão excedido',
  network: 'Conexão interrompida',
  logged_out: 'Sessão encerrada',
  connected: 'Conexão estabelecida',
  disconnected: 'Conexão encerrada',
  pairing: 'Novo pareamento',
  waiting_instance: 'Aguardando o número conectar',
  transient: 'Falha temporária',
  invalid_recipient: 'Destino inválido',
  ambiguous: 'Entrega indefinida',
  expired: 'Validade expirada',
  permanent: 'Envio rejeitado',
  rate_limited: 'Limite de envio',
  other: 'Motivo não classificado',
}

const date = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short',
})
const hour = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit',
})
const dayHour = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit',
})

export const periodOptions = [6, 24, 72].map(value => ({ value, label: value + ' h' }))
export const statusOptions = [
  { value: '', label: 'Todas as conexões' },
  ...['ACTIVE', 'RECONNECTING', 'PENDING', 'DISCONNECTED', 'SUSPENDED', 'CANCELLED']
    .map(value => ({ value, label: states[value][0] })),
]

export function operationStatus(value) {
  const [label, variant] = states[value] || ['Sem estado confirmado', 'neutral']
  return { label, variant }
}

export function operationReason(value, event) {
  return reasons[value] || (event?.startsWith('instance.') ? 'Evento de conexão' : '—')
}

export function operationDate(value) {
  const time = Date.parse(value)
  return Number.isFinite(time) ? date.format(time) : '—'
}

export function operationError(error) {
  if (error.response?.status === 403) return 'Sua conta administrativa não tem acesso à operação do Whatszu.'
  return error.response?.data?.message || 'Não foi possível consultar o Whatszu. Tente atualizar em instantes.'
}

export function buildOperationChart(messages = [], connections = [], hours = 24, now = Date.now()) {
  const hourMs = 3600000
  const end = Math.floor(now / hourMs) * hourMs
  const dates = Array.from({ length: hours }, (_, index) => end - (hours - index - 1) * hourMs)
  const byHour = items => new Map(items.map(item => [Date.parse(item.hour), item]))
  const messagesByHour = byHour(messages)
  const connectionsByHour = byHour(connections)
  return {
    labels: dates.map(time => (hours <= 24 ? hour : dayHour).format(time)),
    attempted: dates.map(time => messagesByHour.get(time)?.total ?? 0),
    delivered: dates.map(time => messagesByHour.get(time)?.delivered ?? 0),
    errors: dates.map(time => connectionsByHour.get(time)?.errors ?? 0),
  }
}
