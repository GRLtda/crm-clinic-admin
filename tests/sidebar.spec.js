import { beforeEach, describe, expect, it } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import { NAV_SECTIONS, navSectionsFor, mobileGroupsFor, isLinkActive, sectionOf } from '@/config/navigation'
import { useAuthStore } from '@/stores/auth'
import { useLayoutStore } from '@/stores/layout'
import Sidebar from '@/components/layout/Sidebar.vue'
import AdminTopbar from '@/components/layout/AdminTopbar.vue'

const Blank = { template: '<div />' }
const PATHS = ['/', '/clinics', '/clinics/:id', '/broadcasts', '/lia', '/lia/quality', '/users', '/team', '/finance', '/audit/financial', '/whatsapp', '/whatsapp-clinicas', '/subscriptions']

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
    const hrefs = wrapper.findAll('a.nav-link, a.submenu-link').map((a) => a.attributes('href'))
    expect(hrefs).toContain('/clinics')
    expect(hrefs).not.toContain('/finance')
    expect(hrefs).not.toContain('/team')
    expect(hrefs).not.toContain('/lia')
  })

  it('marca só o link ativo, inclusive em subrotas', async () => {
    const { wrapper } = await mountWith(Sidebar, { role: 'super admin', path: '/clinics/42' })
    const active = wrapper.findAll('.nav-link.active-link')
    expect(active).toHaveLength(1)
    expect(active[0].text()).toBe('Todas as clínicas')
    expect(active[0].attributes('aria-current')).toBe('page')
  })

  it('Uso e tokens (/lia) não fica ativo em /lia/quality', async () => {
    const { wrapper } = await mountWith(Sidebar, { role: 'admin', path: '/lia/quality' })
    expect(wrapper.find('.active-child').text()).toBe('Erros e qualidade')
    expect(isLinkActive({ to: '/lia', exact: true }, '/lia/quality')).toBe(false)
  })

  it('a categoria da rota atual abre sozinha e as outras ficam fechadas', async () => {
    const { wrapper } = await mountWith(Sidebar, { role: 'admin', path: '/whatsapp' })
    const open = wrapper.findAll('.submenu-wrapper.is-open')
    expect(open).toHaveLength(1)
    expect(open[0].text()).toContain('WhatsApp da plataforma')
    const parent = wrapper.findAll('.parent-link').find((el) => el.text() === 'Comunicação')
    expect(parent.attributes('aria-expanded')).toBe('true')
    expect(parent.classes()).toContain('is-group-active')
  })

  it('clicar na categoria abre e fecha o submenu; subitens fechados não recebem foco', async () => {
    const { wrapper } = await mountWith(Sidebar, { role: 'admin', path: '/' })
    const parent = wrapper.findAll('.parent-link').find((el) => el.text() === 'Financeiro')
    const panel = wrapper.find(`#${parent.attributes('aria-controls')}`)
    expect(panel.classes()).not.toContain('is-open')
    expect(panel.attributes('inert')).toBeDefined()
    await parent.trigger('click')
    expect(panel.classes()).toContain('is-open')
    expect(panel.attributes('inert')).toBeUndefined()
    await parent.trigger('click')
    expect(panel.classes()).not.toContain('is-open')
  })

  it('dados de clínica e administração da plataforma ficam em lugares separados', () => {
    const section = (title) => NAV_SECTIONS.find((s) => s.title === title)
    const texts = (title) => section(title).links.flatMap((l) => (l.children || [l]).map((c) => c.text))
    expect(texts('Clínicas')).toEqual(expect.arrayContaining(['Todas as clínicas', 'Usuários', 'Assinaturas', 'Armazenamento', 'WhatsApp das clínicas']))
    expect(section('Clínicas').links.every((link) => !link.children)).toBe(true) // sem categoria repetindo o título da seção
    expect(texts('Clínicas')).not.toContain('WhatsApp da plataforma')
    expect(texts('Plataforma')).toContain('WhatsApp da plataforma')
    expect(texts('Plataforma')).not.toContain('WhatsApp das clínicas')
    expect(sectionOf('/whatsapp-clinicas', 'admin')).toBe('Clínicas') // título da seção, pois o item é solto
    expect(sectionOf('/whatsapp', 'admin')).toBe('Comunicação')
  })

  it('categoria sem filho visível some e o menu do celular lista cada categoria como grupo', () => {
    const titles = (role) => navSectionsFor(role).flatMap((s) => s.links.map((l) => l.text))
    expect(titles('support')).not.toContain('Lia')
    expect(titles('support')).not.toContain('Auditoria')
    expect(titles('admin')).toContain('Lia')
    const groups = mobileGroupsFor('admin')
    expect(groups.map((g) => g.title)).toEqual(expect.arrayContaining(['Clínicas', 'Financeiro', 'Comunicação', 'Crescimento', 'Lia', 'Auditoria']))
    expect(groups.every((g) => g.links.every((l) => l.to))).toBe(true)
  })

  it('recolhida, passar o mouse na categoria abre o painel flutuante com os subitens', async () => {
    const { wrapper } = await mountWith(Sidebar, { role: 'admin' })
    useLayoutStore().isSidebarCollapsed = true
    await flushPromises()
    const parent = wrapper.findAll('.parent-link').find((el) => el.attributes('aria-label') === 'Comunicação')
    expect(parent.attributes('aria-haspopup')).toBe('menu')
    await parent.trigger('mouseenter')
    await flushPromises()
    const flyout = document.body.querySelector('.sidebar-flyout')
    expect(flyout).not.toBeNull()
    expect(flyout.textContent).toContain('WhatsApp da plataforma')
    expect(flyout.querySelectorAll('[role="menuitem"]').length).toBe(5)
    flyout.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()
    expect(document.body.querySelector('.sidebar-flyout')).toBeNull()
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
