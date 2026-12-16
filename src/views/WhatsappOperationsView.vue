
<script setup>
import { computed, ref, reactive, watch, onMounted, onBeforeUnmount } from 'vue'
import { Activity, AlertTriangle, Clock3, Smartphone, Send, Wifi, RefreshCw } from 'lucide-vue-next'
import api from '@/utils/api'
import AppPageHeader from '@/components/global/AppPageHeader.vue'
import AppButton from '@/components/global/AppButton.vue'
import AppDataTable from '@/components/global/AppDataTable.vue'
import AppSegmented from '@/components/global/AppSegmented.vue'
import AppSelect from '@/components/global/AppSelect.vue'
import SearchInput from '@/components/global/SearchInput.vue'
import StatusBadge from '@/components/global/StatusBadge.vue'
import SkeletonLoader from '@/components/global/SkeletonLoader.vue'
import AppAlert from '@/components/global/AppAlert.vue'
import KPICard from '@/components/layout/KPICard.vue'
import AreaChart from '@/components/layout/charts/AreaChart.vue'
import WhatsappOperationDrawer from '@/components/pages/whatsapp/WhatsappOperationDrawer.vue'
import {
  OPERATIONS_API, periodOptions, statusOptions, buildOperationChart, operationStatus,
  operationDate, operationError, operationReason,
} from '@/utils/whatszuOperations'

const columns = [
  { key: 'name', label: 'Instância' }, { key: 'workspace', label: 'Workspace' },
  { key: 'status', label: 'Conexão', width: '190px' }, { key: 'updated_at', label: 'Última mudança', width: '175px' },
]
const eventColumns = [
  { key: 'category', label: 'Ocorrência' }, { key: 'instance_name', label: 'Instância' },
  { key: 'occurred_at', label: 'Horário', width: '175px' },
]
const hours = ref(24)
const search = ref('')
const status = ref('')
const overview = ref(null)
const overviewLoading = ref(true)
const overviewError = ref('')
const rows = ref([])
const listLoading = ref(true)
const listError = ref('')
const selected = ref(null)
const lastChecked = ref(null)
const paging = reactive({ page: 1, pages: 1, total: 0 })
let overviewRequest
let listRequest
let searchTimer
let refreshTimer

const sum = (key, names) => (overview.value?.[key] || [])
  .filter(row => !names || names.includes(row.status))
  .reduce((total, row) => total + row.total, 0)
const confirmed = computed(() => sum('messages', ['DELIVERED', 'READ', 'PLAYED']))
const graph = computed(() => buildOperationChart(
  overview.value?.activity, overview.value?.connections, hours.value, lastChecked.value?.getTime(),
))
const sends = computed(() => [
  { name: 'Registros de envio', data: graph.value.attempted },
  { name: 'Entregues ou lidas', data: graph.value.delivered },
])
const connectionSeries = computed(() => [{ name: 'Falhas de conexão', data: graph.value.errors }])

async function loadSummary(background = false) {
  overviewRequest?.abort()
  const controller = new AbortController()
  overviewRequest = controller
  if (!background || !overview.value) overviewLoading.value = true
  overviewError.value = ''
  try {
    const { data } = await api.get(OPERATIONS_API + '/resumo', {
      params: { hours: hours.value }, signal: controller.signal,
    })
    if (controller.signal.aborted) return
    overview.value = data
    lastChecked.value = new Date()
  } catch (error) {
    if (!controller.signal.aborted) overviewError.value = operationError(error)
  } finally {
    if (overviewRequest === controller) overviewLoading.value = false
  }
}

async function loadList(background = false) {
  listRequest?.abort()
  const controller = new AbortController()
  listRequest = controller
  if (!background || !rows.value.length) listLoading.value = true
  listError.value = ''
  try {
    const { data } = await api.get(OPERATIONS_API + '/instancias', {
      params: { search: search.value.trim(), status: status.value, offset: (paging.page - 1) * 30 },
      signal: controller.signal,
    })
    if (controller.signal.aborted) return
    if (paging.page > data.pages) {
      changePage(data.pages)
      return
    }
    rows.value = data.items
    paging.pages = data.pages
    paging.total = data.total
  } catch (error) {
    if (!controller.signal.aborted) listError.value = operationError(error)
  } finally {
    if (listRequest === controller) listLoading.value = false
  }
}

