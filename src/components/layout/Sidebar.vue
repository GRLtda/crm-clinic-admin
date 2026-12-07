<script setup>
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { LogOut } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { navSectionsFor, isLinkActive } from '@/config/navigation'
import AvatarPlaceholder from '../global/AvatarPlaceholder.vue'

// Menu lateral do desktop (≥ 1024px). No celular quem navega é a MobileBottomNav.
const authStore = useAuthStore()
const route = useRoute()

const sections = computed(() => navSectionsFor(authStore.user?.role))
const ROLE_LABEL = { 'super admin': 'Super admin', admin: 'Admin', support: 'Suporte', suporte: 'Suporte' }
const roleLabel = computed(() => ROLE_LABEL[authStore.user?.role] || authStore.user?.role || 'Admin')
</script>

<template>
  <aside class="sidebar" aria-label="Menu principal">
    <RouterLink to="/" class="sidebar-logo" aria-label="Agenda Doutor — início">
      <img src="@/assets/logo_dark.svg" alt="Agenda Doutor" />
    </RouterLink>

    <nav class="sidebar-nav">
      <div v-for="(section, index) in sections" :key="index" class="nav-section">
        <div v-if="section.title" class="nav-title">{{ section.title }}</div>
        <RouterLink
          v-for="link in section.links"
          :key="link.to"
          :to="link.to"
          class="nav-link"
          :class="{ 'is-active': isLinkActive(link, route.path) }"
          :aria-current="isLinkActive(link, route.path) ? 'page' : undefined"
        >
          <component :is="link.icon" :size="18" :stroke-width="2" />
          <span>{{ link.text }}</span>
        </RouterLink>
      </div>
    </nav>

    <div class="sidebar-user">
      <AvatarPlaceholder :name="authStore.user?.name || 'Admin'" size="36px" font-size="0.8rem" />
      <div class="who">
        <strong>{{ authStore.user?.name || 'Admin' }}</strong>
        <span>{{ roleLabel }}</span>
      </div>
      <button type="button" class="logout" aria-label="Sair" title="Sair" @click="authStore.logout()">
        <LogOut :size="16" />
      </button>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  width: var(--sidebar-w);
  flex: none;
  height: 100vh;
  position: sticky;
  top: 0;
  display: flex;
  flex-direction: column;
  background: var(--branco);
  border-right: 1px solid var(--borda-superficie);
  padding: 1.25rem 0.875rem 0.875rem;
}
.sidebar-logo { display: flex; align-items: center; padding: 0.25rem 0.625rem 1.125rem; }
.sidebar-logo img { height: 30px; width: auto; }
.sidebar-nav { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 0.25rem; margin: 0 -0.25rem; padding: 0 0.25rem; }
.nav-section { display: flex; flex-direction: column; gap: 2px; }
.nav-title { padding: 1rem 0.75rem 0.375rem; font-size: 0.6875rem; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--slate-500); }
.nav-link {
  display: flex; align-items: center; gap: 0.625rem; min-height: 40px; padding: 0 0.75rem;
  border-radius: var(--radius-ui); color: var(--slate-600); font-size: 0.875rem; font-weight: 500; text-decoration: none;
  transition: background .15s, color .15s;
}
.nav-link:hover { background: var(--slate-50); color: var(--slate-900); }
.nav-link.is-active { background: var(--azul-50); color: var(--azul-principal); font-weight: 600; }
.sidebar-user { margin-top: 0.75rem; display: flex; align-items: center; gap: 0.625rem; padding: 0.75rem; border: 1px solid var(--borda-superficie); border-radius: var(--radius-md); }
.who { display: flex; flex-direction: column; min-width: 0; flex: 1; }
.who strong { font-size: 0.85rem; font-weight: 600; color: var(--slate-900); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.who span { font-size: 0.75rem; color: var(--slate-500); }
.logout { display: grid; place-items: center; width: 32px; height: 32px; border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--slate-500); cursor: pointer; }
.logout:hover { background: #fef2f2; color: var(--erro-texto); }

@media (max-width: 1023px) { .sidebar { display: none; } }
</style>
