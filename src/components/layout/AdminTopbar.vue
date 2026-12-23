<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { ChevronDown, ChevronRight, LogOut, Search, X, KeyRound, ShieldCheck, PanelLeftClose, PanelLeftOpen } from 'lucide-vue-next'
import { useAuthStore } from '../../stores/auth.js'
import { useLayoutStore } from '../../stores/layout.js'
import { sectionOf } from '@/config/navigation'
import AvatarPlaceholder from '../global/AvatarPlaceholder.vue'
import vClickOutside from '../../directives/click-outside.js'

const authStore = useAuthStore()
const layoutStore = useLayoutStore()
const route = useRoute()
const router = useRouter()

const pageTitle = computed(() => route.meta.title || 'Painel Admin')
const section = computed(() => sectionOf(route.path, authStore.user?.role))
const userName = computed(() => authStore.user?.name || 'Admin')

// Busca global: procura clínicas por nome, CNPJ ou e-mail (abre a lista de clínicas filtrada).
const term = ref('')
const searchOpen = ref(false) // só no celular
watch(() => route.fullPath, () => { searchOpen.value = false })
function submitSearch() {
  const q = term.value.trim()
  if (!q) return
  router.push({ path: '/clinics', query: { search: q } })
  term.value = ''
}

const menuOpen = ref(false)
function logout() { menuOpen.value = false; authStore.logout() }
</script>

<template>
  <header class="topbar">
    <RouterLink to="/" class="m-logo" aria-label="Início"><img src="/logo_brand.svg" alt="" /></RouterLink>
    <button
      type="button"
      class="collapse-btn"
      :aria-label="layoutStore.isSidebarCollapsed ? 'Expandir menu' : 'Recolher menu'"
      :title="layoutStore.isSidebarCollapsed ? 'Expandir menu' : 'Recolher menu'"
      :aria-pressed="layoutStore.isSidebarCollapsed"
      @click="layoutStore.toggleSidebarCollapsed()"
    >
      <PanelLeftOpen v-if="layoutStore.isSidebarCollapsed" :size="20" />
      <PanelLeftClose v-else :size="20" />
    </button>

    <nav class="crumbs" aria-label="Você está em">
      <template v-if="section">
        <span class="crumb-section">{{ section }}</span>
        <ChevronRight :size="14" class="crumb-sep" aria-hidden="true" />
      </template>
      <span class="crumb-page">{{ pageTitle }}</span>
    </nav>

    <form class="search" :class="{ 'is-open': searchOpen }" role="search" @submit.prevent="submitSearch">
      <Search :size="16" class="search-ico" aria-hidden="true" />
      <input v-model="term" type="search" placeholder="Buscar clínica por nome, CNPJ ou e-mail" aria-label="Buscar clínica" />
      <button v-if="searchOpen" type="button" class="icon-btn m-only" aria-label="Fechar busca" @click="searchOpen = false"><X :size="16" /></button>
    </form>

    <div class="right">
      <button type="button" class="icon-btn m-only" aria-label="Buscar" @click="searchOpen = true"><Search :size="18" /></button>
      <div v-click-outside="() => (menuOpen = false)" class="user">
        <button type="button" class="user-btn" :aria-expanded="menuOpen" aria-haspopup="menu" @click="menuOpen = !menuOpen">
          <AvatarPlaceholder :name="userName" size="32px" font-size="0.75rem" />
          <span class="user-name">{{ userName }}</span>
          <ChevronDown :size="16" class="chev" />
        </button>
        <transition name="pop">
          <div v-if="menuOpen" class="menu" role="menu">
            <div class="menu-head">
              <strong>{{ userName }}</strong>
              <span>{{ authStore.user?.email || authStore.user?.role }}</span>
            </div>
            <RouterLink to="/change-password" class="menu-item" role="menuitem" @click="menuOpen = false"><KeyRound :size="16" />Trocar senha</RouterLink>
            <RouterLink to="/security" class="menu-item" role="menuitem" @click="menuOpen = false"><ShieldCheck :size="16" />Segurança</RouterLink>
            <button type="button" class="menu-item danger" role="menuitem" @click="logout"><LogOut :size="16" />Sair</button>
          </div>
        </transition>
      </div>
    </div>
  </header>
</template>

