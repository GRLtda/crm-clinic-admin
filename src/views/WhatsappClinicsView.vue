<script setup>
import { ref, reactive, watch, onBeforeUnmount } from 'vue'
import { RefreshCw, Smartphone, Wifi, WifiOff, QrCode, PauseCircle, TriangleAlert } from 'lucide-vue-next'
import api from '@/utils/api'
import AppPageHeader from '@/components/global/AppPageHeader.vue'
import AppDataTable from '@/components/global/AppDataTable.vue'
import StatusBadge from '@/components/global/StatusBadge.vue'
import SearchInput from '@/components/global/SearchInput.vue'
import AppSelect from '@/components/global/AppSelect.vue'
import KPICard from '@/components/layout/KPICard.vue'
import WhatsappClinicDrawer from '@/components/pages/whatsapp/WhatsappClinicDrawer.vue'
import { STATUS_OPTIONS, statusBadge, formatWhen, timeAgo, formatPhone, whatsappError } from '@/utils/whatsappClinics'

const columns = [
  { key: 'clinic', label: 'Clínica' },
  { key: 'status', label: 'Status', width: '170px' },
  { key: 'account', label: 'Conta do WhatsApp' },
  { key: 'connectedAt', label: 'Conectou em', width: '170px' },
  { key: 'lastDisconnectedAt', label: 'Última desconexão', width: '170px' },
  { key: 'failures', label: 'Falhas (7 dias)', width: '130px', align: 'right' },
]

const rows = ref([])
const summary = ref(null)
const windowDays = ref(7)
const loading = ref(true)
const error = ref('')
const search = ref('')
const status = ref('')
const pagination = reactive({ page: 1, pages: 1, total: 0 })
const selected = ref(null)
let requestId = 0
let timer

async function load() {
  const id = ++requestId
  loading.value = true
  error.value = ''
  try {
    const { data } = await api.get('/whatsapp/clinics', {
      params: { page: pagination.page, limit: 20, search: search.value.trim(), ...(status.value ? { status: status.value } : {}) },
    })
    if (id !== requestId) return
    rows.value = data.data
    summary.value = data.summary
    windowDays.value = data.windowDays
    Object.assign(pagination, { page: data.page, pages: data.pages, total: data.total })
  } catch (err) {
    if (id === requestId) error.value = whatsappError(err)
  } finally {
    if (id === requestId) loading.value = false
  }
}

function changePage(page) {
  pagination.page = page
  load()
}

watch(search, () => {
  clearTimeout(timer)
  timer = setTimeout(() => { pagination.page = 1; load() }, 350)
})
watch(status, () => { pagination.page = 1; load() })
load()
onBeforeUnmount(() => { clearTimeout(timer); requestId++ })
</script>

