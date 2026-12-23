import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import WhatsappClinicsView from '@/views/WhatsappClinicsView.vue'
import { formatPhone, timeAgo, statusBadge, statusHeadline, whatsappError } from '@/utils/whatsappClinics'
import { NAV_SECTIONS, isLinkActive } from '@/config/navigation'

const mocks = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/utils/api', () => ({ default: { get: mocks.get } }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))

const NOW = new Date('2026-12-15T15:00:00Z').getTime()
const iso = (minutesAgo) => new Date(NOW - minutesAgo * 60000).toISOString()

const list = {
  summary: { total: 2, active: 1, pending: 0, disconnected: 1, suspended: 0, sendingPaused: 1 },
  windowDays: 7,
  pagination: { page: 1, pages: 1, total: 2 },
  items: [
    {
      clinicId: 'b', clinicName: 'Beta Estética', status: 'DISCONNECTED', phoneNumber: '5521977776666',
      accountName: 'Beta Oficial', connectedAt: iso(500), lastDisconnectedAt: iso(10), lastSyncedAt: iso(1),
      sendingPaused: true, failures: 3, waitingReconnection: 2, lastFailureAt: iso(2),
    },
    {
      clinicId: 'a', clinicName: 'Alfa Odonto', status: 'ACTIVE', phoneNumber: '5511988887777',
      accountName: 'Alfa Atendimento', connectedAt: iso(30), lastDisconnectedAt: iso(120), lastSyncedAt: iso(1),
      sendingPaused: false, failures: 0, waitingReconnection: 0, lastFailureAt: null,
    },
  ],
}

const detail = {
  clinic: { id: 'b', name: 'Beta Estética' },
  configured: true,
  connection: {
    status: 'DISCONNECTED', phoneNumber: '5521977776666', accountName: 'Beta Oficial', profileName: null,
    verifiedName: 'Beta Oficial', isBusiness: true, about: null, connectedAt: iso(500), lastDisconnectedAt: iso(10),
    lastSyncedAt: iso(1), createdAt: iso(9000), updatedAt: iso(10),
  },
  debug: {
    provider: 'whatszu', instanceId: 'inst-beta', instanceName: 'Instância Beta', jid: null, lastQrAt: null,
    pairingCodePending: false, lastWebhookAt: iso(10), lastWebhookEvent: 'instance.disconnected',
    sending: { paused: true, pausedUntil: new Date(NOW + 3600000).toISOString(), pauseReason: 'Limite de envios', rateLimitPerMinute: null, minDelayMs: null, maxDelayMs: null },
    disconnectEpisode: null, incident: null,
  },
  messages: { windowDays: 7, total: 4, delivered: 1, pending: 0, waitingReconnection: 2, failed: 1, cancelled: 0 },
  errors: [{ kind: 'message', at: iso(2), code: 'ERROR_WHATSAPP', detail: 'Aparelho offline', context: 'APPOINTMENT_1_DAY_BEFORE', recipient: '••••1234' }],
  timeline: [{ event: 'instance.disconnected', at: iso(10), reason: 'logged_out', processed: true, processingError: null }],
}

function mountView() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }, { path: '/clinics/:id', name: 'clinic-detail', component: { template: '<div />' } }],
  })
  return mount(WhatsappClinicsView, { global: { plugins: [router] }, attachTo: document.body })
}

beforeEach(() => {
  setActivePinia(createPinia())
  document.body.innerHTML = ''
  mocks.get.mockReset()
  mocks.get.mockImplementation((url) => Promise.resolve({ data: url === '/whatsapp/clinics' ? list : detail }))
})

