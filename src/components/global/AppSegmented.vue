<template>
  <div class="seg" role="group" :aria-label="label">
    <button
      v-for="opt in options"
      :key="opt.value"
      type="button"
      :class="{ on: opt.value === modelValue }"
      :aria-pressed="opt.value === modelValue"
      :disabled="disabled"
      @click="$emit('update:modelValue', opt.value)"
    >{{ opt.label }}</button>
  </div>
</template>

<script setup>
// Controle segmentado (período, visão). options: [{ label, value }]
defineProps({
  modelValue: { type: [String, Number], default: '' },
  options: { type: Array, required: true },
  label: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
})
defineEmits(['update:modelValue'])
</script>

<style scoped>
.seg { display: inline-flex; padding: 3px; gap: 2px; background: var(--branco); border: 1px solid var(--borda-controle); border-radius: var(--radius-ui); max-width: 100%; overflow-x: auto; }
.seg button { min-height: 34px; padding: 0 0.75rem; border: 0; border-radius: 7px; background: transparent; font: 500 0.8125rem var(--fonte-principal); color: var(--slate-500); cursor: pointer; white-space: nowrap; }
.seg button:hover:not(.on):not(:disabled) { color: var(--slate-900); background: var(--slate-50); }
.seg button.on { background: var(--azul-50); color: var(--azul-principal); font-weight: 600; }
.seg button:disabled { cursor: not-allowed; opacity: 0.6; }
@media (max-width: 720px) { .seg { width: 100%; } .seg button { flex: 1; } }
</style>
