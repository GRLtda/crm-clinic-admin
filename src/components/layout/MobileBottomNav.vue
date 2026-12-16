<script setup>
import { ref, computed, watch, inject } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { X, LogOut } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { bottomTabsFor, mobileGroupsFor, isLinkActive } from '@/config/navigation'

// Barra inferior do celular (< 1024px): 4 destinos + "Mais", que abre todas as seções em uma folha.
const authStore = useAuthStore()
const whatszuOps = inject('whatszuOperationsAllowed', false)
const route = useRoute()
const tabs = computed(() => bottomTabsFor(authStore.user?.role))
const sections = computed(() => mobileGroupsFor(authStore.user?.role, whatszuOps?.value))
const moreOpen = ref(false)
watch(() => route.fullPath, () => { moreOpen.value = false })

const tabTargets = computed(() => tabs.value.filter((t) => t.to))
const moreActive = computed(() => !tabTargets.value.some((t) => isLinkActive(t, route.path)))
</script>

<template>
  <nav class="bottom-nav" aria-label="Navegação principal">
    <template v-for="tab in tabs" :key="tab.text">
      <RouterLink v-if="tab.to" :to="tab.to" class="tab" :class="{ 'is-active': isLinkActive(tab, route.path) }" :aria-current="isLinkActive(tab, route.path) ? 'page' : undefined">
        <component :is="tab.icon" :size="22" /><span>{{ tab.text }}</span>
      </RouterLink>
      <button v-else type="button" class="tab" :class="{ 'is-active': moreOpen || moreActive }" :aria-expanded="moreOpen" @click="moreOpen = true">
        <component :is="tab.icon" :size="22" /><span>{{ tab.text }}</span>
      </button>
    </template>
  </nav>

  <Teleport to="body">
    <transition name="sheet">
      <div v-if="moreOpen" class="sheet-backdrop" @click.self="moreOpen = false">
        <div class="sheet" role="dialog" aria-modal="true" aria-label="Todas as áreas">
          <div class="grabber" aria-hidden="true"></div>
          <div class="sheet-head">
            <h2>Todas as áreas</h2>
            <button type="button" class="close" aria-label="Fechar" @click="moreOpen = false"><X :size="18" /></button>
          </div>
          <div class="sheet-body">
            <section v-for="(section, i) in sections" :key="i">
              <h3 v-if="section.title">{{ section.title }}</h3>
              <div class="grid">
                <RouterLink v-for="link in section.links" :key="link.to" :to="link.to" class="item" :class="{ 'is-active': isLinkActive(link, route.path) }">
                  <span class="item-ico"><component :is="link.icon" :size="20" /></span>
                  <span>{{ link.text }}</span>
                </RouterLink>
              </div>
            </section>
            <button type="button" class="logout" @click="authStore.logout()"><LogOut :size="18" />Sair da conta</button>
          </div>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<style scoped>
.bottom-nav { display: none; }
@media (max-width: 1023px) {
  .bottom-nav {
    display: grid; grid-template-columns: repeat(5, 1fr); position: fixed; left: 0; right: 0; bottom: 0; z-index: 50;
    height: calc(var(--bottomnav-h) + env(safe-area-inset-bottom)); padding-bottom: env(safe-area-inset-bottom);
    background: var(--branco); border-top: 1px solid var(--borda-superficie);
  }
}
.tab { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; border: 0; background: transparent; color: var(--slate-500); font: inherit; font-size: 0.6875rem; font-weight: 500; text-decoration: none; cursor: pointer; position: relative; }
.tab.is-active { color: var(--azul-principal); font-weight: 600; }
.tab.is-active::before { content: ''; position: absolute; top: 0; width: 28px; height: 3px; border-radius: 0 0 3px 3px; background: var(--azul-principal); }

.sheet-backdrop { position: fixed; inset: 0; z-index: 100; background: rgba(15, 23, 42, 0.45); display: flex; align-items: flex-end; }
.sheet { width: 100%; max-height: 86vh; display: flex; flex-direction: column; background: var(--branco); border-radius: var(--radius-drawer) var(--radius-drawer) 0 0; box-shadow: var(--shadow-modal); padding-bottom: env(safe-area-inset-bottom); }
.grabber { width: 40px; height: 4px; border-radius: 4px; background: var(--slate-300); margin: 8px auto 0; }
.sheet-head { display: flex; align-items: center; justify-content: space-between; padding: 0.75rem 1.25rem; border-bottom: 1px solid var(--borda-separacao); }
.sheet-head h2 { font-size: 1.0625rem; font-weight: 600; color: var(--slate-900); }
.close { display: grid; place-items: center; width: 36px; height: 36px; border: 0; border-radius: var(--radius-sm); background: var(--slate-50); color: var(--slate-600); cursor: pointer; }
.sheet-body { overflow-y: auto; padding: 0.5rem 1.25rem 1.25rem; }
.sheet-body h3 { font-size: 0.6875rem; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--slate-500); margin: 1rem 0 0.5rem; }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; }
.item { display: flex; flex-direction: column; align-items: center; gap: 0.375rem; padding: 0.75rem 0.25rem; border: 1px solid var(--borda-superficie); border-radius: var(--radius-md); color: var(--slate-700); font-size: 0.75rem; font-weight: 500; text-align: center; text-decoration: none; }
.item-ico { display: grid; place-items: center; width: 36px; height: 36px; border-radius: var(--radius-ui); background: var(--slate-50); color: var(--slate-600); }
.item.is-active { border-color: var(--azul-300); background: var(--azul-50); color: var(--azul-principal); }
.item.is-active .item-ico { background: var(--branco); color: var(--azul-principal); }
.logout { margin-top: 1.25rem; width: 100%; height: 44px; display: flex; align-items: center; justify-content: center; gap: 0.5rem; border: 1px solid #fecaca; border-radius: var(--radius-md); background: var(--branco); color: var(--erro-texto); font: inherit; font-weight: 600; cursor: pointer; }
.sheet-enter-active, .sheet-leave-active { transition: opacity .2s; }
.sheet-enter-active .sheet, .sheet-leave-active .sheet { transition: transform .25s ease; }
.sheet-enter-from, .sheet-leave-to { opacity: 0; }
.sheet-enter-from .sheet, .sheet-leave-to .sheet { transform: translateY(100%); }
</style>
