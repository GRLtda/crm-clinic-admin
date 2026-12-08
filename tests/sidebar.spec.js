import { beforeEach, describe, expect, it } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import { navSectionsFor, isLinkActive } from '@/config/navigation'
import { useAuthStore } from '@/stores/auth'
import { useLayoutStore } from '@/stores/layout'
import Sidebar from '@/components/layout/Sidebar.vue'
import AdminTopbar from '@/components/layout/AdminTopbar.vue'

const Blank = { template: '<div />' }
const PATHS = ['/', '/clinics', '/clinics/:id', '/broadcasts', '/lia', '/lia/quality', '/users', '/team', '/finance', '/audit/financial']

function makeRouter() {
  return createRouter({ history: createMemoryHistory(), routes: PATHS.map((path) => ({ path, component: Blank })) })
}

async function mountWith(component, { role = 'admin', path = '/' } = {}) {
  const auth = useAuthStore()
  auth.user = { name: 'Marina Souza', email: 'marina@exemplo.com', role }
  const router = makeRouter()
  router.push(path)
  await router.isReady()
  const wrapper = mount(component, { global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
  return { wrapper, router }
}

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  document.body.innerHTML = ''
})

describe('sidebar do admin', () => {
  it('mostra as seções do perfil, com títulos e sem card de usuário', async () => {
    const { wrapper } = await mountWith(Sidebar, { role: 'admin' })
    const titles = wrapper.findAll('.section-title').map((t) => t.text())
    expect(titles).toEqual(navSectionsFor('admin').filter((s) => s.title).map((s) => s.title))
    expect(wrapper.text()).not.toContain('Marina Souza')
    expect(wrapper.find('.sidebar-user').exists()).toBe(false)
    expect(wrapper.find('button[aria-label="Sair"]').exists()).toBe(false)
    expect(wrapper.find('.version-text').text()).toMatch(/^v\d+\.\d+\.\d+/)
  })

  it('suporte não vê links restritos a admin ou super admin', async () => {
    const { wrapper } = await mountWith(Sidebar, { role: 'support' })
    const hrefs = wrapper.findAll('a.nav-link').map((a) => a.attributes('href'))
    expect(hrefs).toContain('/clinics')
    expect(hrefs).not.toContain('/finance')
    expect(hrefs).not.toContain('/team')
    expect(hrefs).not.toContain('/lia')
  })

  it('marca só o link ativo, inclusive em subrotas', async () => {
    const { wrapper } = await mountWith(Sidebar, { role: 'super admin', path: '/clinics/42' })
    const active = wrapper.findAll('.nav-link.active-link')
    expect(active).toHaveLength(1)
    expect(active[0].text()).toBe('Clínicas')
    expect(active[0].attributes('aria-current')).toBe('page')
  })

  it('Uso e tokens (/lia) não fica ativo em /lia/quality', async () => {
    const { wrapper } = await mountWith(Sidebar, { role: 'admin', path: '/lia/quality' })
    expect(wrapper.find('.nav-link.active-link').text()).toBe('Erros e qualidade')
    expect(isLinkActive({ to: '/lia', exact: true }, '/lia/quality')).toBe(false)
  })

  it('recolhida troca títulos por divisórias e deixa o nome no aria-label', async () => {
    const { wrapper } = await mountWith(Sidebar)
    useLayoutStore().isSidebarCollapsed = true
    await flushPromises()
    expect(wrapper.classes()).toContain('is-collapsed')
    expect(wrapper.findAll('.section-title')).toHaveLength(0)
    expect(wrapper.findAll('.section-divider').length).toBeGreaterThan(0)
    const first = wrapper.find('a.nav-link')
    expect(first.attributes('aria-label')).toBe('Dashboard')
    expect(first.attributes('title')).toBe('Dashboard')
  })
})

describe('recolher pela topbar', () => {
  it('o botão alterna a sidebar e guarda a preferência', async () => {
    const { wrapper } = await mountWith(AdminTopbar)
    const layout = useLayoutStore()
    const btn = wrapper.find('.collapse-btn')
    expect(btn.attributes('aria-label')).toBe('Recolher menu')

    await btn.trigger('click')
    await flushPromises()
    expect(layout.isSidebarCollapsed).toBe(true)
    expect(localStorage.getItem('admin_sidebar_collapsed')).toBe('1')
    expect(btn.attributes('aria-label')).toBe('Expandir menu')
    expect(btn.attributes('aria-pressed')).toBe('true')

    await btn.trigger('click')
    await flushPromises()
    expect(localStorage.getItem('admin_sidebar_collapsed')).toBe('0')
  })

  it('a preferência salva vale ao abrir de novo', () => {
    localStorage.setItem('admin_sidebar_collapsed', '1')
    setActivePinia(createPinia())
    expect(useLayoutStore().isSidebarCollapsed).toBe(true)
  })
})
