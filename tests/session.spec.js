import { beforeEach, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import axios from 'axios'
import api from '@/utils/api'
import { useAuthStore } from '@/stores/auth'

const mocks = vi.hoisted(() => ({ push: vi.fn(), error: vi.fn() }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: mocks.push }) }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ success: vi.fn(), warning: vi.fn(), info: vi.fn(), error: mocks.error }) }))

const fail = (config, status) => { throw new axios.AxiosError('x', 'ERR', config, {}, { status, data: {}, config }) }
let store
beforeEach(() => {
  vi.restoreAllMocks(); mocks.push.mockReset(); mocks.error.mockReset()
  localStorage.clear()
  localStorage.setItem('admin_user', JSON.stringify({ name: 'Ana', role: 'admin' }))
  setActivePinia(createPinia())
  store = useAuthStore()
})

it('chamadas simultâneas com acesso vencido renovam uma vez só e são refeitas', async () => {
  const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: {} })
  const seen = []
  const adapter = async (config) => {
    seen.push(config)
    return config._retry ? { data: 'ok', status: 200, headers: {}, config } : fail(config, 401)
  }
  const both = await Promise.all([api.get('/a', { adapter }), api.get('/b', { adapter })])
  expect(both.map((r) => r.data)).toEqual(['ok', 'ok'])
  expect(post).toHaveBeenCalledTimes(1)
  expect(seen.every((c) => c.withCredentials && c.headers['X-Auth-Mode'] === 'cookie' && !c.headers.Authorization)).toBe(true)
})

it('renovação recusada volta ao login; sistema fora mantém a sessão', async () => {
  const adapter = async (config) => fail(config, 401)
  const post = vi.spyOn(axios, 'post').mockRejectedValueOnce(new Error('rede'))
  await expect(api.get('/a', { adapter })).rejects.toBeDefined()
  expect(store.isAuthenticated).toBe(true)
  post.mockRejectedValueOnce({ response: { status: 401 } })
  await expect(api.get('/a', { adapter })).rejects.toBeDefined()
  expect(store.isAuthenticated).toBe(false)
  expect(mocks.push).toHaveBeenCalledWith('/login')
})

it('token antigo do navegador é trocado pelo cookie e apagado', async () => {
  localStorage.setItem('admin_token', 'velho')
  localStorage.setItem('admin_refresh_token', 'antigo')
  const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: {} })
  expect(await store.refreshTokenAction()).toBe('ok')
  expect(post.mock.calls[0][1]).toEqual({ refreshToken: 'antigo' })
  expect(localStorage.getItem('admin_token')).toBeNull()
  expect(localStorage.getItem('admin_refresh_token')).toBeNull()
})

it('sair só limpa a tela quando o servidor encerra a sessão', async () => {
  const post = vi.spyOn(axios, 'post').mockRejectedValueOnce(new Error('rede'))
  await store.logout()
  expect(store.isAuthenticated).toBe(true)
  expect(mocks.error).toHaveBeenCalled()
  post.mockResolvedValueOnce({ data: {} })
  await store.logout()
  expect(store.isAuthenticated).toBe(false)
  expect(localStorage.getItem('admin_user')).toBeNull()
})
