<script setup>
// Quais clínicas podem usar a Lia. Ver docs/LIA_ADMIN.md#liberação.
import { onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { RefreshCw, Sparkles } from 'lucide-vue-next'
import AppDataTable from '@/components/global/AppDataTable.vue'
import AppPageHeader from '@/components/global/AppPageHeader.vue'
import AppSelect from '@/components/global/AppSelect.vue'
import SearchInput from '@/components/global/SearchInput.vue'
import StatusBadge from '@/components/global/StatusBadge.vue'
import LiaAccessButton from '@/components/pages/lia/LiaAccessButton.vue'
import api from '@/utils/api'
import { formatDateTime } from '@/utils/liaFormat'

const STATUS_OPTIONS = [
  { value: '', label: 'Todas as clínicas' },
  { value: 'enabled', label: 'Com a Lia liberada' },
  { value: 'disabled', label: 'Sem a Lia' },
]
const columns = [
  { key: 'clinic', label: 'Clínica' },
  { key: 'plan', label: 'Plano', width: '140px' },
  { key: 'status', label: 'Lia', width: '140px' },
  { key: 'updatedAt', label: 'Última mudança', width: '200px' },
  { key: 'actions', label: '', width: '140px', align: 'right' },
]

const rows = ref([])
const summary = ref(null)
const pagination = reactive({ page: 1, pages: 1, total: 0 })
const loading = ref(true)
const error = ref('')
const search = ref('')
const status = ref('')
let sequence = 0
let timer

async function load(page = 1) {
  const current = ++sequence
  loading.value = true
  error.value = ''
  try {
    const { data } = await api.get('/lia/access', { params: { page, limit: 20, search: search.value.trim() || undefined, status: status.value || undefined } })
    if (current !== sequence) return
    rows.value = data.items ?? data.data // painel com ou sem o envelope da API v2
    summary.value = data.summary
    Object.assign(pagination, data.pagination)
  } catch (err) {
    if (current === sequence) error.value = err.response?.data?.message || 'Confira a internet e tente de novo.'
  } finally {
    if (current === sequence) loading.value = false
  }
}

// Troca só a linha: a lista não pula nem perde a página.
function changed(item) {
  const row = rows.value.find((entry) => entry.clinicId === item.clinicId)
  if (!row) return
  if (summary.value && row.enabled !== item.enabled) summary.value.enabled += item.enabled ? 1 : -1
  Object.assign(row, item)
}

watch(search, () => { clearTimeout(timer); timer = setTimeout(() => load(1), 350) })
watch(status, () => load(1))
onMounted(() => load())
onBeforeUnmount(() => { clearTimeout(timer); sequence++ })
</script>

<template>
  <div class="ad-page">
    <AppPageHeader title="Liberação da Lia" subtitle="Escolha quais clínicas podem usar a Lia.">
      <template #actions>
        <button class="ad-btn" type="button" :disabled="loading" @click="load(pagination.page)"><RefreshCw :size="16" /> Atualizar</button>
      </template>
    </AppPageHeader>

    <AppDataTable
      :columns="columns" :rows="rows" row-key="clinicId" :loading="loading" :pagination="pagination"
      :error="error" error-title="Não foi possível carregar as clínicas"
      :empty-icon="Sparkles" empty-title="Nenhuma clínica encontrada" empty-text="Mude a busca ou o filtro."
      @page-change="load" @retry="load(pagination.page)"
    >
      <template #filters>
        <div class="ad-toolbar filters">
          <SearchInput v-model="search" class="grow" placeholder="Buscar por clínica ou responsável" />
          <AppSelect v-model="status" :options="STATUS_OPTIONS" class="status-filter" />
          <span v-if="summary" class="count">{{ summary.enabled }} de {{ summary.total }} clínicas com a Lia</span>
        </div>
      </template>
      <template #cell-clinic="{ row }">
        <RouterLink :to="{ path: `/clinics/${row.clinicId}`, query: { tab: 'lia' } }" class="name">{{ row.clinicName }}</RouterLink>
        <small>{{ row.responsibleName }}</small>
      </template>
      <template #cell-plan="{ row }"><span class="ad-tag">{{ row.plan || '—' }}</span></template>
      <template #cell-status="{ row }"><StatusBadge :variant="row.enabled ? 'success' : 'neutral'" :label="row.enabled ? 'Liberada' : 'Desligada'" /></template>
      <template #cell-updatedAt="{ row }">
        <template v-if="row.updatedAt">{{ formatDateTime(row.updatedAt) }}<small v-if="row.updatedByName">por {{ row.updatedByName }}</small></template>
        <span v-else class="muted">—</span>
      </template>
      <template #cell-actions="{ row }"><LiaAccessButton :clinic="row" @changed="changed" /></template>
    </AppDataTable>
  </div>
</template>

<style scoped>
.filters { width: 100%; }
.filters .grow { max-width: 420px; }
.status-filter { width: 220px; }
.count { margin-left: auto; color: var(--slate-500); font-size: 0.84rem; }
.name { display: block; font-weight: 600; color: var(--slate-900); text-decoration: none; }
.name:hover { color: var(--azul-principal); }
small { display: block; font-size: 0.75rem; color: var(--slate-500); }
.muted { color: var(--slate-400); }
@media (max-width: 720px) { .filters .grow, .status-filter { width: 100%; max-width: none; } .count { margin-left: 0; } }
</style>
