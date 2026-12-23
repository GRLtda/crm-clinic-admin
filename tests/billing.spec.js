import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import {
  actionFeedback, brl, buildPlanPatch, delinquencyBadge, inviteTermsLabel, operationBadge, stripeHealth,
  syncBadge, validateInviteTerms, validatePlanPrice, webhookBadge,
} from '@/utils/billing'

const mocks = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn(), toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() } }))
vi.mock('@/utils/api', () => ({ default: { get: mocks.get, post: mocks.post, patch: mocks.patch } }))
vi.mock('vue-toastification', () => ({ useToast: () => mocks.toast }))

import { useBillingStore } from '@/stores/billing'
import ClinicBillingTimeline from '@/components/pages/billing/ClinicBillingTimeline.vue'

beforeEach(() => {
  setActivePinia(createPinia())
  Object.values(mocks).forEach((m) => typeof m.mockReset === 'function' && m.mockReset())
  Object.values(mocks.toast).forEach((m) => m.mockReset())
})

describe('formatação e rótulos', () => {
  it('valores em centavos viram reais', () => {
    expect(brl(9990).replace(/\s/g, ' ')).toBe('R$ 99,90')
    expect(brl(null).replace(/\s/g, ' ')).toBe('R$ 0,00')
  })
  it('operação pendente nunca aparece como concluída', () => {
    expect(operationBadge('pending').label).toMatch(/ainda não confirmada/i)
    expect(operationBadge('pending').variant).toBe('warning')
    expect(operationBadge('succeeded').label).toBe('Concluída')
  })
  it('estados de inadimplência, webhook e sincronização têm rótulo em português', () => {
    expect(delinquencyBadge('delinquent').label).toBe('Inadimplente')
    expect(delinquencyBadge('???').label).toBe('Em dia')
    expect(webhookBadge('dead').label).toMatch(/DLQ/)
    expect(syncBadge('pending').variant).toBe('warning')
  })
  it('Stripe instável traz a explicação de que as operações serão concluídas sozinhas', () => {
    expect(stripeHealth('down').label).toMatch(/instável/i)
    expect(stripeHealth('ok').tone).toBe('success')
  })
})

describe('resultado de ações (202 = pendente)', () => {
  it('202 ou status pending é "pendente", com mensagem de que não foi confirmada', () => {
    expect(actionFeedback({ status: 202, data: { status: 'pending', message: 'A plataforma está instável.' } })).toEqual({ pending: true, message: 'A plataforma está instável.' })
    expect(actionFeedback({ status: 200, data: { status: 'pending' } }).pending).toBe(true)
    expect(actionFeedback({ status: 200, data: { status: 'succeeded', message: 'Feito.' } })).toEqual({ pending: false, message: 'Feito.' })
  })
})

describe('validação de preço e convite', () => {
  it('valor do plano', () => {
    expect(validatePlanPrice('99,90')).toEqual({ ok: true, cents: 9990 })
    expect(validatePlanPrice('0,50').ok).toBe(false)
    expect(validatePlanPrice('abc').ok).toBe(false)
    expect(validatePlanPrice('999999').ok).toBe(false)
  })
  it('sem cartão exige dias de teste', () => {
    expect(validateInviteTerms({ trialDays: 0, cardRequired: false }).ok).toBe(false)
    expect(validateInviteTerms({ trialDays: 7, cardRequired: false }).ok).toBe(true)
    expect(validateInviteTerms({ trialDays: 0, cardRequired: true }).ok).toBe(true)
    expect(validateInviteTerms({ trialDays: 200, cardRequired: true }).ok).toBe(false)
  })
  it('textos do convite', () => {
    expect(inviteTermsLabel({ cardRequired: true, trialDays: 14 })).toBe('Precisa cadastrar um cartão (14 dias de teste)')
    expect(inviteTermsLabel({ cardRequired: false, trialDays: 7 })).toMatch(/sem cartão/)
  })
})

describe('edição de plano', () => {
  const plan = { title: 'Básico', description: 'Plano básico', monthlyAmount: 9990, active: true, limits: { maxDoctors: 1, includedDoctors: 1 } }
  const form = (over = {}) => ({ title: 'Básico', description: 'Plano básico', price: '99,90', maxDoctors: 1, includedDoctors: 1, active: true, note: '', ...over })
  it('nada alterado = patch vazio (não recria Price)', () => {
    expect(buildPlanPatch(plan, form())).toEqual({})
  })
  it('só envia o que mudou', () => {
    expect(buildPlanPatch(plan, form({ price: '129,90', note: 'Reajuste' }))).toEqual({ monthlyAmount: 12990, note: 'Reajuste' })
    expect(buildPlanPatch(plan, form({ maxDoctors: 3, includedDoctors: 3 }))).toEqual({ limits: { maxDoctors: 3, includedDoctors: 3 } })
  })
})