<style scoped>
.topbar {
  position: sticky; top: 0; z-index: 40; height: var(--topbar-h); display: flex; align-items: center; gap: 1rem;
  padding: 0 2rem; background: rgba(255, 255, 255, 0.92); backdrop-filter: blur(8px); border-bottom: 1px solid var(--borda-superficie);
}
.crumbs { display: flex; align-items: center; gap: 0.375rem; min-width: 0; font-size: 0.8125rem; }
.crumb-section { color: var(--slate-500); }
.crumb-sep { color: var(--slate-400); flex: none; }
.crumb-page { color: var(--slate-900); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.search { margin-left: auto; position: relative; width: min(360px, 34vw); }
.search-ico { position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%); color: var(--slate-400); pointer-events: none; }
.search input {
  width: 100%; height: 38px; padding: 0 0.875rem 0 2.25rem; border: 1px solid var(--borda-controle); border-radius: var(--radius-ui);
  background: var(--slate-50); font: inherit; font-size: 0.875rem; color: var(--slate-900);
}
.search input:focus { outline: none; background: var(--branco); border-color: var(--azul-principal); box-shadow: var(--shadow-foco); }
.right { display: flex; align-items: center; gap: 0.5rem; }
.icon-btn { display: grid; place-items: center; width: 36px; height: 36px; border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--slate-600); cursor: pointer; }
.icon-btn:hover { background: var(--slate-100); }
.user { position: relative; }
.user-btn { display: flex; align-items: center; gap: 0.5rem; padding: 0.25rem 0.5rem 0.25rem 0.25rem; border: 1px solid transparent; border-radius: var(--radius-pill); background: transparent; cursor: pointer; font: inherit; color: var(--slate-700); }
.user-btn:hover { background: var(--slate-50); border-color: var(--borda-superficie); }
.user-name { font-size: 0.875rem; font-weight: 500; max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chev { color: var(--slate-400); }
.menu { position: absolute; right: 0; top: calc(100% + 8px); width: 240px; background: var(--branco); border: 1px solid var(--borda-superficie); border-radius: var(--radius-md); box-shadow: var(--shadow-pop); padding: 0.375rem; }
.menu-head { display: flex; flex-direction: column; gap: 2px; padding: 0.625rem 0.625rem 0.75rem; border-bottom: 1px solid var(--borda-separacao); margin-bottom: 0.375rem; }
.menu-head strong { font-size: 0.875rem; color: var(--slate-900); font-weight: 600; }
.menu-head span { font-size: 0.75rem; color: var(--slate-500); overflow: hidden; text-overflow: ellipsis; }
.menu-item { display: flex; width: 100%; align-items: center; gap: 0.625rem; height: 38px; padding: 0 0.625rem; border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--slate-700); font: inherit; font-size: 0.875rem; cursor: pointer; text-decoration: none; }
.menu-item:hover { background: var(--slate-50); }
.menu-item.danger { color: var(--erro-texto); }
.menu-item.danger:hover { background: #fef2f2; }
.pop-enter-active, .pop-leave-active { transition: opacity .15s, transform .15s; }
.pop-enter-from, .pop-leave-to { opacity: 0; transform: translateY(-4px); }
.collapse-btn {
  display: grid; place-items: center; flex: none; width: 36px; height: 36px; margin-left: -0.5rem;
  border: 0; border-radius: var(--radius-sm); background: none; color: var(--slate-500); cursor: pointer;
  transition: background-color 0.2s ease, color 0.2s ease;
}
.collapse-btn:hover { background: var(--slate-100); color: var(--preto); }
.m-logo, .m-only { display: none; }

@media (max-width: 1023px) {
  .topbar { height: 56px; padding: 0 1rem; gap: 0.75rem; }
  .collapse-btn { display: none; }
  .m-logo { display: flex; flex: none; }
  .m-logo img { height: 26px; width: auto; }
  .m-only { display: grid; }
  .crumb-section, .crumb-sep, .user-name, .chev { display: none; }
  .crumb-page { font-size: 1rem; }
  .right { margin-left: auto; }
  .user-btn { padding: 0.125rem; }
  .search { display: none; }
  .search.is-open { display: flex; align-items: center; gap: 0.5rem; position: absolute; inset: 0; width: auto; margin: 0; padding: 0 1rem; background: var(--branco); z-index: 2; }
  .search.is-open .search-ico { left: 1.75rem; }
  .search.is-open input { background: var(--branco); }
}
</style>
