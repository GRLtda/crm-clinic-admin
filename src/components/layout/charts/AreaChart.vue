<template>
  <div class="chart-card" :class="{ bare }">
    <div v-if="!bare" class="chart-header">
      <h3 class="chart-title">{{ title }}</h3>
    </div>
    <div class="chart-body" :style="bare ? { height, minHeight: height } : null">
      <Line :data="chartData" :options="chartOptions" />
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js'
import { Line } from 'vue-chartjs'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

const props = defineProps({
  title: {
    type: String,
    default: 'Gráfico'
  },
  // Sem cartão nem título: o gráfico preenche o painel que o contém.
  bare: { type: Boolean, default: false },
  height: { type: String, default: '240px' },
  categories: {
    type: Array,
    default: () => []
  },
  series: {
    type: Array,
    default: () => []
  }
})

// Gradient Helper (moved to local scope or utility if shared later)
const getGradient = (ctx, chartArea, colorStart, colorEnd) => {
  const gradient = ctx.createLinearGradient(0, chartArea.bottom, 0, chartArea.top)
  gradient.addColorStop(0, colorStart)
  gradient.addColorStop(1, colorEnd)
  return gradient
}

// Ordem fixa das séries (validada para daltonismo) — docs/STYLE_GUIDE.md › Gráficos.
const SERIES = ['#0057ff', '#e8590c', '#0f9d8a', '#9b5de5']
const hexA = (hex, a) => {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
}

const chartData = computed(() => {
  return {
    labels: props.categories,
    datasets: props.series.map((s, i) => {
      const color = s.color || SERIES[i % SERIES.length]
      return {
        label: s.name,
        data: s.data,
        borderColor: color,
        borderWidth: 2,
        backgroundColor: (context) => {
          const { ctx, chartArea } = context.chart
          if (!chartArea || i > 0) return 'transparent'
          return getGradient(ctx, chartArea, hexA(color, 0), hexA(color, 0.16))
        },
        tension: 0.35,
        fill: i === 0,
        pointRadius: 0,
        pointHoverRadius: 5,
        pointHitRadius: 12,
        pointBackgroundColor: color,
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
      }
    }),
  }
})

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: '#fff',
      titleColor: '#1e293b',
      bodyColor: '#475569',
      borderColor: '#e2e8f0',
      borderWidth: 1,
      padding: 12,
      cornerRadius: 8,
      displayColors: props.series.length > 1,
      titleFont: { family: "'DM Sans', sans-serif", weight: '600' },
      bodyFont: { family: "'DM Sans', sans-serif" },
    }
  },
  scales: {
    y: {
      beginAtZero: true,
      grid: {
        color: '#edf2f7'
      },
      ticks: {
        font: { family: "'DM Sans', sans-serif", size: 11 },
        color: '#64748b'
      },
      border: { display: false }
    },
    x: {
      grid: { display: false },
      ticks: {
        font: { family: "'DM Sans', sans-serif", size: 11 },
        color: '#64748b'
      },
      border: { display: false }
    }
  },
  interaction: {
    intersect: false,
    mode: 'index',
  }
}))
</script>

<style scoped>
.chart-card { background: var(--branco); border: 1px solid var(--borda-superficie); border-radius: var(--radius-card); box-shadow: var(--shadow-card); display: flex; flex-direction: column; height: 100%; min-width: 0; }
.chart-card.bare { background: transparent; border: 0; border-radius: 0; box-shadow: none; }
.chart-header { padding: 1rem 1.25rem; border-bottom: 1px solid var(--borda-separacao); }
.chart-title { font-size: 0.9375rem; font-weight: 600; color: var(--slate-900); margin: 0; }
.chart-body { flex-grow: 1; min-height: 260px; position: relative; padding: 1.25rem; }
.chart-card.bare .chart-body { padding: 0; }
</style>
