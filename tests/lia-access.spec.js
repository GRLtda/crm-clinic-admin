// Liberação da Lia: lista, confirma antes de mudar e mostra o erro sem fechar.
import { beforeEach, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn(), toast: { success: vi.fn() } }))
vi.mock('@/utils/api', () => ({ default: { get: mocks.get, patch: mocks.patch } }))
vi.mock('vue-toastification', () => ({ useToast: () => mocks.toast }))
import LiaAccessView from '@/views/LiaAccessView.vue'

const alfa = { clinicId: 'a1', clinicName: 'Clínica Alfa', responsibleName: 'Ana', plan: 'basic', enabled: false, updatedAt: null, updatedByName: null }
const open = async () => {
  const wrapper = mount(LiaAccessView, { global: { stubs: { teleport: true, transition: false, RouterLink: { template: '<a><slot /></a>' } } } })
  await flushPromises()
  return wrapper
}
const modalButton = (wrapper, label) => wrapper.findAll('.modal-footer button').find((button) => button.text() === label)

beforeEach(() => {
  mocks.get.mockResolvedValue({ data: { items: [{ ...alfa }], summary: { enabled: 4, total: 20 }, pagination: { page: 1, pages: 1, total: 1, limit: 20 } } })
})

it('libera só depois de confirmar e atualiza a linha e a contagem', async () => {
  mocks.patch.mockResolvedValue({ data: { ...alfa, enabled: true, updatedAt: '2026-12-24T12:00:00Z', updatedByName: 'Marina' } })
  const wrapper = await open()
  expect(wrapper.text()).toContain('4 de 20 clínicas com a Lia')
  await wrapper.get('td .ad-btn').trigger('click')
  expect(wrapper.text()).toContain('Liberar a Lia?')
  expect(mocks.patch).not.toHaveBeenCalled()
  await modalButton(wrapper, 'Liberar').trigger('click')
  await flushPromises()
  expect(mocks.patch).toHaveBeenCalledWith('/lia/access/a1', { enabled: true })
  expect(wrapper.text()).toContain('Liberada')
  expect(wrapper.text()).toContain('por Marina')
  expect(wrapper.text()).toContain('5 de 20 clínicas com a Lia')
  expect(wrapper.get('td .ad-btn').text()).toBe('Desligar')
})

it('erro ao salvar fica no aviso e a clínica continua como estava', async () => {
  mocks.patch.mockRejectedValue({ response: { data: { message: 'Clínica não encontrada.' } } })
  const wrapper = await open()
  await wrapper.get('td .ad-btn').trigger('click')
  await modalButton(wrapper, 'Liberar').trigger('click')
  await flushPromises()
  expect(wrapper.get('[role="alert"]').text()).toContain('Clínica não encontrada.')
  expect(wrapper.text()).toContain('4 de 20')
})

it('funciona também com a resposta sem envelope', async () => {
  mocks.get.mockResolvedValue({ data: { data: [{ ...alfa }], summary: { enabled: 4, total: 20 }, pagination: { page: 1, pages: 1, total: 1, limit: 20 } } })
  mocks.patch.mockResolvedValue({ data: { data: { ...alfa, enabled: true } } })
  const wrapper = await open()
  await wrapper.get('td .ad-btn').trigger('click')
  await modalButton(wrapper, 'Liberar').trigger('click')
  await flushPromises()
  expect(wrapper.text()).toContain('5 de 20 clínicas com a Lia')
})
