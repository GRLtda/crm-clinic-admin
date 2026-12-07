<template>
  <AppDataTable
    :columns="columns"
    :rows="rows"
    row-key="chargeId"
    :loading="loading"
    :pagination="pagination"
    height="calc(100vh - 30rem)"
    empty-title="Nenhuma cobrança no período"
    empty-text="Ajuste o período ou a busca."
    @page-change="$emit('page-change', $event)"
  >
    <template #filters>
      <SearchInput v-model="search" placeholder="Clínica, fatura ou cartão" class="filter-search" />
      <span v-if="duplicates" class="dup-banner">
        <AlertTriangle :size="16" aria-hidden="true" />
        {{ duplicates === 1 ? '1 possível duplicidade' : `${duplicates} possíveis duplicidades` }} no período
      </span>
      <span v-if="truncated" class="truncated-note">Mostrando as 1.000 cobranças mais recentes; reduza o período.</span>
    </template>

    <template #cell-date="{ row }">
      <div class="stack">
        <span class="nowrap">{{ formatDate(row.paidAt) }}</span>
        <small>{{ formatTime(row.paidAt) }}</small>
      </div>
    </template>
    <template #cell-clinic="{ row }">
      <div class="stack">
        <button v-if="row.clinicId" type="button" class="link-btn" @click="$emit('open-clinic', row)">{{ row.clinicName }}</button>
        <span v-else class="muted">Cliente sem clínica</span>
        <small>{{ chargeDescription(row) }}</small>
        <span v-if="isDuplicate(row)" class="chip chip-dup" aria-label="Possível cobrança duplicada">Possível duplicidade</span>
      </div>
    </template>
    <template #cell-amount="{ row }">
      <div class="stack">
        <span class="num">{{ formatCents(row.amount) }}</span>
        <small class="nowrap">{{ cardLabel(row.card) }}</small>
        <small v-if="row.amountRefunded" class="refunded">− {{ formatCents(row.amountRefunded) }} reembolsado</small>
      </div>
    </template>
    <template #cell-status="{ row }">
      <span class="chip" :class="`chip-${statusOf(row).variant}`" :aria-label="`Status: ${statusOf(row).label}`">{{ statusOf(row).label }}</span>
    </template>
    <template #cell-actions="{ row }">
      <div class="actions">
        <a v-if="row.receiptUrl" :href="row.receiptUrl" target="_blank" rel="noopener noreferrer" class="ad-btn sm">Ver recibo</a>
        <button v-if="row.refundable && canRefund" type="button" class="ad-btn sm danger-soft" @click="$emit('refund', row)">Reembolsar</button>
      </div>
    </template>
  </AppDataTable>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { AlertTriangle } from 'lucide-vue-next'
import AppDataTable from '@/components/global/AppDataTable.vue'
import SearchInput from '@/components/global/SearchInput.vue'
import { formatCents, formatDate, cardLabel, chargeDescription, CHARGE_STATUS, TIMEZONE } from '@/utils/finance'

const props = defineProps({
  rows: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  pagination: { type: Object, default: null },
  duplicates: { type: Number, default: 0 },
  truncated: { type: Boolean, default: false },
  filters: { type: Object, required: true },
  canRefund: { type: Boolean, default: false },
})
const emit = defineEmits(['refund', 'open-clinic', 'page-change', 'filter'])

const columns = [
  { key: 'date', label: 'Data' },
  { key: 'clinic', label: 'Clínica e fatura', skeletonWidth: '80%' },
  { key: 'amount', label: 'Valor e método' },
  { key: 'status', label: 'Status' },
  { key: 'actions', label: 'Ações', align: 'right' },
]
const formatTime = (value) => (value ? new Date(value).toLocaleTimeString('pt-BR', { timeZone: TIMEZONE, hour: '2-digit', minute: '2-digit' }) : '')

// A cobrança original de um par também recebe o selo de duplicidade.
const twinIds = computed(() => new Set(props.rows.flatMap((row) => (row.duplicateOf ? [row.chargeId, row.duplicateOf] : []))))
const isDuplicate = (row) => twinIds.value.has(row.chargeId)
const statusOf = (row) => CHARGE_STATUS[row.status] || { label: row.status, variant: 'neutral' }

const search = ref(props.filters.search)
let timer
watch(search, (value) => {
  clearTimeout(timer)
  timer = setTimeout(() => {
    props.filters.search = value.trim()
    emit('filter')
  }, 350)
})
</script>

<style scoped>
.filter-search { flex: 1 1 240px; max-width: 420px; }
.dup-banner {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin-left: auto;
  padding: 0.5rem 0.75rem;
  border-radius: 10px;
  background: #fef3c7;
  color: var(--atencao-texto);
  font-size: 0.8125rem;
  font-weight: 500;
}
.truncated-note { font-size: 0.8125rem; color: var(--slate-500); }
.nowrap { white-space: nowrap; }
.muted { color: var(--slate-500); }
.link-btn {
  padding: 0;
  border: 0;
  background: none;
  color: var(--gray-900);
  font: inherit;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
}
.link-btn:hover { color: var(--azul-hover); text-decoration: underline; }
.stack { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; }
.stack small { font-size: 0.75rem; color: var(--slate-500); }
.num { font-variant-numeric: tabular-nums; white-space: nowrap; }
.stack .refunded { color: #5b21b6; white-space: nowrap; }
.chip {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
  white-space: nowrap;
}
.chip-dup { padding: 2px 8px; background: #fef3c7; color: var(--atencao-texto); font-size: 0.6875rem; }
.chip-success { background: var(--sucesso-fundo); color: var(--sucesso-texto); }
.chip-refund { background: var(--roxo-fundo); color: #5b21b6; }
.chip-danger { background: #fee2e2; color: var(--erro-texto); }
.chip-warning { background: #fef3c7; color: var(--atencao-texto); }
.chip-neutral { background: var(--slate-100); color: var(--slate-600); }
.actions { display: inline-flex; gap: 6px; justify-content: flex-end; white-space: nowrap; }
.btn-outline,
.btn-refund {
  display: inline-flex;
  align-items: center;
  height: 36px;
  padding: 0 12px;
  border-radius: 8px;
  font-size: 0.8125rem;
  text-decoration: none;
  cursor: pointer;
}
.btn-outline { border: 1px solid var(--borda-superficie); color: var(--gray-700); background: #fff; font-weight: 500; }
.btn-outline:hover { background: var(--slate-50); }
.btn-refund { border: 0; background: #fef2f2; color: var(--erro-texto); font-weight: 600; font-family: inherit; }
.btn-refund:hover { background: #fee2e2; }
</style>
