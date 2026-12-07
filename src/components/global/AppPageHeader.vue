<template>
  <header class="page-heading">
    <div class="heading-text">
      <h1>{{ title }}</h1>
      <p v-if="subtitle">{{ subtitle }}</p>
    </div>
    <div v-if="$slots.actions" class="heading-actions"><slot name="actions" /></div>
  </header>
</template>

<script setup>
/**
 * Cabeçalho padrão das páginas: título (26px) + subtítulo + ações à direita.
 * O ícone saiu do visual no novo estilo (o menu já mostra o ícone da área);
 * a prop continua aceita para não quebrar quem passa. Ver docs/STYLE_GUIDE.md.
 */
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  icon: { type: [Object, Function], default: null },
})
</script>

<style scoped>
.page-heading { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 1rem; margin-bottom: 1.5rem; }
.heading-text { min-width: 0; }
.heading-text h1 { font-size: 1.625rem; font-weight: 650; color: var(--slate-900); letter-spacing: -0.01em; line-height: 1.2; }
.heading-text p { font-size: 0.875rem; color: var(--slate-500); margin-top: 0.25rem; }
.heading-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.625rem; }
@media (max-width: 720px) {
  .page-heading { margin-bottom: 1.125rem; }
  .heading-text h1 { font-size: 1.375rem; }
  .heading-actions { width: 100%; }
  .heading-actions > :deep(*) { flex: 1; }
}
</style>
