import { flushPromises, mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import EmailBroadcastsView from '@/views/EmailBroadcastsView.vue'
import { useEmailBroadcastsStore } from '@/stores/emailBroadcasts'

vi.mock('@/stores/emailBroadcasts', () => ({ useEmailBroadcastsStore: vi.fn() }))
vi.mock('@/stores/auth', () => ({ useAuthStore: () => ({ user: { role: 'admin' } }) }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ error: vi.fn() }) }))

it('revisa a contagem e só dispara após a confirmação explícita', async () => {
  const store = reactive({
    config: {},
    audience: {},
    broadcasts: [],
    pagination: { total: 0, page: 1, pages: 1, limit: 20 },
    preview: null,
    fetchConfig: vi.fn(),
    fetchAudience: vi.fn(),
    fetchBroadcasts: vi.fn(),
    previewBroadcast: vi.fn(async () => {
      store.preview = {
        audience: { eligible: 2 },
        sample: { subject: 'Aviso da plataforma', html: '<p>Prévia</p>' },
      }
      return { ok: true, data: store.preview }
    }),
    createBroadcast: vi.fn(async () => ({ ok: true })),
  })
  vi.mocked(useEmailBroadcastsStore).mockReturnValue(store)
  const view = mount(EmailBroadcastsView, {
    attachTo: document.body,
    global: {
      stubs: { teleport: true, AppDataTable: true },
      directives: { 'phone-mask': {}, 'cpf-mask': {}, 'cnpj-mask': {} },
    },
  })
  const button = (text) => view.findAll('button').find((item) => item.text().trim() === text)

  try {
    await view.get('input[name="notice-title"]').setValue('Aviso da plataforma')
    await view.get('#notice-content').setValue('Temos uma novidade no Agenda.')

    button('Prévia e contagem').element.click()
    await flushPromises()
    expect(view.get('[role="dialog"]').text()).toContain('Prévia do comunicado')
    expect(store.createBroadcast).not.toHaveBeenCalled()
    button('Fechar').element.click()
    await flushPromises()

    button('Revisar envio').element.click()
    await flushPromises()
    expect(view.get('[role="dialog"]').text()).toContain('Confirmar o disparo')
    expect(view.get('[role="dialog"]').text()).toContain('2 destinatários')
    expect(store.createBroadcast).not.toHaveBeenCalled()

    button('Confirmar e enviar').element.click()
    await flushPromises()
    expect(store.createBroadcast).toHaveBeenCalledExactlyOnceWith({
      nature: 'operational',
      title: 'Aviso da plataforma',
      content: 'Temos uma novidade no Agenda.',
      audience: { kind: 'all' },
    })
    expect(view.find('[role="dialog"]').exists()).toBe(false)
  } finally {
    view.unmount()
  }
})
