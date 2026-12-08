<template>
  <div class="app-alert" :class="`tone-${tone}`" :role="tone === 'error' ? 'alert' : 'status'">
    <component :is="iconFor" :size="18" class="alert-ico" aria-hidden="true" />
    <div class="alert-text">
      <b v-if="title">{{ title }}</b>
      <span v-if="$slots.default"><slot /></span>
    </div>
    <div v-if="$slots.actions" class="alert-actions"><slot name="actions" /></div>
  </div>
</template>

<script setup>
/**
 * Aviso dentro da página, logo acima do conteúdo afetado.
 * tone: error | warning | info | success | neutral (encerrado, sem ação urgente). Título em negrito diz o que houve; o texto, o que fazer.
 */
import { computed } from 'vue'
import { Ban, CircleX, TriangleAlert, Info, CircleCheck } from 'lucide-vue-next'
const props = defineProps({
  tone: { type: String, default: 'info' },
  title: { type: String, default: '' },
})
const iconFor = computed(() => ({ error: CircleX, warning: TriangleAlert, success: CircleCheck, neutral: Ban }[props.tone] || Info))
</script>

<style scoped>
.app-alert { display: flex; gap: 0.75rem; align-items: flex-start; padding: 0.875rem 1rem; border-radius: var(--radius-md); border: 1px solid; font-size: 0.84rem; }
.alert-ico { flex: none; margin-top: 1px; }
.alert-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.alert-text b { font-weight: 600; }
.alert-actions { display: flex; gap: 0.5rem; flex: none; align-self: center; }
.tone-error { background: #fef2f2; border-color: #fecaca; color: #991b1b; }
.tone-warning { background: #fffbeb; border-color: #fde68a; color: #92400e; }
.tone-info { background: var(--azul-50); border-color: var(--azul-100); color: #1e3a8a; }
.tone-success { background: #ecfdf5; border-color: #a7f3d0; color: #065f46; }
.tone-neutral { background: var(--slate-100); border-color: var(--slate-300); color: var(--slate-700); }
@media (max-width: 720px) { .app-alert { flex-wrap: wrap; } .alert-actions { width: 100%; padding-left: 1.875rem; } }
</style>
