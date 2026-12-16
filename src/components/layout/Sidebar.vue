<script setup>
import { computed, ref, watch, nextTick, onMounted, onBeforeUnmount, inject } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { ChevronDown } from 'lucide-vue-next'
import { version } from '../../../package.json'
import { useAuthStore } from '@/stores/auth'
import { useLayoutStore } from '@/stores/layout'
import { navSectionsFor, isLinkActive, isGroupActive } from '@/config/navigation'

// Mesmo desenho da sidebar do crm-clinica (docs/Design System/componentes.md#sidebar):
// 240px aberta / 72px recolhida, títulos de seção em caixa alta (divisória quando
// recolhida), barra azul de 3px presa ao item ativo e marca + versão no rodapé.
// Categorias expansíveis com submenu (linha guia vertical) e, recolhida, painel flutuante
// ao lado do item (hover, foco ou toque), igual ao crm-clinica.
// O usuário e o "Sair" ficam só no menu da topbar.
const authStore = useAuthStore()
const whatszuOps = inject('whatszuOperationsAllowed', false)
const layoutStore = useLayoutStore()
const route = useRoute()

const sections = computed(() => navSectionsFor(authStore.user?.role, whatszuOps?.value))
const isCollapsed = computed(() => layoutStore.isSidebarCollapsed)

// Categorias abertas. A categoria da rota atual abre sozinha (sem fechar as que a pessoa abriu).
const expanded = ref([])
const isExpanded = (key) => expanded.value.includes(key)
function toggleExpand(key) {
  if (isCollapsed.value) return
  expanded.value = isExpanded(key) ? expanded.value.filter((item) => item !== key) : [...expanded.value, key]
}
watch(() => [route.path, sections.value], () => {
  const open = sections.value.flatMap((section) => section.links).filter((link) => isGroupActive(link, route.path)).map((link) => link.key)
  expanded.value = [...new Set([...expanded.value, ...open])]
}, { immediate: true })

// Painel flutuante: recolhida não há espaço para abrir os subitens na lista. Vai para o <body>
// (Teleport) porque a sidebar tem overflow e cortaria o painel.
const sidebarEl = ref(null)
const flyoutEl = ref(null)
const flyout = ref({ key: null, top: 0, left: 0 })
let flyoutTrigger = null
let flyoutCloseTimer = null
const FLYOUT_CLOSE_DELAY = 150
const FLYOUT_VIEWPORT_MARGIN = 12

const flyoutLink = computed(() => (flyout.value.key
  ? sections.value.flatMap((section) => section.links).find((link) => link.key === flyout.value.key) || null
  : null))

const cancelFlyoutClose = () => { clearTimeout(flyoutCloseTimer); flyoutCloseTimer = null }
const closeFlyout = () => { cancelFlyoutClose(); flyout.value = { ...flyout.value, key: null }; flyoutTrigger = null }
const scheduleFlyoutClose = () => { cancelFlyoutClose(); flyoutCloseTimer = setTimeout(closeFlyout, FLYOUT_CLOSE_DELAY) }

function openFlyout(link, event) {
  if (!isCollapsed.value || !link.children?.length) return
  cancelFlyoutClose()
  flyoutTrigger = event.currentTarget
  const triggerRect = flyoutTrigger.getBoundingClientRect()
  const sidebarRect = sidebarEl.value.getBoundingClientRect()
  flyout.value = { key: link.key, top: triggerRect.top, left: sidebarRect.right }
  // Depois de renderizar, sobe o painel se ele passaria do fim da tela.
  nextTick(() => {
    const height = flyoutEl.value?.offsetHeight
    if (!height) return
    const maxTop = window.innerHeight - height - FLYOUT_VIEWPORT_MARGIN
    flyout.value.top = Math.max(FLYOUT_VIEWPORT_MARGIN, Math.min(triggerRect.top, maxTop))
  })
}
const onParentClick = (link, event) => (isCollapsed.value ? openFlyout(link, event) : toggleExpand(link.key))
function onParentKeydown(link, event) {
  if (!isCollapsed.value) return toggleExpand(link.key)
  openFlyout(link, event)
  nextTick(() => flyoutEl.value?.querySelector('a')?.focus())
}
function onFlyoutKeydown(event) {
  if (event.key !== 'Escape') return
  const trigger = flyoutTrigger
  closeFlyout()
  trigger?.focus()
}
function onDocumentPointerDown(event) {
  if (!flyout.value.key) return
  if (flyoutEl.value?.contains(event.target) || flyoutTrigger?.contains(event.target)) return
  closeFlyout()
}
onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown)
  window.addEventListener('resize', closeFlyout)
})
onBeforeUnmount(() => {
  cancelFlyoutClose()
  document.removeEventListener('pointerdown', onDocumentPointerDown)
  window.removeEventListener('resize', closeFlyout)
})
watch(isCollapsed, (collapsed) => { if (!collapsed) closeFlyout() })
watch(() => route.path, closeFlyout)
</script>

