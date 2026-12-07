<template>
  <section class="finance-kpis" aria-label="Indicadores financeiros">
    <template v-if="loading && !summary">
      <SkeletonLoader v-for="n in 4" :key="n" height="132px" radius="14px" />
    </template>
    <template v-else-if="summary">
      <KPICard
        title="Receita no período"
        :value="formatCents(summary.revenue.net)"
        :icon="Wallet"
        :hint="`Pago ${formatCents(summary.revenue.paid)} − reembolsado ${formatCents(summary.revenue.refunded)}`"
      />
      <KPICard
        title="Novas assinaturas"
        :value="summary.newSubscriptions.count"
        :icon="UserPlus"
        :hint="withinText"
        :tone="summary.newSubscriptions.withinWithdrawal ? 'success' : 'neutral'"
      />
      <KPICard
        title="Reembolsos no período"
        :value="`${summary.refunds.count} · ${formatCents(summary.refunds.amount)}`"
        :icon="RotateCcw"
        :hint="reasonsText"
      />
      <KPICard
        title="Inadimplentes"
        :value="summary.overdue.count"
        :icon="AlertTriangle"
        :hint="overdueText"
        :tone="summary.overdue.count ? 'danger' : 'neutral'"
      />
    </template>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { Wallet, UserPlus, RotateCcw, AlertTriangle } from 'lucide-vue-next'
import KPICard from '@/components/layout/KPICard.vue'
import SkeletonLoader from '@/components/global/SkeletonLoader.vue'
import { formatCents } from '@/utils/finance'
import { overdueShort } from '@/utils/overdue'

const props = defineProps({
  summary: { type: Object, default: null },
  loading: { type: Boolean, default: false },
})

const REASON_COUNT_LABELS = {
  duplicate: ['duplicidade', 'duplicidades'],
  withdrawal: ['arrependimento', 'arrependimentos'],
  customer_request: ['pedido do cliente', 'pedidos do cliente'],
  other: ['outro motivo', 'outros motivos'],
}

const withinText = computed(() => {
  const n = props.summary?.newSubscriptions?.withinWithdrawal || 0
  if (!n) return 'Nenhuma no prazo de 7 dias (CDC)'
  return `${n} ainda no prazo de 7 dias (CDC)`
})

const reasonsText = computed(() => {
  const byReason = props.summary?.refunds?.byReason || {}
  const parts = Object.entries(byReason).map(([reason, row]) => {
    const [one, many] = REASON_COUNT_LABELS[reason] || ['sem motivo', 'sem motivo']
    return `${row.count} ${row.count === 1 ? one : many}`
  })
  return parts.length ? parts.join(', ') : 'Nenhum reembolso'
})

const overdueText = computed(() => {
  const days = props.summary?.overdue?.oldestDays
  return days == null ? 'Nenhuma clínica em atraso' : `Mais antigo atrasado ${overdueShort(days)}`
})
</script>

<style scoped>
.finance-kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
@media (max-width: 1100px) { .finance-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 720px) { .finance-kpis { gap: 0.75rem; }
  gap: 1rem;
}
</style>
