<template>
    <div class="search-input-wrapper">
      <Search :size="18" class="search-icon" />
      <input
        type="search"
        :aria-label="ariaLabel || placeholder"
        :placeholder="placeholder"
        :value="modelValue"
        @input="$emit('update:modelValue', $event.target.value)"
        class="search-input"
      />
    </div>
  </template>
  
  <script setup>
  import { Search } from 'lucide-vue-next'
  
  defineProps({
    modelValue: {
      type: String,
      default: ''
    },
    placeholder: {
      type: String,
      default: 'Buscar...'
    },
    ariaLabel: { type: String, default: '' }
  })
  
  defineEmits(['update:modelValue'])
  </script>
  
  <style scoped>
.search-input-wrapper { position: relative; width: 320px; max-width: 100%; }
.search-icon { position: absolute; top: 50%; left: 0.75rem; transform: translateY(-50%); color: var(--slate-400); pointer-events: none; }
.search-input {
  width: 100%; min-height: 42px; padding: 0 0.875rem 0 2.375rem; font: inherit; font-size: 0.875rem; color: var(--slate-900);
  background: var(--branco); border: 1px solid var(--borda-controle); border-radius: var(--radius-md); transition: border-color .15s, box-shadow .15s;
}
.search-input:hover { border-color: var(--borda-hover); }
.search-input:focus { outline: none; border-color: var(--azul-principal); box-shadow: var(--shadow-foco); }
.search-input::placeholder { color: var(--slate-400); }
@media (max-width: 720px) { .search-input-wrapper { width: 100%; } }
</style>