<template>
  <aside ref="sidebarEl" class="sidebar" :class="{ 'is-collapsed': isCollapsed }" aria-label="Menu principal">
    <RouterLink to="/" class="sidebar-header" :title="isCollapsed ? 'Agenda Doutor — Painel admin' : undefined">
      <span class="header-logo"><img src="/logo_brand.svg" alt="" /></span>
      <span v-show="!isCollapsed" class="header-text">
        <span class="header-name">Agenda Doutor</span>
        <span class="header-sub">Painel admin</span>
      </span>
    </RouterLink>

    <nav class="sidebar-nav" @scroll.passive="closeFlyout">
      <div v-for="(section, index) in sections" :key="index" class="nav-section">
        <div v-if="section.title && !isCollapsed" class="section-title">{{ section.title }}</div>
        <div v-else-if="section.title" class="section-divider" role="separator"></div>

        <ul class="nav-links">
          <li v-for="link in section.links" :key="link.key || link.to">
            <!-- Categoria expansível -->
            <div v-if="link.children" class="nav-item-wrapper">
              <div
                class="nav-link parent-link"
                :class="{
                  'is-group-active': isGroupActive(link, route.path),
                  'flyout-open': isCollapsed && flyout.key === link.key,
                }"
                role="button"
                tabindex="0"
                :aria-label="isCollapsed ? link.text : undefined"
                :aria-haspopup="isCollapsed ? 'menu' : undefined"
                :aria-expanded="isCollapsed ? flyout.key === link.key : isExpanded(link.key)"
                :aria-controls="`submenu-${link.key}`"
                @click="onParentClick(link, $event)"
                @keydown.enter.prevent="onParentKeydown(link, $event)"
                @keydown.space.prevent="onParentKeydown(link, $event)"
                @mouseenter="openFlyout(link, $event)"
                @mouseleave="scheduleFlyoutClose"
              >
                <component :is="link.icon" :size="20" :stroke-width="2" aria-hidden="true" />
                <span v-show="!isCollapsed" class="nav-text">{{ link.text }}</span>
                <ChevronDown v-show="!isCollapsed" :size="16" class="chevron-icon" :class="{ rotate: isExpanded(link.key) }" aria-hidden="true" />
              </div>
              <div :id="`submenu-${link.key}`" class="submenu-wrapper" :class="{ 'is-open': isExpanded(link.key) && !isCollapsed }" :inert="!(isExpanded(link.key) && !isCollapsed) || undefined">
                <ul class="submenu">
                  <li v-for="child in link.children" :key="child.to">
                    <RouterLink
                      :to="child.to"
                      class="submenu-link"
                      :class="{ 'active-child': isLinkActive(child, route.path) }"
                      :aria-current="isLinkActive(child, route.path) ? 'page' : undefined"
                    >
                      <component :is="child.icon" :size="18" class="submenu-icon" aria-hidden="true" />
                      <span class="submenu-text">{{ child.text }}</span>
                    </RouterLink>
                  </li>
                </ul>
              </div>
            </div>

            <RouterLink
              v-else
              :to="link.to"
              class="nav-link"
              :class="{ 'active-link': isLinkActive(link, route.path) }"
              :aria-current="isLinkActive(link, route.path) ? 'page' : undefined"
              :aria-label="isCollapsed ? link.text : undefined"
              :title="isCollapsed ? link.text : undefined"
            >
              <component :is="link.icon" :size="20" :stroke-width="2" aria-hidden="true" />
              <span v-show="!isCollapsed" class="nav-text">{{ link.text }}</span>
            </RouterLink>
          </li>
        </ul>
      </div>
    </nav>

    <div class="sidebar-branding">
      <img src="/logo_brand.svg" alt="Agenda Doutor" class="branding-logo" />
      <div v-show="!isCollapsed" class="branding-info">
        <span class="brand-name">Agenda Doutor</span>
        <span class="version-text">v{{ version }}</span>
      </div>
    </div>

    <!-- Painel flutuante da sidebar recolhida (dentro da raiz, para class/atributos do layout valerem) -->
    <Teleport to="body">
      <Transition name="flyout">
        <div
          v-if="flyoutLink"
          ref="flyoutEl"
          class="sidebar-flyout"
          role="menu"
          :aria-label="flyoutLink.text"
          :style="{ top: `${flyout.top}px`, left: `${flyout.left}px` }"
          @mouseenter="cancelFlyoutClose"
          @mouseleave="scheduleFlyoutClose"
          @keydown="onFlyoutKeydown"
        >
          <div class="sidebar-flyout-card">
            <div class="flyout-title"><span>{{ flyoutLink.text }}</span></div>
            <RouterLink
              v-for="child in flyoutLink.children"
              :key="child.to"
              :to="child.to"
              class="flyout-link"
              :class="{ 'is-active': isLinkActive(child, route.path) }"
              role="menuitem"
              @click="closeFlyout"
            >
              <component :is="child.icon" :size="18" class="flyout-icon" aria-hidden="true" />
              <span>{{ child.text }}</span>
            </RouterLink>
          </div>
        </div>
      </Transition>
    </Teleport>
  </aside>
