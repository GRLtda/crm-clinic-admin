// Formatação e regras de tela da Central Financeira. A API envia valores em centavos.
// Contrato: api-agendadoutor/docs/CENTRAL_FINANCEIRA.md · Tela: docs/CENTRAL_FINANCEIRA.md.

export const TIMEZONE = 'America/Sao_Paulo'

export function formatCents(cents) {
  if (cents == null || Number.isNaN(Number(cents))) return '—'
  const text = (Math.abs(Number(cents)) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  return Number(cents) < 0 ? `− ${text}` : text
}

export function formatDate(value, { time = false } = {}) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('pt-BR', {
    timeZone: TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...(time ? { hour: '2-digit', minute: '2-digit' } : {}),
  })
}

export function formatDayMonth(value) {
  if (!value) return ''
  return new Date(value).toLocaleDateString('pt-BR', { timeZone: TIMEZONE, day: '2-digit', month: '2-digit' })
}

/** "R$ 1.234,56", "1234,56", "1234.5" → centavos (inteiro) ou null se inválido. */
export function parseMoneyToCents(input) {
  if (input == null) return null
  let text = String(input).replace(/[R$\s]/g, '')
  if (!text) return null
  if (text.includes(',')) text = text.replace(/\./g, '').replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null
  return Math.round(Number(text) * 100)
}

/**
 * Texto e tom do selo do direito de arrependimento (CDC art. 49).
 * `withdrawal` = `{ eligible, deadline, daysRemaining, kind?, contractedAt }` vindo da API.
 */
export function withdrawalInfo(withdrawal) {
  if (!withdrawal || !withdrawal.contractedAt) return { tone: 'neutral', label: 'Sem cobrança ainda', short: 'Sem cobrança' }
  const until = formatDayMonth(withdrawal.deadline)
  if (withdrawal.eligible) {
    const days = Number(withdrawal.daysRemaining) || 0
    const remaining = days === 0 ? 'último dia' : days === 1 ? 'resta 1 dia' : `restam ${days} dias`
    return { tone: 'success', label: `Dentro dos 7 dias — ${remaining} (até ${until})`, short: `No prazo · ${remaining}` }
  }
  if (withdrawal.kind === 'renewal') return { tone: 'neutral', label: 'Renovação — fora do prazo legal', short: 'Renovação' }
  return { tone: 'neutral', label: `Prazo legal encerrado em ${until}`, short: `Encerrado em ${until}` }
}

export const REFUND_REASONS = [
  { value: 'duplicate', label: 'Cobrança duplicada' },
  { value: 'withdrawal', label: 'Arrependimento (CDC)' },
  { value: 'customer_request', label: 'Pedido do cliente' },
  { value: 'other', label: 'Outro' },
]

export const CHARGE_STATUS = {
  paid: { label: 'Pago', variant: 'success' },
  partially_refunded: { label: 'Parcialmente reembolsado', variant: 'refund' },
  refunded: { label: 'Reembolsado', variant: 'refund' },
  failed: { label: 'Falhou', variant: 'danger' },
  pending: { label: 'Pendente', variant: 'warning' },
}

export const BILLING_REASON = {
  subscription_create: 'assinatura',
  subscription_cycle: 'renovação',
  subscription_update: 'alteração de plano',
  manual: 'fatura avulsa',
}

export const SUBSCRIPTION_STATUS = {
  active: { label: 'Ativa', variant: 'success' },
  trialing: { label: 'Em teste', variant: 'info' },
  past_due: { label: 'Atrasada', variant: 'danger' },
  unpaid: { label: 'Não paga', variant: 'danger' },
  canceled: { label: 'Cancelada', variant: 'neutral' },
  incomplete: { label: 'Incompleta', variant: 'warning' },
  incomplete_expired: { label: 'Expirada', variant: 'neutral' },
  lifetime: { label: 'Vitalícia', variant: 'success' },
}

export function cardLabel(card) {
  if (!card) return '—'
  if (card.type === 'card') return `${card.brand ? card.brand[0].toUpperCase() + card.brand.slice(1) : 'Cartão'} •••• ${card.last4 || '----'}`
  if (card.type === 'pix') return 'Pix'
  if (card.type === 'boleto') return 'Boleto'
  return card.type
}

export function chargeDescription(charge) {
  const invoice = charge.invoiceNumber ? `Fatura #${charge.invoiceNumber}` : charge.invoiceId ? 'Fatura' : 'Cobrança avulsa'
  const reason = BILLING_REASON[charge.billingReason]
  return reason ? `${invoice} · ${reason}` : invoice
}

/**
 * Validação do formulário de reembolso (mesmas regras da API).
 * @param form `{ reason, mode: 'full'|'partial', amountInput, note, confirmed }`
 * @param charge cobrança normalizada da API
 */
export function validateRefund(form, charge) {
  const available = Number(charge?.availableToRefund ?? (charge ? charge.amount - charge.amountRefunded : 0))
  const withinWithdrawal = Boolean(charge?.withdrawal?.eligible)
  const noteRequired = !withinWithdrawal || form.reason === 'other'
  const errors = {}

  if (!REFUND_REASONS.some((item) => item.value === form.reason)) errors.reason = 'Escolha o motivo.'

  let amount = available
  if (form.mode === 'partial') {
    amount = parseMoneyToCents(form.amountInput)
    if (amount == null || amount <= 0) errors.amount = 'Informe um valor válido.'
    else if (amount > available) errors.amount = `O valor máximo é ${formatCents(available)}.`
  }
  if (available <= 0) errors.amount = 'Esta cobrança já foi totalmente reembolsada.'
  if (noteRequired && !String(form.note || '').trim()) {
    errors.note = form.reason === 'other' ? 'Descreva o motivo.' : 'Obrigatória fora do prazo legal: justifique o reembolso.'
  }
  if (!form.confirmed) errors.confirmed = 'Confirme o reembolso.'

  return { valid: Object.keys(errors).length === 0, errors, amount: errors.amount ? null : amount, available, noteRequired, withinWithdrawal }
}

export function newRequestId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}