describe('utilitários do WhatsApp das clínicas', () => {
  it('formata telefone, tempo decorrido e status', () => {
    expect(formatPhone('5511988887777')).toBe('+55 11 98888-7777')
    expect(formatPhone(null)).toBe('—')
    expect(timeAgo(iso(10), NOW)).toBe('há 10 min')
    expect(timeAgo(iso(60 * 50), NOW)).toBe('há 2 dias')
    expect(timeAgo(null, NOW)).toBe('')
    expect(statusBadge('ACTIVE')).toEqual({ variant: 'success', label: 'Conectado' })
    expect(statusBadge(undefined).label).toBe('Não configurado')
  })

  it('a frase do status diz desde quando está conectado ou desconectado', () => {
    expect(statusHeadline({ status: 'ACTIVE', connectedAt: iso(30) })).toMatch(/^Conectado desde /)
    expect(statusHeadline({ status: 'DISCONNECTED', lastDisconnectedAt: iso(10) })).toMatch(/^Desconectado desde /)
    expect(statusHeadline(null)).toMatch(/ainda não configurou/)
  })

  it('erro de carregamento nunca mostra termo técnico', () => {
    expect(whatsappError(new Error('Network Error'))).not.toMatch(/network|error|500/i)
    expect(whatsappError({ response: { data: { message: 'Filtro de WhatsApp inválido.' } } })).toBe('Filtro de WhatsApp inválido.')
  })

  it('o link da sidebar existe e não ativa junto com o WhatsApp da plataforma', () => {
    const links = NAV_SECTIONS.flatMap((section) => section.links).flatMap((link) => link.children || [link])
    const clinics = links.find((link) => link.to === '/whatsapp-clinicas')
    const platform = links.find((link) => link.to === '/whatsapp')
    expect(clinics.text).toBe('WhatsApp das clínicas')
    expect(platform.text).toBe('WhatsApp da plataforma')
    expect(isLinkActive(clinics, '/whatsapp-clinicas')).toBe(true)
    expect(isLinkActive(platform, '/whatsapp-clinicas')).toBe(false)
  })
})

describe('tela WhatsApp das clínicas', () => {
  it('mostra o resumo e cada clínica com status, conta, número, conexão, queda e falhas', async () => {
    const wrapper = mountView()
    await flushPromises()
    const text = wrapper.text()
    expect(mocks.get).toHaveBeenCalledWith('/whatsapp/clinics', { params: { page: 1, limit: 20, search: '' } })
    expect(text).toContain('Desconectado')
    expect(text).toContain('Beta Estética')
    expect(text).toContain('Beta Oficial')
    expect(text).toContain('+55 21 97777-6666')
    expect(text).toContain('Envio pausado')
    expect(text).toContain('2 aguardando reconexão')
    expect(wrapper.findAll('tbody tr')).toHaveLength(2)
    expect(wrapper.findAll('.kpi-value').map((el) => el.text())).toEqual(['1', '1', '0', '1'])
  })

  it('mostra erro com "Tentar de novo" e reconsulta ao clicar', async () => {
    mocks.get.mockRejectedValueOnce({ response: { data: { message: 'O serviço está indisponível agora.' } } })
    const wrapper = mountView()
    await flushPromises()
    expect(wrapper.text()).toContain('O serviço está indisponível agora.')
    await wrapper.findAll('button').find((b) => b.text().includes('Tentar de novo')).trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Alfa Odonto')
  })

  it('abrir uma clínica mostra os últimos erros, o histórico e o ID da instância', async () => {
    const wrapper = mountView()
    await flushPromises()
    await wrapper.findAll('tbody tr')[0].trigger('click')
    await flushPromises()
    expect(mocks.get).toHaveBeenCalledWith('/whatsapp/clinics/b')
    const drawer = document.body.textContent
    expect(drawer).toContain('Últimos erros')
    expect(drawer).toContain('Aparelho offline')
    expect(drawer).toContain('Recusada pelo WhatsApp')
    expect(drawer).toContain('Desconectou')
    expect(drawer).toContain('inst-beta')
    expect(drawer).toContain('Os envios desta clínica estão pausados.')
    expect(drawer).toContain('WhatsApp Business')
    wrapper.unmount()
  })
})
