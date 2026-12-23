import { afterEach, expect, it, vi } from 'vitest'

vi.mock('@/stores/auth', () => ({ useAuthStore: () => ({ user: { role: 'admin' } }) }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))

afterEach(() => vi.unstubAllEnvs())

it.each([
  'https://api.agendadoutor.com/admin',
  'https://api-dev.agendadoutor.com/admin/',
])('monta as URLs dos dois módulos com a base %s', async (baseURL) => {
  vi.resetModules()
  vi.stubEnv('VITE_API_BASE_URL', baseURL)
  const { createPinia } = await import('pinia')
  const { default: api } = await import('@/utils/api')
  const { useEmailsStore } = await import('@/stores/emails')
  const { useEmailBroadcastsStore } = await import('@/stores/emailBroadcasts')

  const requests = []
  api.defaults.adapter = async (config) => {
    const url = new URL(api.getUri(config))
    requests.push(`${config.method} ${url.origin}${url.pathname}`)
    const data = url.pathname.endsWith('/emails/catalog') ? [] : { items: [], pagination: { page: 1, pages: 1, total: 0 } }
    return { data, status: 200, headers: {}, config }
  }

  const pinia = createPinia()
  const emails = useEmailsStore(pinia)
  const broadcasts = useEmailBroadcastsStore(pinia)
  await emails.fetchCatalog()
  await emails.toggleType('platform-notice', false)
  await emails.fetchPreview('platform-notice')
  await emails.sendTest('platform-notice', 'qa@example.test')
  await broadcasts.fetchConfig()
  await broadcasts.fetchAudience()
  await broadcasts.fetchBroadcasts()
  await broadcasts.previewBroadcast({})
  await broadcasts.createBroadcast({})
  await broadcasts.fetchDetail('test-id')
  await broadcasts.fetchRecipients('test-id')
  await broadcasts.control('test-id', 'pause')
  await broadcasts.control('test-id', 'resume')
  await broadcasts.control('test-id', 'cancel')

  const adminBase = baseURL.replace(/\/$/, '').replace(/\/admin$/, '/v2/admin')
  expect(requests).toEqual([
    `get ${adminBase}/emails/catalog`,
    `put ${adminBase}/emails/catalog/platform-notice`,
    `get ${adminBase}/emails/preview/platform-notice`,
    `post ${adminBase}/emails/test-send/platform-notice`,
    `get ${adminBase}/email-broadcasts/config`,
    `get ${adminBase}/email-broadcasts/audience`,
    `get ${adminBase}/email-broadcasts`,
    `post ${adminBase}/email-broadcasts/preview`,
    `post ${adminBase}/email-broadcasts`,
    `get ${adminBase}/email-broadcasts/test-id`,
    `get ${adminBase}/email-broadcasts/test-id/recipients`,
    `post ${adminBase}/email-broadcasts/test-id/pause`,
    `post ${adminBase}/email-broadcasts/test-id/resume`,
    `post ${adminBase}/email-broadcasts/test-id/cancel`,
  ])
})
