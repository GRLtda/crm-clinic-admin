// Rótulos e formatação da seção "WhatsApp das clínicas". Ver docs/WHATSAPP_CLINICAS.md.

export const STATUS_OPTIONS = [
  { value: '', label: 'Todos os status' },
  { value: 'ACTIVE', label: 'Conectadas' },
  { value: 'DISCONNECTED', label: 'Desconectadas' },
  { value: 'PENDING', label: 'Aguardando leitura do QR' },
  { value: 'SUSPENDED', label: 'Suspensas' },
]

const STATUS_BADGES = {
  ACTIVE: { variant: 'success', label: 'Conectado' },
  DISCONNECTED: { variant: 'danger', label: 'Desconectado' },
  PENDING: { variant: 'warning', label: 'Aguardando QR' },
  SUSPENDED: { variant: 'danger', label: 'Suspenso' },
}

export const statusBadge = (status) => STATUS_BADGES[status] || { variant: 'neutral', label: 'Não configurado' }

export const MESSAGE_STATUS_LABELS = {
  ERROR_WHATSAPP: 'Recusada pelo WhatsApp',
  ERROR_SYSTEM: 'Falha do sistema',
  ERROR_INVALID_NUMBER: 'Número inválido',
  EXPIRED: 'Expirou sem envio',
}

export const ERROR_KIND_LABELS = {
  message: 'Mensagem',
  connection: 'Conexão',
  webhook: 'Aviso do provedor',
}

export const EVENT_LABELS = {
  'instance.connected': { label: 'Conectou', tone: 'ok' },
  'instance.disconnected': { label: 'Desconectou', tone: 'err' },
  'instance.login_error': { label: 'Erro de login', tone: 'err' },
  'instance.sending_paused': { label: 'Envio pausado pelo provedor', tone: 'warn' },
  'instance.updated': { label: 'Instância atualizada', tone: 'info' },
}

export const eventLabel = (event) => EVENT_LABELS[event] || { label: event, tone: 'info' }

export const formatWhen = (value) =>
  value ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value)) : '—'

/** "há 5 min", "há 3 h", "há 2 dias". Datas futuras ou inválidas voltam vazias. */
export function timeAgo(value, now = Date.now()) {
  if (!value) return ''
  const diff = now - new Date(value).getTime()
  if (!Number.isFinite(diff) || diff < 0) return ''
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'agora há pouco'
  if (minutes < 60) return `há ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `há ${hours} h`
  const days = Math.floor(hours / 24)
  return `há ${days} ${days === 1 ? 'dia' : 'dias'}`
}

/** Número do WhatsApp da clínica (só dígitos) no formato +55 11 99999-8888. */
export function formatPhone(value) {
  const digits = String(value || '').replace(/\D/g, '')
  if (!digits) return '—'
  const match = digits.match(/^55(\d{2})(\d{4,5})(\d{4})$/)
  return match ? `+55 ${match[1]} ${match[2]}-${match[3]}` : `+${digits}`
}

/** Frase do status para o destaque do painel: o que o suporte precisa saber em uma linha. */
export function statusHeadline(connection) {
  if (!connection) return 'Esta clínica ainda não configurou o WhatsApp.'
  const since = (value) => `${formatWhen(value)} (${timeAgo(value) || 'agora'})`
  switch (connection.status) {
    case 'ACTIVE':
      return connection.connectedAt ? `Conectado desde ${since(connection.connectedAt)}.` : 'Conectado.'
    case 'DISCONNECTED':
      return connection.lastDisconnectedAt ? `Desconectado desde ${since(connection.lastDisconnectedAt)}.` : 'Desconectado.'
    case 'PENDING':
      return 'Aguardando a leitura do QR Code ou do código de pareamento no celular.'
    case 'SUSPENDED':
      return 'Número suspenso pelo provedor de WhatsApp.'
    default:
      return 'Estado desconhecido.'
  }
}

export const whatsappError = (error) =>
  error?.response?.data?.message ||
  error?.response?.data?.error?.message ||
  'Não foi possível consultar o WhatsApp das clínicas agora. Tente novamente em instantes.'
