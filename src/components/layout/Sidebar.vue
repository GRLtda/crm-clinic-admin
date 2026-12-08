<script setup>
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { version } from '../../../package.json'
import { useAuthStore } from '@/stores/auth'
import { useLayoutStore } from '@/stores/layout'
import { navSectionsFor, isLinkActive } from '@/config/navigation'

// Mesmo desenho da sidebar do crm-clinica (docs/Design System/componentes.md#sidebar):
// 240px aberta / 72px recolhida, títulos de seção em caixa alta (divisória quando
// recolhida), barra azul de 3px presa ao item ativo e marca + versão no rodapé.
// O usuário e o "Sair" ficam só no menu da topbar.
const authStore = useAuthStore()
const layoutStore = useLayoutStore()
const route = useRoute()

const sections = computed(() => navSectionsFor(authStore.user?.role))
const isCollapsed = computed(() => layoutStore.isSidebarCollapsed)
</script>

<template>
  <aside class="sidebar" :class="{ 'is-collapsed': isCollapsed }" aria-label="Menu principal">
    <RouterLink to="/" class="sidebar-header" :title="isCollapsed ? 'Agenda Doutor — Painel admin' : undefined">
      <span class="header-logo"><img src="/logo_brand.svg" alt="" /></span>
      <span v-show="!isCollapsed" class="header-text">
        <span class="header-name">Agenda Doutor</span>
        <span class="header-sub">Painel admin</span>
      </span>
    </RouterLink>

    <nav class="sidebar-nav">
      <div v-for="(section, index) in sections" :key="index" class="nav-section">
        <div v-if="section.title && !isCollapsed" class="section-title">{{ section.title }}</div>
        <div v-else-if="section.title" class="section-divider" role="separator"></div>

        <ul class="nav-links">
          <li v-for="link in section.links" :key="link.to">
            <RouterLink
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
  .sidebar, .nav-link { transition: none; }
}

/* Abaixo de 1024px a navegação é a barra inferior (MobileBottomNav). */
@media (max-width: 1023px) {
  .sidebar { display: none; }
}
</style>
