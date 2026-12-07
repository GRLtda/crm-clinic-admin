<template>
  <div class="state-cell" :class="{ 'is-error': tone === 'error' }" :role="tone === 'error' ? 'alert' : undefined">
    <slot name="illustration">
      <span class="disc"><component :is="icon" v-if="icon" :size="24" /></span>
    </slot>
    <h3 class="state-title">{{ title }}</h3>
    <p v-if="text" class="state-text">{{ text }}</p>
    <div v-if="$slots.actions" class="state-actions"><slot name="actions" /></div>
  </div>
</template>

<script setup>
// Estado vazio / erro: título curto + uma frase + (opcional) ação. Ver docs/STYLE_GUIDE.md.
defineProps({
  title: { type: String, required: true },
  text: { type: String, default: '' },
  icon: { type: [Object, Function], default: null },
  tone: { type: String, default: 'neutral' }, // neutral | error
})
</script>

<style scoped>
.state-cell { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 0.625rem; padding: 3rem 1.5rem; }
.disc { width: 64px; height: 64px; border-radius: 999px; background: #f0f4fc; color: #6b95ed; display: grid; place-items: center; box-shadow: 0 0 0 8px #f6f8fd; margin-bottom: 0.5rem; }
.is-error .disc { background: #fef2f2; color: var(--erro-texto); box-shadow: 0 0 0 8px #fff7f7; }
.state-title { font-size: 1rem; font-weight: 600; color: var(--gray-900); margin-top: 0.5rem; }
.state-text { font-size: 0.875rem; color: var(--cinza-texto); max-width: 360px; }
.state-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5rem; margin-top: 0.5rem; }
</style>
