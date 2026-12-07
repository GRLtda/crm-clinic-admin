<template>
  <div class="chart-card" :class="{ bare }">
    <div v-if="!bare && (title || subtitle)" class="chart-header">
      <h3 class="chart-title">{{ title }}</h3>
      <p v-if="subtitle" class="chart-subtitle">{{ subtitle }}</p>
    </div>
    <div class="chart-content">
      <p v-if="!total" class="chart-empty">Sem dados no período.</p>
      <template v-else>
        <div class="canvas-wrapper" role="img" :aria-label="ariaLabel">
          <Doughnut :data="chartData" :options="chartOptions" />
          <div class="center" aria-hidden="true">
            <span class="center-value ad-num">{{ fmt(total) }}</span>
            <span class="center-label">{{ centerLabel }}</span>
          </div>
        </div>
        <ul class="custom-legend">
          <li v-for="item in items" :key="item.label" class="legend-item">
            <span class="legend-name"><i class="legend-dot" :style="{ background: item.color }"></i>{{ item.label }}</span>
            <span class="ad-num"><b>{{ fmt(item.value) }}</b> <span class="pct">· {{ item.percentage }}</span></span>
          </li>
        </ul>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'
import { Doughnut } from 'vue-chartjs'

ChartJS.register(ArcElement, Tooltip, Legend)

/**
 * Rosca com total no centro e legenda ranqueada (valor · %).
 * Cores na ordem fixa da paleta; a partir da 5ª fatia tudo vira "Outros" (cinza).
 */
const props = defineProps({
  title: String,
  subtitle: { type: String, default: '' },
  labels: { type: Array, default: () => [] },
  series: { type: Array, default: () => [] },
  colors: { type: Array, default: null },
  centerLabel: { type: String, default: 'total' },
  bare: { type: Boolean, default: false },
})

const PALETTE = ['#0057ff', '#e8590c', '#0f9d8a', '#9b5de5']
const NEUTRAL = '#94a3b8'
const fmt = (n) => new Intl.NumberFormat('pt-BR').format(n || 0)

const items = computed(() => {
  const rows = props.labels.map((label, i) => ({ label, value: props.series[i] || 0, color: props.colors?.[i] })).filter((r) => r.value > 0)
  if (!props.colors) rows.sort((a, b) => b.value - a.value)
  let list = rows
  if (!props.colors && rows.length > 5) {
    const rest = rows.slice(4).reduce((acc, r) => acc + r.value, 0)
    list = [...rows.slice(0, 4), { label: 'Outros', value: rest }]
  }
  const sum = list.reduce((a, r) => a + r.value, 0)
  return list.map((r, i) => ({
    ...r,
    color: r.color || (r.label === 'Outros' ? NEUTRAL : PALETTE[i] || NEUTRAL),
    percentage: sum ? `${((r.value / sum) * 100).toFixed(1).replace('.', ',')}%` : '0%',
  }))
})
const total = computed(() => items.value.reduce((a, r) => a + r.value, 0))
const ariaLabel = computed(() => `${props.title || 'Distribuição'}: ${items.value.map((r) => `${r.label} ${r.value}`).join(', ')}`)

const chartData = computed(() => ({
  labels: items.value.map((r) => r.label),
  datasets: [{ data: items.value.map((r) => r.value), backgroundColor: items.value.map((r) => r.color), borderColor: '#fff', borderWidth: 2, hoverOffset: 4 }],
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '72%',
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: '#fff', titleColor: '#0f172a', bodyColor: '#475569', borderColor: '#e9edf3', borderWidth: 1, padding: 12, cornerRadius: 8,
      titleFont: { family: "'DM Sans', sans-serif", weight: '600' }, bodyFont: { family: "'DM Sans', sans-serif" },
    },
  },
}
</script>

<style scoped>
.chart-card { background: var(--branco); border: 1px solid var(--borda-superficie); border-radius: var(--radius-card); box-shadow: var(--shadow-card); display: flex; flex-direction: column; height: 100%; min-width: 0; }
.chart-card.bare { background: transparent; border: 0; border-radius: 0; box-shadow: none; }
.chart-header { padding: 1rem 1.25rem; border-bottom: 1px solid var(--borda-separacao); }
.chart-title { font-size: 0.9375rem; font-weight: 600; color: var(--slate-900); margin: 0; }
.chart-subtitle { font-size: 0.78rem; color: var(--slate-500); margin-top: 2px; }
.chart-content { padding: 1.25rem; display: flex; flex-direction: column; gap: 1.125rem; flex: 1; }
.bare .chart-content { padding: 0; }
.canvas-wrapper { position: relative; height: 168px; display: flex; justify-content: center; }
.center { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: none; }
.center-value { font-size: 1.5rem; font-weight: 600; color: var(--gray-900); letter-spacing: -0.02em; line-height: 1.1; }
.center-label { font-size: 0.75rem; color: var(--slate-500); }
.custom-legend { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.625rem; }
.legend-item { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; font-size: 0.84rem; color: var(--slate-700); }
.legend-name { display: inline-flex; align-items: center; gap: 0.5rem; min-width: 0; }
.legend-dot { width: 8px; height: 8px; border-radius: 3px; flex: none; }
.legend-item b { font-weight: 600; color: var(--slate-900); }
.pct { color: var(--slate-500); }
.chart-empty { margin: auto; padding: 2rem 0; font-size: 0.875rem; color: var(--slate-500); }
</style>
