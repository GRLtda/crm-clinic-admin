<template>
  <div class="kpi-card" :class="{ 'is-loading': loading }">
    <div class="kpi-top">
      <span class="kpi-title">{{ title }}</span>
      <span v-if="icon" class="kpi-icon" :class="`tone-${iconTone}`"><component :is="icon" :size="18" /></span>
    </div>
    <template v-if="loading">
      <SkeletonLoader width="60%" height="28px" />
      <SkeletonLoader width="40%" height="12px" />
    </template>
    <template v-else>
      <span class="kpi-value ad-num">{{ value }}</span>
      <div v-if="trend || hint || $slots.default" class="kpi-foot">
        <span v-if="trend" class="ad-delta" :class="trend > 0 ? 'up' : 'down'">
          <component :is="trend > 0 ? ArrowUpRight : ArrowDownRight" :size="14" />{{ Math.abs(trend) }}%
        </span>
        <span v-if="hint" class="kpi-hint" :class="`tone-${tone}`">{{ hint }}</span>
        <slot />
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { ArrowUpRight, ArrowDownRight } from 'lucide-vue-next'
import SkeletonLoader from '../global/SkeletonLoader.vue'

const props = defineProps({
  title: String,
  value: [String, Number],
  icon: [Object, Function],
  trend: { type: Number, default: 0 },
  // Linha pequena abaixo do valor (ex.: "2 vencem em 7 dias"); `tone` colore a dica e o ícone.
  hint: { type: String, default: '' },
  tone: { type: String, default: 'neutral' }, // neutral | success | warning | danger | violet
  loading: { type: Boolean, default: false },
})
const iconTone = computed(() => (props.tone === 'neutral' ? 'info' : props.tone))
</script>

<style scoped>
.kpi-card { background: var(--branco); border: 1px solid var(--borda-superficie); border-radius: var(--radius-card); box-shadow: var(--shadow-card); padding: 1.125rem 1.25rem; display: flex; flex-direction: column; gap: 0.625rem; min-width: 0; }
.kpi-top { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
.kpi-title { font-size: 0.8125rem; font-weight: 500; color: var(--slate-500); }
.kpi-icon { width: 34px; height: 34px; border-radius: var(--radius-ui); display: grid; place-items: center; flex: none; }
.tone-info { background: var(--azul-50); color: var(--azul-principal); }
.kpi-icon.tone-success { background: #ecfdf5; color: var(--sucesso-texto); }
.kpi-icon.tone-warning { background: #fffbeb; color: var(--atencao-texto); }
.kpi-icon.tone-danger { background: #fef2f2; color: var(--erro-texto); }
.kpi-icon.tone-violet { background: var(--roxo-fundo); color: var(--roxo-texto); }
.kpi-value { font-size: 1.75rem; font-weight: 600; color: var(--gray-900); letter-spacing: -0.02em; line-height: 1.1; overflow-wrap: anywhere; }
.kpi-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; font-size: 0.78rem; color: var(--slate-500); }
.kpi-hint.tone-success { color: var(--sucesso-texto); font-weight: 500; }
.kpi-hint.tone-warning { color: var(--atencao-texto); font-weight: 500; }
.kpi-hint.tone-danger { color: var(--erro-texto); font-weight: 500; }
@media (max-width: 720px) {
  .kpi-card { padding: 0.875rem; }
  .kpi-value { font-size: 1.375rem; }
  .kpi-icon { width: 30px; height: 30px; }
}
</style>