</template>

<style scoped>
.sidebar {
  position: sticky;
  top: 0;
  z-index: 50;
  flex: none;
  display: flex;
  flex-direction: column;
  width: var(--sidebar-w);
  height: 100vh;
  height: 100dvh;
  padding: 1rem 1rem 0.75rem;
  background: var(--branco);
  border-right: 1px solid var(--borda-superficie);
  border-top-right-radius: 1rem;
  overflow-x: hidden;
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1), padding 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.sidebar.is-collapsed { width: var(--sidebar-w-collapsed); padding: 1rem 0.5rem 0.75rem; }

/* Cabeçalho */
.sidebar-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
  padding: 0.5rem;
  border-radius: 0.5rem;
  text-decoration: none;
  transition: background-color 0.2s ease;
}
.sidebar-header:hover { background: var(--slate-100); }
.sidebar.is-collapsed .sidebar-header { justify-content: center; }
.header-logo {
  display: grid;
  place-items: center;
  flex: none;
  width: 32px;
  height: 32px;
  border-radius: 0.375rem;
  border: 1px solid var(--slate-200);
  background: var(--indigo-50);
  overflow: hidden;
}
.header-logo img { width: 20px; height: 20px; object-fit: contain; }
.header-text { display: flex; flex-direction: column; min-width: 0; }
.header-name {
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.2;
  color: var(--preto);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.header-sub { font-size: 0.75rem; color: var(--slate-500); white-space: nowrap; }

/* Navegação */
.sidebar-nav { flex: 1; display: flex; flex-direction: column; overflow-y: auto; overflow-x: hidden; }
.sidebar-nav::-webkit-scrollbar { width: 4px; }
.sidebar-nav::-webkit-scrollbar-thumb { background: var(--slate-200); border-radius: 4px; }

.nav-section { margin-bottom: 0.25rem; }
.section-title {
  padding: 0.5rem 0.75rem 0.375rem;
  margin-top: 0.25rem;
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--slate-400);
  white-space: nowrap;
}
.section-divider { height: 1px; margin: 0.5rem; background: var(--slate-200); }

.nav-links { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.25rem; }

.nav-link {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.5rem;
  border: 1px solid transparent;
  overflow: hidden;
  text-decoration: none;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--slate-600);
  user-select: none;
  transition: background-color 0.25s cubic-bezier(0.4, 0, 0.2, 1),
              color 0.2s ease,
              padding-left 0.2s cubic-bezier(0.4, 0, 0.2, 1),
              transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}
.nav-link svg { flex: none; transition: color 0.2s ease; }
.nav-link:active { transform: scale(0.985); }
.nav-link:hover { background: var(--slate-100); color: var(--azul-principal); padding-left: 0.875rem; }
.nav-link:focus-visible { outline: 2px solid var(--azul-principal); outline-offset: -2px; }
.nav-text { flex: 1; white-space: nowrap; }

.sidebar.is-collapsed .nav-link { justify-content: center; padding: 0.625rem; }
.sidebar.is-collapsed .nav-link:hover { padding-left: 0.625rem; }

/* Ativo: fundo índigo claro, texto azul e barra de 3px presa ao item */
.nav-link.active-link { background: var(--indigo-50); color: var(--azul-principal); font-weight: 600; }
.nav-link.active-link::before {
  content: '';
  position: absolute;
  left: 0;
  top: 20%;
  width: 3px;
  height: 60%;
  border-radius: 0 2px 2px 0;
  background: var(--azul-principal);
  pointer-events: none;
}

