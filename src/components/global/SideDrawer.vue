<script setup>
import { onMounted, onUnmounted, useSlots } from 'vue'
import { X } from 'lucide-vue-next'

/**
 * Painel lateral (detalhes, formulários longos). Desktop: entra pela direita com canto 18px.
 * Celular: ocupa a tela inteira. Fecha com ESC, clique fora e no X.
 * Slots: header (ou props title/subtitle), default (corpo com rolagem), footer.
 */
const props = defineProps({
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md', 'lg', 'xl'].includes(v) },
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
})
const emit = defineEmits(['close'])
const slots = useSlots()

const onKey = (e) => { if (e.key === 'Escape') emit('close') }
onMounted(() => { window.addEventListener('keydown', onKey); document.body.style.overflow = 'hidden' })
onUnmounted(() => { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' })
</script>

<template>
  <Teleport to="body">
    <div class="drawer-overlay" @click.self="emit('close')">
      <aside class="drawer-content" :class="`size-${props.size}`" role="dialog" aria-modal="true">
        <div class="drawer-head-slot">
          <slot name="header">
            <header v-if="title" class="drawer-default-head">
              <h2>{{ title }}</h2>
              <p v-if="subtitle">{{ subtitle }}</p>
            </header>
          </slot>
          <button type="button" class="drawer-close" aria-label="Fechar" @click="emit('close')"><X :size="18" /></button>
        </div>
        <div class="drawer-body"><slot /></div>
        <div v-if="slots.footer" class="drawer-foot-slot"><slot name="footer" /></div>
      </aside>
    </div>
  </Teleport>
</template>

<style scoped>
.drawer-overlay { position: fixed; inset: 0; z-index: 1000; background: rgba(15, 23, 42, 0.45); display: flex; justify-content: flex-end; animation: fade .2s ease; }
.drawer-content {
  width: 100%; height: 100%; background: var(--branco); display: flex; flex-direction: column;
  border-radius: var(--radius-drawer) 0 0 var(--radius-drawer); box-shadow: -12px 0 40px rgba(15, 23, 42, 0.18);
  animation: slide-in .3s cubic-bezier(0.16, 1, 0.3, 1); overflow: hidden;
}
.size-sm { max-width: 420px; }
.size-md { max-width: 520px; }
.size-lg { max-width: 640px; }
.size-xl { max-width: 840px; }
.drawer-head-slot { position: relative; flex: none; padding-right: 3.25rem; border-bottom: 1px solid var(--borda-separacao); }
.drawer-head-slot:has(> .drawer-close:only-child) { border-bottom: 0; min-height: 56px; }
.drawer-default-head { padding: 1.375rem 1.5rem 1rem; }
.drawer-default-head h2 { font-size: 1.125rem; font-weight: 650; color: var(--slate-900); }
.drawer-default-head p { font-size: 0.84rem; color: var(--slate-500); margin-top: 3px; }
.drawer-close { position: absolute; top: 1.125rem; right: 1.125rem; width: 32px; height: 32px; display: grid; place-items: center; border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--slate-500); cursor: pointer; }
.drawer-close:hover { background: var(--slate-100); color: var(--slate-900); }
.drawer-body { flex: 1; overflow-y: auto; padding: 1.5rem; display: flex; flex-direction: column; gap: 1.5rem; }
.drawer-foot-slot { flex: none; border-top: 1px solid var(--borda-separacao); background: #fbfcfd; }
.drawer-foot-slot:empty { display: none; }
/* Os headers antigos traziam o próprio X; o drawer agora tem um só. */
.drawer-head-slot :deep(.close-btn-header), .drawer-head-slot :deep(.mobile-close-btn) { display: none !important; }
@keyframes slide-in { from { transform: translateX(100%); } to { transform: translateX(0); } }
@keyframes fade { from { opacity: 0; } to { opacity: 1; } }
@media (max-width: 720px) {
  .drawer-content { max-width: 100%; border-radius: 0; }
  .drawer-body { padding: 1rem; }
}
@media (prefers-reduced-motion: reduce) { .drawer-overlay, .drawer-content { animation: none; } }
</style>
