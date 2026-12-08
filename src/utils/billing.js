// Rótulos e formatação do back-office de assinaturas (V2). Valores em centavos.
export const brl = (cents) => ((Number(cents) || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export const dateTime = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })
}

const DELINQUENCY = {
  recovering: { label: 'Em recuperação', variant: 'warning' },
  delinquent: { label: 'Inadimplente', variant: 'danger' },
  regularized: { label: 'Regularizada', variant: 'success' },
  recovered: { label: 'Recuperada', variant: 'success' },
  none: { label: 'Em dia', variant: 'neutral' },
}
export const delinquencyBadge = (state) => DELINQUENCY[state] || DELINQUENCY.none

const WEBHOOK = {
  received: { label: 'Na fila', variant: 'info' },
  processing: { label: 'Processando', variant: 'info' },
  processed: { label: 'Processado', variant: 'success' },
  failed: { label: 'Falhou (nova tentativa agendada)', variant: 'warning' },
  dead: { label: 'Na fila de falhas (DLQ)', variant: 'danger' },
  skipped: { label: 'Descartado', variant: 'neutral' },
}
export const webhookBadge = (status) => WEBHOOK[status] || { label: status || '—', variant: 'neutral' }

const OPERATION = {
  pending: { label: 'Pendente — ainda não confirmada pela Stripe', variant: 'warning' },
  in_flight: { label: 'Em andamento', variant: 'info' },
  succeeded: { label: 'Concluída', variant: 'success' },
  failed_permanent: { label: 'Falhou', variant: 'danger' },
  abandoned: { label: 'Abandonada', variant: 'danger' },
}
/** Uma operação só é "concluída" quando a Stripe confirmou. */
export const operationBadge = (status) => OPERATION[status] || { label: status || '—', variant: 'neutral' }

const SYNC = {
  synced: { label: 'Sincronizado com a Stripe', variant: 'success' },
  pending: { label: 'Sincronização pendente', variant: 'warning' },
  failed: { label: 'Falha na sincronização', variant: 'danger' },
  not_configured: { label: 'Sem preço na Stripe', variant: 'neutral' },
}
export const syncBadge = (status) => SYNC[status] || SYNC.not_configured

const DISPUTE = {
  open: { label: 'Em disputa', variant: 'danger' },
  won: { label: 'Ganha', variant: 'success' },
  lost: { label: 'Perdida', variant: 'danger' },
  closed: { label: 'Encerrada', variant: 'neutral' },
}
export const disputeBadge = (outcome) => DISPUTE[outcome] || { label: outcome || '—', variant: 'neutral' }

const SEVERITY = { error: 'danger', warning: 'warning', success: 'success', info: 'neutral' }
export const severityVariant = (severity) => SEVERITY[severity] || 'neutral'

const STRIPE_STATE = {
  ok: { label: 'Stripe operando normalmente', tone: 'success' },
  degraded: { label: 'Stripe com instabilidade', tone: 'warning' },
  down: { label: 'Stripe instável — operações ficam pendentes e são concluídas sozinhas', tone: 'error' },
}
export const stripeHealth = (state) => STRIPE_STATE[state] || STRIPE_STATE.ok

/** Mensagem para o resultado de uma ação: 202 = registrada, mas NÃO confirmada. */
export function actionFeedback(response) {
  const pending = response?.status === 202 || response?.data?.status === 'pending'
  return { pending, message: response?.data?.message || (pending ? 'Solicitação registrada. Ainda não foi confirmada pela Stripe.' : 'Ação concluída.') }
}

/** Valida a edição de preço antes de enviar (a API valida de novo). */
export function validatePlanPrice(reais) {
  const cents = Math.round(Number(String(reais).replace(',', '.')) * 100)
  if (!Number.isFinite(cents) || cents < 100) return { ok: false, error: 'O valor mínimo é R$ 1,00.' }
  if (cents > 10_000_000) return { ok: false, error: 'Valor acima do permitido.' }
  return { ok: true, cents }
}

/** Convite: sem cartão só faz sentido com dias de teste. */
export function validateInviteTerms({ trialDays, cardRequired }) {
  const days = Number(trialDays)
  if (!Number.isInteger(days) || days < 0 || days > 90) return { ok: false, field: 'trialDays', error: 'Informe de 0 a 90 dias de teste.' }
  if (cardRequired === false && days < 1) return { ok: false, field: 'cardRequired', error: 'Para liberar o uso sem cartão, informe os dias de teste.' }
  return { ok: true }
}

export const inviteTermsLabel = ({ cardRequired, trialDays }) => {
  if (cardRequired === false) return `Pode aceitar o convite e usar o serviço sem cartão (${trialDays} dias de teste)`
  return trialDays > 0 ? `Precisa cadastrar um cartão (${trialDays} dias de teste)` : 'Precisa cadastrar um cartão'
}

/** Só envia o que mudou: a API ignora o resto e não recria Price à toa. */
export function buildPlanPatch(plan, f) {
  const patch = {}
  if (f.title !== plan.title) patch.title = f.title
  if (f.description !== plan.description) patch.description = f.description
  if (f.active !== plan.active) patch.active = f.active
  if (f.price !== '') {
    const parsed = validatePlanPrice(f.price)
    if (parsed.ok && parsed.cents !== plan.monthlyAmount) patch.monthlyAmount = parsed.cents
  }
  const limits = {}
  if (f.maxDoctors !== plan.limits?.maxDoctors) limits.maxDoctors = f.maxDoctors
  if (f.includedDoctors !== plan.limits?.includedDoctors) limits.includedDoctors = f.includedDoctors
  if (Object.keys(limits).length) patch.limits = limits
  if (f.note && Object.keys(patch).length) patch.note = f.note
  return patch
}


/** Forma de pagamento espelhada da Stripe: cartão (bandeira + final), Pix ou ainda não cadastrada. */
export function paymentMethodLabel(card) {
  if (!card) return 'Não cadastrada'
  if (card.brand === 'pix') return 'Pix'
  const brand = card.brand ? card.brand[0].toUpperCase() + card.brand.slice(1) : 'Cartão'
  return card.last4 ? `${brand} •••• ${card.last4}` : brand
}