<template>
  <div class="ad-page">
    <AppPageHeader title="WhatsApp das clínicas" subtitle="Veja quem está conectado, quando cada número caiu e o que deu errado.">
      <template #actions>
        <button type="button" class="ad-btn" :disabled="loading" @click="load">
          <RefreshCw :size="16" :class="{ 'icon-spin': loading }" /> Atualizar
        </button>
      </template>
    </AppPageHeader>

    <section class="ad-grid ad-grid-kpi">
      <KPICard title="Conectadas" :value="summary?.active ?? 0" :icon="Wifi" tone="success" :loading="loading && !summary">
        <span class="ad-hint">de {{ summary?.total ?? 0 }} clínicas com WhatsApp</span>
      </KPICard>
      <KPICard title="Desconectadas" :value="(summary?.disconnected ?? 0) + (summary?.suspended ?? 0)" :icon="WifiOff"
        :tone="(summary?.disconnected || summary?.suspended) ? 'danger' : 'neutral'" :loading="loading && !summary">
        <span class="ad-hint">Incluem as suspensas pelo provedor</span>
      </KPICard>
      <KPICard title="Aguardando QR" :value="summary?.pending ?? 0" :icon="QrCode" :tone="summary?.pending ? 'warning' : 'neutral'" :loading="loading && !summary">
        <span class="ad-hint">Número iniciado e ainda não lido</span>
      </KPICard>
      <KPICard title="Envio pausado" :value="summary?.sendingPaused ?? 0" :icon="PauseCircle" :tone="summary?.sendingPaused ? 'warning' : 'neutral'" :loading="loading && !summary">
        <span class="ad-hint">Pausa temporária do provedor</span>
      </KPICard>
    </section>

    <AppDataTable
      :columns="columns"
      :rows="rows"
      row-key="clinicId"
      :loading="loading"
      :error="error"
      error-title="Não foi possível carregar o WhatsApp das clínicas"
      :pagination="pagination"
      clickable
      height="calc(100vh - 31rem)"
      :empty-icon="Smartphone"
      empty-title="Nenhuma clínica encontrada"
      :empty-text="search || status ? 'Nenhuma conexão corresponde à busca ou ao status escolhido.' : 'Ainda não há clínicas com WhatsApp cadastrado.'"
      @page-change="changePage"
      @row-click="selected = $event"
      @retry="load"
    >
      <template #filters>
        <div class="ad-toolbar filters">
          <SearchInput v-model="search" class="grow" placeholder="Buscar clínica pelo nome" />
          <AppSelect v-model="status" :options="STATUS_OPTIONS" class="status-filter" />
        </div>
      </template>

      <template #cell-clinic="{ row }">
        <b class="name">{{ row.clinicName }}</b>
        <small v-if="row.sendingPaused" class="paused"><PauseCircle :size="12" /> Envio pausado</small>
      </template>
      <template #cell-status="{ row }">
        <StatusBadge :variant="statusBadge(row.status).variant" :label="statusBadge(row.status).label" />
        <small v-if="row.waitingReconnection" class="sub">{{ row.waitingReconnection }} aguardando reconexão</small>
      </template>
      <template #cell-account="{ row }">
        <span class="two"><b>{{ row.accountName || 'Nome não informado' }}</b><small>{{ formatPhone(row.phoneNumber) }}</small></span>
      </template>
      <template #cell-connectedAt="{ row }">
        <span v-if="row.connectedAt" class="two"><b>{{ formatWhen(row.connectedAt) }}</b><small>{{ timeAgo(row.connectedAt) }}</small></span>
        <span v-else class="muted">Nunca conectou</span>
      </template>
      <template #cell-lastDisconnectedAt="{ row }">
        <span v-if="row.lastDisconnectedAt" class="two"><b>{{ formatWhen(row.lastDisconnectedAt) }}</b><small>{{ timeAgo(row.lastDisconnectedAt) }}</small></span>
        <span v-else class="muted">Sem registro</span>
      </template>
      <template #cell-failures="{ row }">
        <span v-if="row.failures" class="fails"><TriangleAlert :size="14" /> {{ row.failures }}</span>
        <span v-else class="muted">0</span>
      </template>
    </AppDataTable>

    <p class="ad-hint note">Falhas e quedas dos últimos {{ windowDays }} dias. O histórico detalhado de conexão guarda até 30 dias.</p>

    <WhatsappClinicDrawer v-if="selected" :clinic-id="selected.clinicId" :clinic-name="selected.clinicName" @close="selected = null" />
  </div>
</template>

<style scoped>
.filters { width: 100%; }
.filters .grow { max-width: 420px; }
.status-filter { width: 240px; }
.name { font-weight: 600; color: var(--slate-900); display: block; }
.two { display: flex; flex-direction: column; min-width: 0; }
.two b { font-weight: 500; color: var(--slate-900); font-size: 0.875rem; }
small, .two small { font-size: 0.75rem; color: var(--slate-500); }
.paused, .sub { display: flex; align-items: center; gap: 0.25rem; margin-top: 0.125rem; }
.paused { color: var(--atencao-texto); }
.muted { color: var(--slate-400); }
.fails { display: inline-flex; align-items: center; gap: 0.25rem; font-weight: 600; color: var(--erro-texto); }
.note { margin: 0; }
.icon-spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (max-width: 720px) { .filters .grow, .status-filter { width: 100%; max-width: none; } }
</style>