describe('store do faturamento', () => {
  it('lista paginada guarda linhas, página e filtros', async () => {
    const store = useBillingStore()
    mocks.get.mockResolvedValue({ data: { items: [{ eventId: 'evt_1' }], pagination: { page: 2, pages: 3, total: 41 } } })
    store.webhooks.filters.status = 'dead'
    await store.webhooks.fetch(2)
    expect(mocks.get).toHaveBeenCalledWith('/subscriptions/webhooks', { params: { page: 2, status: 'dead' } })
    expect(store.webhooks.rows).toHaveLength(1)
    expect(store.webhooks.page.pages).toBe(3)
  })
  it('erro de carregamento fica visível, sem quebrar', async () => {
    const store = useBillingStore()
    mocks.get.mockRejectedValue({ response: { data: { message: 'Falhou.' } } })
    await store.refunds.fetch(1)
    expect(store.refunds.error).toBe('Falhou.')
    expect(store.refunds.loading).toBe(false)
  })
  it('ação pendente mostra AVISO, nunca sucesso', async () => {
    const store = useBillingStore()
    mocks.post.mockResolvedValue({ status: 202, data: { status: 'pending', message: 'Registrada, ainda não confirmada.' } })
    mocks.get.mockResolvedValue({ data: { items: [], pagination: { page: 1, pages: 1, total: 0 } } })
    const result = await store.retryOperations()
    expect(result.pending).toBe(true)
    expect(mocks.toast.warning).toHaveBeenCalledWith('Registrada, ainda não confirmada.')
    expect(mocks.toast.success).not.toHaveBeenCalled()
  })
  it('ação concluída mostra sucesso e recarrega a lista', async () => {
    const store = useBillingStore()
    mocks.post.mockResolvedValue({ status: 200, data: { requeued: true, message: 'Evento recolocado na fila.' } })
    mocks.get.mockResolvedValue({ data: { items: [], pagination: { page: 1, pages: 1, total: 0 } } })
    await store.requeueWebhook('evt_9')
    expect(mocks.post).toHaveBeenCalledWith('/subscriptions/webhooks/evt_9/requeue')
    expect(mocks.toast.success).toHaveBeenCalled()
    expect(mocks.get).toHaveBeenCalled()
  })
  it('falha na ação mostra a mensagem da API', async () => {
    const store = useBillingStore()
    mocks.post.mockRejectedValue({ response: { data: { message: 'Apenas super admin.' } } })
    const result = await store.dismissWebhook('evt_1', 'ok ok ok')
    expect(result.ok).toBe(false)
    expect(mocks.toast.error).toHaveBeenCalledWith('Apenas super admin.')
  })
  it('editar plano chama a rota certa e recarrega os planos', async () => {
    const store = useBillingStore()
    mocks.patch.mockResolvedValue({ status: 200, data: { stripeSync: 'synced', message: 'Plano atualizado e sincronizado com a Stripe.' } })
    mocks.get.mockResolvedValue({ data: { plans: [{ key: 'basic' }] } })
    await store.updatePlan('basic', { monthlyAmount: 12990 })
    expect(mocks.patch).toHaveBeenCalledWith('/subscriptions/plans/basic', { monthlyAmount: 12990 })
    expect(store.plans).toHaveLength(1)
  })
})

describe('histórico de cobrança (simples x técnico)', () => {
  const rows = [{ id: '1', kind: 'payment_confirmed', title: 'Pagamento confirmado.', severity: 'success', status: 'completed', occurredAt: '2026-12-05T17:22:00Z', receivedAt: '2026-12-05T17:22:05Z', technical: { stripeEventId: 'evt_1', objectIds: { invoiceId: 'in_1' } } }]
  it('o nível simples não mostra ids; o técnico mostra', async () => {
    mocks.get.mockImplementation((url, { params }) => Promise.resolve({ data: { items: params.level === 'technical' ? rows : rows.map(({ technical, ...r }) => r), pagination: { page: 1, pages: 1, total: 1 } } }))
    const wrapper = mount(ClinicBillingTimeline, { props: { clinicId: 'c1' }, global: { plugins: [createPinia()] } })
    await flushPromises()
    expect(wrapper.text()).toContain('Pagamento confirmado.')
    expect(wrapper.text()).not.toContain('evt_1')
    const technical = wrapper.findAll('button').find((b) => b.text() === 'Técnico')
    await technical.trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('evt_1')
    expect(wrapper.text()).toContain('in_1')
  })
  it('operação futura aparece como "Aguardando", nunca como concluída', async () => {
    mocks.get.mockResolvedValue({ data: { items: [{ id: '2', title: 'Troca de plano agendada.', severity: 'info', status: 'pending', occurredAt: '2026-12-20T10:00:00Z' }], pagination: { page: 1, pages: 1, total: 1 } } })
    const wrapper = mount(ClinicBillingTimeline, { props: { clinicId: 'c1' }, global: { plugins: [createPinia()] } })
    await flushPromises()
    expect(wrapper.text()).toContain('Aguardando')
  })
})

describe('paymentMethodLabel', () => {
  it('mostra cartão, Pix e ausência', async () => {
    const { paymentMethodLabel } = await import('../src/utils/billing.js')
    expect(paymentMethodLabel({ brand: 'visa', last4: '4242' })).toBe('Visa •••• 4242')
    expect(paymentMethodLabel({ brand: 'pix', last4: null })).toBe('Pix')
    expect(paymentMethodLabel(null)).toBe('Não cadastrada')
  })
})
