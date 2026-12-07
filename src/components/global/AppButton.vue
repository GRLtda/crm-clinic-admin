<script setup>
import { computed } from 'vue'
import { Loader2 } from 'lucide-vue-next'

const props = defineProps({
  variant: {
    type: String,
    default: 'default',
    validator: (value) => ['default', 'primary', 'secondary', 'dangerous', 'warning', 'ghost'].includes(value),
  },
  size: {
    type: String,
    default: 'md',
    validator: (value) => ['sm', 'md', 'lg'].includes(value),
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  loading: {
    type: Boolean,
    default: false,
  },
  to: {
    type: [String, Object],
    default: null,
  },
  type: {
    type: String,
    default: 'button',
  },
})

const isLink = computed(() => !!props.to)
const componentType = computed(() => (isLink.value ? 'router-link' : 'button'))

const classes = computed(() => {
  return [
    'app-button',
    `variant-${props.variant}`,
    `size-${props.size}`,
    { 'is-loading': props.loading },
    { 'is-disabled': props.disabled },
  ]
})
</script>

<template>
  <component
    :is="componentType"
    :to="to"
    :type="!isLink ? type : undefined"
    :disabled="disabled || loading"
    :class="classes"
    v-bind="$attrs"
  >
    <Loader2 v-if="loading" class="spinner" :size="size === 'sm' ? 14 : 18" />
    <span :class="['button-content', { 'invisible': loading }]">
      <slot />
    </span>
  </component>
</template>

<style scoped>
.app-button {
  position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem;
  min-height: 40px; padding: 0 1rem; border-radius: var(--radius-sm); border: 1px solid var(--borda-controle);
  background: var(--branco); color: var(--gray-700); font: 500 0.875rem/1 var(--fonte-principal);
  box-shadow: var(--shadow-xs); cursor: pointer; white-space: nowrap; text-decoration: none;
  transition: background-color .15s, border-color .15s, color .15s;
}
.app-button:hover:not(:disabled) { background: #f9fafb; color: var(--gray-900); border-color: var(--borda-hover); }
.app-button:focus-visible { outline: 2px solid var(--azul-principal); outline-offset: 2px; }
.app-button:disabled, .app-button.is-disabled { opacity: 0.55; cursor: not-allowed; }
.app-button.is-loading { cursor: progress; }
.button-content { display: inline-flex; align-items: center; gap: 0.5rem; }
.button-content.invisible { visibility: hidden; }
.spinner { position: absolute; animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.size-sm { min-height: 32px; padding: 0 0.625rem; font-size: 0.8125rem; }
.size-lg { min-height: 46px; padding: 0 1.25rem; font-size: 0.9375rem; }

.variant-primary { background: var(--azul-principal); border-color: var(--azul-principal); color: #fff; box-shadow: var(--shadow-xs), 0 0 0 1px rgba(59, 130, 246, 0.1); }
.variant-primary:hover:not(:disabled) { background: var(--azul-hover); border-color: var(--azul-hover); color: #fff; }
.variant-secondary { background: var(--azul-50); border-color: var(--azul-100); color: var(--azul-principal); box-shadow: none; }
.variant-secondary:hover:not(:disabled) { background: var(--azul-100); border-color: var(--azul-100); color: var(--azul-hover); }
.variant-dangerous { background: var(--erro-texto); border-color: var(--erro-texto); color: #fff; }
.variant-dangerous:hover:not(:disabled) { background: #b91c1c; border-color: #b91c1c; color: #fff; }
.variant-warning { background: var(--atencao-fundo); border-color: #fde68a; color: var(--atencao-texto); box-shadow: none; }
.variant-warning:hover:not(:disabled) { background: #fde68a; border-color: #fcd34d; color: #92400e; }
.variant-ghost { background: transparent; border-color: transparent; box-shadow: none; color: var(--slate-600); }
.variant-ghost:hover:not(:disabled) { background: var(--slate-100); border-color: transparent; color: var(--slate-900); }
</style>
