import { beforeEach, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import axios from 'axios'
import api from '@/utils/api'
import LoginView from '@/views/LoginView.vue'
import SecurityView from '@/views/SecurityView.vue'
import { useAuthStore } from '@/stores/auth'

vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ success: vi.fn(), warning: vi.fn(), error: vi.fn(), info: vi.fn() }) }))

const failure = (status, data) => Object.assign(new Error('x'), { response: { status, data } })
const session = { _id: '1', name: 'Ana', email: 'a@exemplo.com', role: 'admin', mustChangePassword: false }

beforeEach(() => { localStorage.clear(); setActivePinia(createPinia()); vi.restoreAllMocks() })

it('login com duas etapas só guarda a sessão depois do código', async () => {
  const post = vi.spyOn(axios, 'post').mockResolvedValueOnce({ data: { twoFactorRequired: true, challengeToken: 'desafio' } })
  const page = mount(LoginView, { global: { stubs: { RouterLink: true } } })
  const store = useAuthStore()
  await store.login('a@exemplo.com', 'senha')
  await flushPromises()
  expect(store.isAuthenticated).toBe(false)
  expect(JSON.stringify({ ...localStorage })).not.toContain('desafio')
  expect(page.text()).toContain('Confirme que é você')

  await page.find('form').trigger('submit')
  expect(page.text()).toContain('Informe o código do aplicativo.')
  expect(post).toHaveBeenCalledTimes(1)

  post.mockResolvedValueOnce({ data: session })
  await page.find('#login-code').setValue('123456')
  await page.find('form').trigger('submit')
  await flushPromises()
  expect(post.mock.calls[1][0]).toMatch(/\/auth\/login\/2fa$/)
  expect(post.mock.calls[1][1]).toEqual({ challengeToken: 'desafio', code: '123456' })
  expect(post.mock.calls[1][2]).toMatchObject({ withCredentials: true, headers: { 'X-Auth-Mode': 'cookie' } })
  expect(store.isAuthenticated).toBe(true)
})

it('desafio vencido volta para a senha com o motivo na tela', async () => {
  vi.spyOn(axios, 'post')
    .mockResolvedValueOnce({ data: { twoFactorRequired: true, challengeToken: 'desafio' } })
    .mockRejectedValueOnce(failure(401, { code: 'CHALLENGE_EXPIRED', message: 'O tempo para informar o código acabou. Entre de novo.' }))
  const page = mount(LoginView)
  const store = useAuthStore()
  await store.login('a@exemplo.com', 'senha')
  await store.loginTwoFactor('123456')
  await flushPromises()
  expect(store.challengeToken).toBe('')
  expect(page.text()).toContain('O tempo para informar o código acabou')
})

it('ativar: senha, QR code, código e códigos de recuperação; erro aparece no campo', async () => {
  vi.spyOn(api, 'get').mockResolvedValue({ data: { available: true, enabled: false, recoveryCodesLeft: 0 } })
  const post = vi.spyOn(api, 'post').mockRejectedValueOnce(failure(400, { message: 'A senha atual não confere.' }))
  const page = mount(SecurityView)
  await flushPromises()
  await page.find('button.pri').trigger('click')
  await page.find('#tfa-field').setValue('errada')
  await page.find('form').trigger('submit')
  await flushPromises()
  expect(page.find('.ad-field-error').text()).toBe('A senha atual não confere.')

  post.mockResolvedValueOnce({ data: { secret: 'ABC', qrCode: 'data:image/png;base64,AA' } })
  await page.find('form').trigger('submit')
  await flushPromises()
  expect(page.find('img.qr').exists()).toBe(true)

  post.mockResolvedValueOnce({ data: { recoveryCodes: ['AAAAA-BBBBB'] } })
  await page.find('#tfa-field').setValue('123456')
  await page.find('form').trigger('submit')
  await flushPromises()
  expect(page.text()).toContain('AAAAA-BBBBB')
  expect(page.text()).not.toContain('ABC')
})
