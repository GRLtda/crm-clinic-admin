import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import LeadsView from '@/views/LeadsView.vue'
import ConversationsView from '@/views/ConversationsView.vue'
import ProtocolsView from '@/views/ProtocolsView.vue'
import { conversationStatus, formatPhone, matches } from '@/utils/operation'

const { api, toast } = vi.hoisted(() => ({ api: { get: vi.fn(), post: vi.fn(), patch: vi.fn() }, toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@/utils/api', () => ({ default: api }))
vi.mock('vue-toastification', () => ({ useToast: () => toast }))

const NOW = new Date().toISOString()
const OLD = new Date(Date.now() - 30 * 60_000).toISOString()
const lead = (over) => ({ _id: 'l1', name: 'Dra. Ana', phone: '551100000001', stage: 'talking', temperature: 'warm', stageChangedAt: NOW, history: [{ from: null, to: 'talking', by: 'Sistema', at: NOW }], source: 'whatsapp', conversation: { agent: 'sofia', mode: 'AUTO' }, ...over })
const talk = (over) => ({ id: 'c1', phone: '551100000001', name: 'Ana', agent: 'sofia', mode: 'AUTO', waiting_since: null, last_inbound_at: NOW, last_reply_at: NOW, transfers: 0, leadId: 'l1', leadName: 'Dra. Ana', ...over })
const payload = () => ({
  whatsappAvailable: true, paused: false, truncated: false, agents: ['helena', 'sofia', 'lucas'],
  leads: [lead(), lead({ _id: 'l2', name: 'Dr. Beto', phone: '551100000002', stage: 'trial', accountStage: 'trial', conversation: { agent: 'lucas', mode: 'AUTO' } }), lead({ _id: 'l3', name: 'Clínica Céu', phone: '551100000003', stage: 'signed', conversation: null })],
  conversations: [talk(), talk({ id: 'c2', phone: '551100000009', name: 'Caio', agent: 'helena', waiting_since: OLD, leadId: null, leadName: null })],
  handoffs: [{ protocol: '1001', phone: '551100000001', reason: 'billing', area: 'financeiro', priority: 'alta', summary: 'Dúvida', status: 'OPEN', assumed_name: null, created_at: OLD, leadId: 'l1', leadName: 'Dra. Ana' }],
})
async function open(view, { role = 'admin', path = '/operation/leads' } = {}) {
  useAuthStore().user = { role }
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/operation/leads', name: 'leads', component: { template: '<i/>' } }] })
  router.push(path); await router.isReady()
  const wrapper = mount(view, { global: { plugins: [router], stubs: { teleport: true, transition: false } }, attachTo: document.body })
  await flushPromises()
  return wrapper
}
const column = (w, stage) => w.find(`[data-stage="${stage}"]`)
const drag = async (w, from, to) => {
  await column(w, from).find('.lead-card').trigger('dragstart'); await column(w, to).trigger('dragover')
  await column(w, to).trigger('drop'); await flushPromises()
}

beforeEach(() => { setActivePinia(createPinia()); document.body.innerHTML = ''; vi.clearAllMocks(); api.get.mockImplementation(async () => ({ data: payload() })); api.patch.mockResolvedValue({ data: {} }); api.post.mockResolvedValue({ data: {} }) })

describe('Leads', () => {
  it('separa por etapa, soma e filtra por responsável', async () => {
    const w = await open(LeadsView)
    expect(column(w, 'talking').text()).toContain('Dra. Ana')
    expect(w.findAll('.totals dd').map((d) => d.text())).toEqual(['2', '1', '1', '1'])
    await w.find('select[aria-label="Responsável"]').setValue('lucas')
    expect(w.findAll('.lead-card')).toHaveLength(1)
  })
  it('arrastar move; etapa automática recusa; perdido pede motivo', async () => {
    const w = await open(LeadsView)
    await drag(w, 'talking', 'ready')
    expect(api.patch).toHaveBeenCalledWith('/operation/leads/l1', { stage: 'ready' })
    api.patch.mockClear()
    await drag(w, 'talking', 'signed'); await drag(w, 'talking', 'lost')
    expect(api.patch).not.toHaveBeenCalled()
    await w.find('form').trigger('submit'); expect(w.find('#lead-lostReason-error').text()).toContain('Diga por que')
    await w.find('[name="lostReason"]').setValue('Sem interesse'); await w.find('form').trigger('submit'); await flushPromises()
    expect(api.patch).toHaveBeenCalledWith('/operation/leads/l1', { stage: 'lost', lostReason: 'Sem interesse' })
  })
  it('telefone repetido mostra o lead que já existe', async () => {
    api.post.mockRejectedValue({ response: { data: { message: 'Este telefone já é do lead Dra. Ana.', leadId: 'l1', fields: { phone: 'Este telefone já é do lead Dra. Ana.' } } } })
    const w = await open(LeadsView)
    await w.find('button.pri').trigger('click')
    const [name, phone] = w.findAll('form input'); await name.setValue('Ana'); await phone.setValue('11900000001')
    await w.find('form').trigger('submit'); await flushPromises()
    expect(w.find('#lead-phone-error').text()).toContain('já é do lead')
    await w.findAll('button').find((b) => b.text() === 'Abrir lead').trigger('click')
    expect(w.find('form').text()).toContain('Sofia')
  })
  it('erro aparece no campo, some ao editar, e falha geral diz o motivo', async () => {
    const w = await open(LeadsView)
    await w.find('button.pri').trigger('click'); await w.find('form').trigger('submit')
    expect(w.find('#lead-name-error').exists() && w.find('#lead-phone-error').exists()).toBe(true); expect(api.post).not.toHaveBeenCalled()
    const [name, phone] = w.findAll('form input'); await name.setValue('Ana'); await phone.setValue('11900000001')
    expect(w.find('.ad-field-error').exists()).toBe(false)
    api.post.mockRejectedValue(new Error('x')); await w.find('form').trigger('submit'); await flushPromises()
    expect(w.text()).toContain('O lead não foi salvo porque a conexão'); expect(name.element.value).toBe('Ana')
  })
  it('suporte só lê e o link abre o lead', async () => {
    const w = await open(LeadsView, { role: 'suporte', path: '/operation/leads?lead=l2' })
    expect(w.find('button.pri').exists()).toBe(false)
    expect(w.find('fieldset').attributes('disabled')).toBeDefined()
    expect(w.find('[name="stage"]').findAll('option').map((o) => o.text())).toEqual(['Em teste', 'Perdido'])
  })
})

describe('Atendimentos e Protocolos', () => {
  it('conversa parada vem primeiro', async () => {
    const text = (await open(ConversationsView)).text()
    expect(text.indexOf('Caio')).toBeLessThan(text.indexOf('Dra. Ana')); expect(text).toContain('Parada')
  })
  it('protocolo mostra assunto e quem assumiu', async () => {
    const text = (await open(ProtocolsView)).text()
    for (const part of ['1001', 'Cobrança', 'Ninguém ainda', 'Prioridade alta']) expect(text).toContain(part)
  })
  it('avisa quando o WhatsApp não responde ou a API cai', async () => {
    api.get.mockResolvedValueOnce({ data: { ...payload(), whatsappAvailable: false, conversations: [] } })
    expect((await open(ConversationsView)).text()).toContain('WhatsApp fora do alcance')
    api.get.mockRejectedValueOnce(new Error('x'))
    expect((await open(ConversationsView)).text()).toContain('Não foi possível atualizar')
  })
  it('regras: parada em 10 min, telefone e busca', () => {
    expect(conversationStatus({ mode: 'HUMAN', waiting_since: null }).value).toBe('human')
    expect(conversationStatus({ mode: 'AUTO', waiting_since: NOW }).value).toBe('waiting')
    expect(formatPhone('551187654321')).toBe('(11) 98765-4321'); expect(formatPhone('551132654321')).toBe('(11) 3265-4321')
    expect(matches('ceu', ['Céu'])).toBe(true); expect(matches('98765', ['x'], '551187654321')).toBe(true); expect(matches('zz', ['x'], '1')).toBe(false)
  })
})
