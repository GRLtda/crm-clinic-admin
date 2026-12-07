<template>
  <Teleport to="body">
    <transition name="modal">
      <div v-if="show" class="modal-backdrop" @click.self="close">
        <div class="modal-box" :style="{ '--modal-w': width }" role="dialog" aria-modal="true" :aria-labelledby="titleId">
          <div class="grabber" aria-hidden="true"></div>
          <header class="modal-header">
            <span v-if="icon" class="modal-icon" :class="`tone-${tone}`"><component :is="icon" :size="18" /></span>
            <div class="modal-heading">
              <h2 :id="titleId" class="modal-title"><slot name="title">{{ title }}</slot></h2>
              <p v-if="subtitle || $slots.subtitle" class="modal-subtitle"><slot name="subtitle">{{ subtitle }}</slot></p>
            </div>
            <button type="button" class="modal-close" aria-label="Fechar" @click="close"><X :size="18" /></button>
          </header>
          <div class="modal-body"><slot /></div>
          <footer v-if="$slots.footer" class="modal-footer"><slot name="footer" /></footer>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<script setup>
/**
 * Modal padrão. Desktop: caixa centralizada (largura = prop width, canto 18px).
 * Celular (< 720px): folha que sobe de baixo. Fecha com ESC, clique fora e no X.
 * Slots: title, subtitle, default (corpo), footer (botões alinhados à direita).
 */
import { watch, onUnmounted, useId } from 'vue'
import { X } from 'lucide-vue-next'

const props = defineProps({
  show: { type: Boolean, default: false },
  width: { type: String, default: '560px' },
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  icon: { type: [Object, Function], default: null },
  tone: { type: String, default: 'info' }, // info | danger | warning | success
})
const emit = defineEmits(['close'])
const titleId = useId()
const close = () => emit('close')

const onKey = (e) => { if (e.key === 'Escape') close() }
watch(() => props.show, (open) => {
  if (open) { window.addEventListener('keydown', onKey); document.body.style.overflow = 'hidden' }
  else { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
}, { immediate: true })
onUnmounted(() => { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' })
</script>

<style scoped>
.modal-backdrop { position: fixed; inset: 0; z-index: 1000; background: rgba(15, 23, 42, 0.45); display: grid; place-items: center; padding: 1.5rem; overflow-y: auto; }
.modal-box { width: 100%; max-width: var(--modal-w); max-height: calc(100vh - 3rem); background: var(--branco); border-radius: var(--radius-drawer); box-shadow: var(--shadow-modal); display: flex; flex-direction: column; overflow: hidden; }
.grabber { display: none; }
.modal-header { display: flex; align-items: flex-start; gap: 0.875rem; padding: 1.375rem 1.5rem 1rem; flex: none; }
.modal-icon { width: 34px; height: 34px; border-radius: var(--radius-ui); display: grid; place-items: center; flex: none; }
.tone-info { background: var(--azul-50); color: var(--azul-principal); }
.tone-danger { background: #fef2f2; color: var(--erro-texto); }
.tone-warning { background: #fffbeb; color: var(--atencao-texto); }
.tone-success { background: #ecfdf5; color: var(--sucesso-texto); }
.modal-heading { flex: 1; min-width: 0; }
.modal-title { font-size: 1.125rem; font-weight: 650; color: var(--slate-900); line-height: 1.3; }
.modal-subtitle { font-size: 0.84rem; color: var(--slate-500); margin-top: 3px; }
.modal-close { width: 32px; height: 32px; flex: none; display: grid; place-items: center; border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--slate-500); cursor: pointer; }
.modal-close:hover { background: var(--slate-100); color: var(--slate-900); }
.modal-body { padding: 0.25rem 1.5rem 1.25rem; display: flex; flex-direction: column; gap: 1rem; overflow-y: auto; flex: 1; }
.modal-footer { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 0.625rem; padding: 1rem 1.5rem; border-top: 1px solid var(--borda-separacao); background: #fbfcfd; flex: none; }
.modal-enter-active, .modal-leave-active { transition: opacity .2s ease; }
.modal-enter-active .modal-box, .modal-leave-active .modal-box { transition: transform .25s ease; }
.modal-enter-from, .modal-leave-to { opacity: 0; }
.modal-enter-from .modal-box, .modal-leave-to .modal-box { transform: translateY(12px) scale(0.98); }

@media (max-width: 720px) {
  .modal-backdrop { place-items: end stretch; padding: 0; }
  .modal-box { max-width: 100%; max-height: 92vh; border-radius: var(--radius-drawer) var(--radius-drawer) 0 0; padding-bottom: env(safe-area-inset-bottom); }
  .grabber { display: block; width: 40px; height: 4px; border-radius: 4px; background: var(--slate-300); margin: 8px auto 0; }
  .modal-header { padding: 0.875rem 1.125rem 0.75rem; }
  .modal-body { padding: 0.25rem 1.125rem 1rem; }
  .modal-footer { padding: 0.875rem 1.125rem; }
  .modal-footer > :deep(*) { flex: 1; }
  .modal-enter-from .modal-box, .modal-leave-to .modal-box { transform: translateY(100%); }
}
</style>
