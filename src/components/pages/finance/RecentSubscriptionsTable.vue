<template>
  <AppDataTable
    :columns="columns"
    :rows="rows"
    row-key="clinicId"
    :loading="loading"
    :pagination="pagination"
    clickable
    height="calc(100vh - 30rem)"
    empty-title="Nenhuma assinatura recente"
    empty-text="Ajuste o período ou os filtros."
    @row-click="$emit('open-clinic', $event)"
    @page-change="$emit('page-change', $event)"
  >
    <template #filters>
      <SearchInput v-model="search" placeholder="Buscar por nome ou CNPJ" class="filter-search" />
      <div class="filter-select">
        <AppSelect v-model="filters.status" :options="statusOptions" default-option="Todos os status" @update:model-value="$emit('filter')" />
      </div>
      <div class="filter-select">
        <AppSelect v-model="filters.plan" :options="planOptions" default-option="Todos os planos" @update:model-value="$emit('filter')" />
      </div>
      <label class="within-toggle">
        <input v-model="filters.withinWithdrawal" type="checkbox" @change="$emit('filter')" />
        Somente dentro do prazo legal
      </label>
    </template>

    <template #cell-name="{ row }">
      <div class="clinic-cell">
        <span class="initial" aria-hidden="true">{{ initial(row.name) }}</span>
        <span class="clinic-text">
          <strong>{{ row.name }}</strong>
          <small v-if="row.cnpj">{{ row.cnpj }}</small>
        </span>
      </div>
    </template>
    <template #cell-plan="{ row }">{{ row.planLabel }}</template>
    <template #cell-value="{ row }"><span class="num">{{ formatCents(row.monthlyAmount) }}</span></template>
    <template #cell-status="{ row }">
      <StatusBadge :variant="statusVariant(row)" :label="statusLabel(row)" />
    </template>
    <template #cell-start="{ row }"><span class="nowrap">{{ formatDate(row.contractedAt || row.createdAt) }}</span></template>
    <template #cell-lastPaid="{ row }"><span class="nowrap">{{ formatDate(row.lastPaidAt) }}</span></template>
    <template #cell-withdrawal="{ row }"><WithdrawalBadge :withdrawal="row.withdrawal" compact /></template>
  </AppDataTable>
</template>

<script setup>
import { ref, watch } from 'vue'
import AppDataTable from '@/components/global/AppDataTable.vue'
import SearchInput from '@/components/global/SearchInput.vue'
import AppSelect from '@/components/global/AppSelect.vue'
import StatusBadge from '@/components/global/StatusBadge.vue'
import WithdrawalBadge from './WithdrawalBadge.vue'
import { formatCents, formatDate, SUBSCRIPTION_STATUS } from '@/utils/finance'
import { overdueLabel } from '@/utils/overdue'

const props = defineProps({
  rows: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  pagination: { type: Object, default: null },
  // reactive({ search, status, plan, withinWithdrawal }) da store
  filters: { type: Object, required: true },
})
const emit = defineEmits(['open-clinic', 'page-change', 'filter'])

const columns = [
  { key: 'name', label: 'Clínica', skeletonWidth: '80%' },
  { key: 'plan', label: 'Plano' },
  { key: 'value', label: 'Valor' },
  { key: 'status', label: 'Status' },
  { key: 'start', label: 'Início' },
  { key: 'lastPaid', label: 'Último pagamento' },
  { key: 'withdrawal', label: 'Arrependimento (CDC)' },
]
const statusOptions = [
  { value: '', label: 'Todos os status' },
  { value: 'active', label: 'Ativa' },
  { value: 'trialing', label: 'Em teste' },
  { value: 'overdue', label: 'Atrasada' },
  { value: 'canceled', label: 'Cancelada' },
]
const planOptions = [
  { value: '', label: 'Todos os planos' },
  { value: 'basic', label: 'Essencial' },
  { value: 'premium', label: 'Equipe' },
  { value: 'enterprise', label: 'Enterprise' },
  { value: 'enterprise_plus', label: 'Enterprise Plus' },
]

// Busca com espera curta para não disparar uma requisição por tecla.
const search = ref(props.filters.search)
let timer
watch(search, (value) => {
  clearTimeout(timer)
  timer = setTimeout(() => {
    props.filters.search = value.trim()
    emit('filter')
  }, 350)
})

const initial = (name = '') => name.replace(/^(Clínica|Clinica|Instituto|Centro Médico|Odonto|Fisio)\s+/i, '').charAt(0).toUpperCase() || '?'
const statusLabel = (row) => {
  if (row.overdue) return overdueLabel(row.overdue)
  return SUBSCRIPTION_STATUS[row.subscriptionStatus]?.label || 'Sem assinatura'
}
const statusVariant = (row) => {
  const variant = SUBSCRIPTION_STATUS[row.subscriptionStatus]?.variant || 'neutral'
  return variant === 'info' ? 'neutral' : variant
}
</script>

<style scoped>
/* normalize.css aplica appearance: none em todo input; aqui o controle nativo precisa aparecer. */
input[type='checkbox'],
input[type='radio'] {
  -moz-appearance: auto !important;
  appearance: auto;
}
.filter-search { flex: 1 1 240px; }
.filter-select { flex: 0 1 200px; min-width: 170px; }
.within-toggle {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 44px;
  font-size: 0.875rem;
  color: var(--gray-700);
  cursor: pointer;
}
.within-toggle input { width: 18px; height: 18px; accent-color: var(--sucesso-texto); }
.clinic-cell { display: flex; align-items: center; gap: 0.625rem; }
.initial {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  border-radius: 10px;
  background: var(--azul-50);
  color: var(--azul-principal);
  font-weight: 600;
}
.clinic-text { display: flex; flex-direction: column; text-align: left; }
.clinic-text strong { font-weight: 500; color: var(--gray-900); }
.clinic-text small { font-size: 0.75rem; color: var(--slate-500); }
.num { font-variant-numeric: tabular-nums; white-space: nowrap; }
.nowrap { white-space: nowrap; }
</style>