/* Categoria expansível (igual ao crm-clinica) */
.parent-link { cursor: pointer; }
.parent-link.is-group-active { color: var(--azul-principal); }
.parent-link:focus-visible { outline: 2px solid var(--azul-principal); outline-offset: -2px; }
.sidebar.is-collapsed .parent-link.is-group-active { background: var(--indigo-50); }
.sidebar.is-collapsed .parent-link.is-group-active::before { content: ''; position: absolute; left: 0; top: 20%; width: 3px; height: 60%; border-radius: 0 2px 2px 0; background: var(--azul-principal); pointer-events: none; }
.nav-link.flyout-open { background: var(--slate-100); color: var(--azul-principal); }
.sidebar.is-collapsed .nav-link.flyout-open.is-group-active { background: var(--indigo-50); }
.chevron-icon { margin-left: auto; color: var(--slate-400); transition: transform 0.3s ease; }
.chevron-icon.rotate { transform: rotate(180deg); }

.submenu-wrapper { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.3s ease-out; }
.submenu-wrapper.is-open { grid-template-rows: 1fr; }
.submenu { overflow: hidden; list-style: none; margin: 0 0 0 1.5rem; padding: 0; border-left: 1px solid var(--slate-200); }
.submenu-link {
  position: relative; display: flex; align-items: center; gap: 0.75rem; margin-left: -1px; padding: 0.5rem 0.75rem 0.5rem 1rem;
  border-left: 2px solid transparent; text-decoration: none; font-size: 0.8125rem; color: var(--slate-500); transition: all 0.2s ease;
}
.submenu-link:hover { color: var(--preto); }
.submenu-link:focus-visible { outline: 2px solid var(--azul-principal); outline-offset: -2px; }
.submenu-icon { flex: none; color: var(--slate-400); transition: color 0.2s ease; }
.submenu-link:hover .submenu-icon, .submenu-link.active-child .submenu-icon { color: var(--azul-principal); }
.submenu-link.active-child { color: var(--azul-principal); font-weight: 500; background: var(--slate-50); border-left-color: var(--azul-principal); }

/* Painel flutuante (recolhida). O padding esquerdo transparente mantém o hover do ícone até o painel. */
.sidebar-flyout { position: fixed; z-index: 1000; padding-left: 0.5rem; min-width: 13rem; max-width: 18rem; }
.sidebar-flyout-card {
  display: flex; flex-direction: column; gap: 0.125rem; padding: 0.375rem; max-height: calc(100dvh - 1.5rem); overflow-y: auto;
  background: var(--branco); border: 1px solid var(--slate-200); border-radius: var(--radius-md); box-shadow: var(--shadow-pop);
}
.flyout-title { padding: 0.5rem 0.625rem 0.375rem; font-size: 0.6875rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--slate-400); }
.flyout-link { display: flex; align-items: center; gap: 0.625rem; padding: 0.5rem 0.625rem; border-radius: 0.5rem; text-decoration: none; white-space: nowrap; font-size: 0.875rem; font-weight: 500; color: var(--slate-600); transition: background-color 0.2s ease, color 0.2s ease; }
.flyout-icon { flex: none; color: var(--slate-400); transition: color 0.2s ease; }
.flyout-link:hover, .flyout-link:focus-visible { background: var(--slate-100); color: var(--azul-principal); outline: none; }
.flyout-link:hover .flyout-icon, .flyout-link:focus-visible .flyout-icon, .flyout-link.is-active .flyout-icon { color: var(--azul-principal); }
.flyout-link.is-active { background: var(--indigo-50); color: var(--azul-principal); font-weight: 600; }
.flyout-enter-active, .flyout-leave-active { transition: opacity 0.15s ease, transform 0.15s cubic-bezier(0.22, 1, 0.36, 1); }
.flyout-enter-from, .flyout-leave-to { opacity: 0; transform: translateX(-6px); }

/* Rodapé: marca e versão */
.sidebar-branding {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem 0.25rem;
}
.sidebar.is-collapsed .sidebar-branding { justify-content: center; padding: 0.75rem 0 0.25rem; }
.branding-logo { height: 24px; width: auto; }
.branding-info { display: flex; flex-direction: column; }
.brand-name { font-size: 0.85rem; font-weight: 700; line-height: 1.1; letter-spacing: -0.01em; color: var(--slate-700); }
.version-text { font-size: 0.65rem; font-weight: 500; color: var(--slate-400); }

@media (prefers-reduced-motion: reduce) {
  .sidebar, .nav-link, .submenu-wrapper, .chevron-icon { transition: none; }
  .flyout-enter-active, .flyout-leave-active { transition: none; }
}

/* Abaixo de 1024px a navegação é a barra inferior (MobileBottomNav). */
@media (max-width: 1023px) {
  .sidebar { display: none; }
}
</style>
