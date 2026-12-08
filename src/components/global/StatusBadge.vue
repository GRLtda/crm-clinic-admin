<template>
  <span :class="['status-badge', `variant-${variant}`, { live }]">{{ label }}</span>
</template>

<script setup>
// Status sempre com palavra + cor (nunca só cor). Ver docs/STYLE_GUIDE.md.
// `live`: o ponto pulsa devagar para algo em andamento (ex.: disparo Enviando).
defineProps({
  variant: { type: String, default: 'neutral' }, // success | danger | warning | neutral | info | violet
  label: { type: String, required: true },
  live: { type: Boolean, default: false },
})
</script>

<style scoped>
.status-badge { display: inline-flex; align-items: center; gap: 5px; height: 24px; padding: 0 9px; border-radius: var(--radius-pill); font-size: 0.75rem; font-weight: 600; white-space: nowrap; }
.status-badge::before { content: ''; width: 6px; height: 6px; border-radius: 999px; background: currentColor; flex: none; }
.variant-success { background: var(--sucesso-fundo); color: var(--sucesso-texto); }
.variant-warning { background: var(--atencao-fundo); color: var(--atencao-texto); }
.variant-danger { background: var(--erro-fundo); color: var(--erro-texto); }
.variant-info { background: var(--azul-50); color: var(--azul-principal); }
.variant-violet { background: var(--roxo-fundo); color: var(--roxo-texto); }
.variant-neutral { background: var(--slate-100); color: var(--slate-500); }
.live::before { width: 8px; height: 8px; animation: badge-pulse 2s ease-in-out infinite; }
@keyframes badge-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
@media (prefers-reduced-motion: reduce) { .live::before { animation: none; } }
</style>
