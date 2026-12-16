<template>
  <div class="admin-layout">
    <a href="#conteudo" class="skip-link">Pular para o conteúdo</a>
    <Sidebar />
    <div class="main-content">
      <AdminTopbar />
      <main id="conteudo" class="page-content" tabindex="-1">
        <RouterView />
      </main>
    </div>
    <MobileBottomNav />
  </div>
</template>

<script setup>
import { RouterView } from 'vue-router'
import AdminTopbar from '../components/layout/AdminTopbar.vue'
import Sidebar from '../components/layout/Sidebar.vue'
import MobileBottomNav from '../components/layout/MobileBottomNav.vue'
</script>

<style scoped>
.admin-layout { display: flex; min-height: 100vh; background: var(--slate-50); }
.main-content { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.page-content { flex: 1; padding: 1.75rem 2rem 2.5rem; outline: none; }
.skip-link { position: absolute; left: -9999px; top: 0.5rem; z-index: 200; background: var(--branco); padding: 0.5rem 0.75rem; border-radius: var(--radius-sm); }
.skip-link:focus { left: 0.5rem; }
@media (max-width: 1023px) {
  .page-content { padding: 1.25rem 1rem calc(var(--bottomnav-h) + 1.5rem + env(safe-area-inset-bottom)); }
}
</style>