function refresh(background = false) {
  void loadSummary(background)
  void loadList(background)
}

function changePage(page) {
  paging.page = page
  void loadList()
}

function showInstance(row) {
  if (!row?.id) return
  selected.value = row
}

watch(hours, () => loadSummary())
watch(status, () => changePage(1))
watch(search, () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => changePage(1), 300)
})
onMounted(() => {
  refresh()
  refreshTimer = setInterval(() => {
    if (!document.hidden && !overviewLoading.value && !listLoading.value) refresh(true)
  }, 45000)
})
onBeforeUnmount(() => {
  clearInterval(refreshTimer)
  clearTimeout(searchTimer)
  overviewRequest?.abort()
  listRequest?.abort()
})
</script>

<template>
  <div class="ad-page">
    <AppPageHeader title="Operação do Whatszu" subtitle="Conexões, fila, entregas e erros de todos os workspaces.">
      <template #actions>
        <AppSegmented v-model="hours" :options="periodOptions" label="Período das métricas" />
        <AppButton :loading="overviewLoading || listLoading" @click="refresh()"><RefreshCw :size="16" /> Atualizar</AppButton>
      </template>
    </AppPageHeader>

    <AppAlert v-if="overviewError" tone="error" role="alert">{{ overviewError }}</AppAlert>
    <p v-if="lastChecked && !overviewError" class="ad-hint freshness" role="status">Atualizado em {{ operationDate(lastChecked) }} · horário de Brasília</p>

    <section v-if="overview || overviewLoading" class="ad-grid ad-grid-kpi" aria-label="Indicadores do Whatszu">
      <KPICard title="Conectadas" :value="sum('instances', ['ACTIVE'])" :icon="Wifi" tone="success" :loading="overviewLoading && !overview"
        :hint="sum('instances', ['RECONNECTING']) + ' reconectando · ' + sum('instances') + ' instâncias'" />
      <KPICard title="Entregues ou lidas" :value="confirmed" :icon="Send" :loading="overviewLoading && !overview"
        :hint="sum('messages', ['SENT']) + ' enviadas sem confirmação de entrega'" />
      <KPICard title="Falhas e expirações" :value="sum('messages', ['FAILED', 'EXPIRED'])" :icon="AlertTriangle"
        tone="danger" :loading="overviewLoading && !overview" />
      <KPICard title="Na fila" :value="sum('queue')" :icon="Clock3" :loading="overviewLoading && !overview"
        :hint="(overview?.queue || []).reduce((n, row) => n + row.overdue, 0) + ' com atraso acima de 10 min'" />
    </section>

    <section v-if="overview || overviewLoading" class="ad-grid ad-grid-2" aria-label="Gráficos">
      <article class="ad-card">
        <header class="ad-card-head"><div><h3>Envios por hora</h3><p>Registros de envio e confirmações de entrega</p></div></header>
        <div class="ad-card-body">
          <SkeletonLoader v-if="overviewLoading && !overview" width="100%" height="210px" />
          <AreaChart v-else bare height="210px" :categories="graph.labels" :series="sends" />
          <div v-if="overview" class="chart-legend ad-hint">
            <span><i class="dot" aria-hidden="true"></i> Registros de envio</span>
            <span><i class="dot alternate" aria-hidden="true"></i> Entregues ou lidas</span>
          </div>
        </div>
      </article>
      <article class="ad-card">
        <header class="ad-card-head"><div><h3>Falhas de conexão</h3><p>{{ graph.errors.reduce((sum, value) => sum + value, 0) }} ocorrências no gráfico</p></div></header>
        <div class="ad-card-body">
          <SkeletonLoader v-if="overviewLoading && !overview" width="100%" height="210px" />
          <AreaChart v-else bare height="210px" :categories="graph.labels" :series="connectionSeries" />
        </div>
      </article>
    </section>

    <section aria-labelledby="operations-instances">
      <div class="block-title"><h2 id="operations-instances">Instâncias</h2><span class="ad-hint">{{ paging.total }} encontradas</span></div>
      <AppDataTable :columns="columns" :rows="rows" row-key="id" :loading="listLoading" :error="listError"
        :pagination="paging" :empty-icon="Smartphone" empty-title="Nenhuma instância encontrada"
        empty-text="Revise o nome, o workspace ou o estado da conexão." clickable
        @row-click="showInstance" @page-change="changePage" @retry="loadList()">
        <template #filters>
          <div class="ad-toolbar ops-filters">
            <SearchInput v-model="search" class="ops-search" placeholder="Buscar por nome, workspace ou final do número" maxlength="80" />
            <AppSelect v-model="status" class="ops-status" :options="statusOptions" label="Estado da conexão" />
          </div>
        </template>
        <template #cell-name="{ row }">
          <div class="ad-row instance-cell">
            <span class="ad-ico info"><Smartphone :size="17" /></span>
            <span class="stacked"><strong>{{ row.name }}</strong><small v-if="row.phone_suffix">Final {{ row.phone_suffix }}</small></span>
          </div>
        </template>
        <template #cell-status="{ row }"><StatusBadge v-bind="operationStatus(row.status)" :live="row.status === 'RECONNECTING'" /></template>
        <template #cell-updated_at="{ row }"><span class="ad-num">{{ operationDate(row.updated_at) }}</span></template>
      </AppDataTable>
    </section>

    <section v-if="overview || overviewLoading" aria-labelledby="operations-events">
      <div class="block-title"><h2 id="operations-events">Erros recentes do gateway</h2></div>
      <AppDataTable :columns="eventColumns" :rows="overview?.errors || []" row-key="event_id"
        :loading="overviewLoading && !overview" :error="overviewError" :empty-icon="Activity"
        empty-title="Nenhuma falha no período" empty-text="As quedas e falhas de conexão aparecem aqui." @retry="loadSummary()">
        <template #cell-category="{ row }"><b>{{ operationReason(row.category, row.event) }}</b><small v-if="row.code" class="event-code">Cód. {{ row.code }}</small></template>
        <template #cell-instance_name="{ row }">
          <AppButton v-if="row.instance_id && row.instance_name" variant="ghost" size="sm"
            @click="showInstance({ id: row.instance_id, name: row.instance_name })">{{ row.instance_name }}</AppButton>
          <span v-else>Instância indisponível</span>
        </template>
        <template #cell-occurred_at="{ row }"><span class="ad-num">{{ operationDate(row.occurred_at) }}</span></template>
      </AppDataTable>
    </section>

    <WhatsappOperationDrawer v-if="selected" :key="selected.id" :instance="selected" :hours="hours" @close="selected = null" />
  </div>
</template>

<style scoped>
.freshness { margin: 0; }
.block-title { display: flex; align-items: center; justify-content: space-between; gap: .75rem; margin-bottom: .75rem; }
.block-title h2 { font-size: 1rem; margin: 0; font-weight: 650; color: var(--slate-900); }
.ops-filters { width: 100%; align-items: end; }
.ops-search { flex: 1 1 280px; max-width: 430px; }
.ops-status { flex: 0 1 220px; }
.stacked { display: grid; min-width: 0; gap: .125rem; }
.stacked strong { white-space: normal; overflow-wrap: anywhere; color: var(--slate-900); }
.stacked small, .event-code { color: var(--slate-500); font-size: .75rem; }
.event-code { margin-left: .5rem; }
.chart-legend { display: flex; flex-wrap: wrap; gap: .875rem; align-items: center; min-height: 1.25rem; padding-top: .5rem; }
.chart-legend span { display: inline-flex; align-items: center; gap: .375rem; }
.dot { width: .5rem; height: .5rem; display: inline-block; border-radius: var(--radius-pill); background: var(--azul-principal); }
.dot.alternate { background: var(--serie-2); }
@media (max-width: 720px) { .ops-search, .ops-status { flex: 1 1 100%; max-width: none; } }
</style>
