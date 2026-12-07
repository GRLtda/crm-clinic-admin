<template>
  <div class="ad-page campaign-detail">
    <RouterLink :to="{ name: 'signup-campaigns' }" class="back-link">
      <ArrowLeft :size="16" aria-hidden="true" /> Campanhas
    </RouterLink>

    <div v-if="loading" class="ad-grid"><SkeletonLoader height="120px" radius="14px" /><SkeletonLoader height="96px" radius="14px" /><SkeletonLoader height="280px" radius="14px" /></div>

    <AppEmptyState
      v-else-if="!campaign"
      :icon="Megaphone"
      title="Campanha não encontrada"
      text="Ela pode ter sido excluída."
    />

    <template v-else>
      <header class="ad-card detail-header">
        <div>
          <div class="title-row">
            <h1>{{ campaign.name }}</h1>
            <StatusBadge :variant="status.variant" :label="status.label" />
          </div>
          <p class="meta">
            {{ campaign.trialDays }} dias grátis com cartão · {{ periodLabel }}
          </p>
          <button type="button" class="link-pill" title="Copiar link" @click="copy(link)">
            <Link2 :size="15" aria-hidden="true" /> {{ link }}
          </button>
        </div>
        <div v-if="canWrite" class="header-actions">
          <button type="button" class="ad-btn" @click="formOpen = true"><Pencil :size="16" /> Editar</button>
          <button type="button" class="ad-btn danger-outline" @click="deleteOpen = true"><Trash2 :size="16" /> Excluir</button>
        </div>
      </header>

      <section class="stats-grid" aria-label="Indicadores da campanha">
        <article class="stat-card">
          <span>Acessos ao link</span>
          <strong>{{ campaign.stats.visits }}</strong>
          <small>{{ campaign.stats.uniqueVisitors }} visitantes únicos · último {{ formatDateTime(campaign.stats.lastVisitAt) }}</small>
        </article>
        <article class="stat-card">
          <span>Cadastros</span>
          <strong>{{ campaign.stats.registrations }}</strong>
          <small>{{ campaign.stats.conversionRate }}% dos visitantes únicos</small>
        </article>
        <article class="stat-card">
          <span>Clínicas criadas</span>
          <strong>{{ campaign.stats.clinics }}</strong>
          <small>{{ campaign.stats.registrations - campaign.stats.clinics }} sem concluir o cadastro</small>
        </article>
        <article class="stat-card">
          <span>Em teste</span>
          <strong>{{ campaign.stats.trialing }}</strong>
          <small>{{ campaign.stats.trialsStarted }} cadastraram o cartão</small>
        </article>
        <article class="stat-card highlight">
          <span>Assinantes</span>
          <strong>{{ campaign.stats.paying }}</strong>
          <small>{{ campaign.stats.pastDue }} em atraso · {{ campaign.stats.canceled }} cancelados</small>
        </article>
      </section>

      <article class="ad-card">
        <div class="ad-card-head"><div><h3>Funil da campanha</h3><p>Do acesso ao link até a assinatura · barras em relação aos visitantes únicos</p></div></div>
        <div class="ad-card-body funnel">
          <div v-for="step in funnel" :key="step.label" class="funnel-row">
            <span class="f-label">{{ step.label }}</span>
            <div class="ad-meter big"><span :style="{ width: step.pct + '%' }"></span></div>
            <span class="f-val ad-num"><b>{{ step.value }}</b> <span class="ad-muted">· {{ step.pctLabel }}</span></span>
          </div>
        </div>
      </article>

      <section class="registrations">
        <div class="section-header">
          <h2>Quem se cadastrou</h2>
          <SearchInput v-model="search" placeholder="Buscar por nome, e-mail ou telefone" aria-label="Buscar cadastro" />
        </div>

        <AppDataTable
          height="calc(100vh - 38rem)"
          :columns="columns"
          :rows="rows"
          :loading="loadingRows"
          :skeleton-rows="4"
          :pagination="rowsPagination"
          :empty-icon="UserX"
          :empty-title="search ? 'Nenhum cadastro encontrado' : 'Ainda sem cadastros'"
          :empty-text="search ? 'Tente outro nome, e-mail ou telefone.' : 'Os cadastros feitos pelo link aparecem aqui.'"
          @page-change="fetchRows"
        >
          <template #cell-name="{ row }"><strong class="name">{{ row.name }}</strong></template>
          <template #cell-contact="{ row }">
            <div class="stack"><span>{{ row.email }}</span><small>{{ row.phone }}</small></div>
          </template>
          <template #cell-registeredAt="{ row }">{{ formatDateTime(row.registeredAt) }}</template>
          <template #cell-clinic="{ row }">
            <RouterLink v-if="row.clinic" :to="{ name: 'clinic-detail', params: { id: row.clinic._id } }" class="clinic-link">
              {{ row.clinic.name }} <ArrowUpRight :size="14" aria-hidden="true" />
            </RouterLink>
            <span v-else class="muted">Não concluiu o onboarding</span>
          </template>
          <template #cell-subscription="{ row }">
            <StatusBadge :variant="subscriptionClass(row)" :label="subscriptionLabel(row)" />
          </template>
        </AppDataTable>
      </section>

      <CampaignFormModal :show="formOpen" :campaign="campaign" @close="formOpen = false" @saved="onSaved" />
      <DeleteCampaignModal :campaign="deleteOpen ? campaign : null" @close="deleteOpen = false" @deleted="onDeleted" />
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { ArrowLeft, ArrowUpRight, Link2, Loader2, Megaphone, Pencil, Trash2, UserX } from 'lucide-vue-next'
import StatusBadge from '../components/global/StatusBadge.vue'
import SkeletonLoader from '../components/global/SkeletonLoader.vue'
import AppEmptyState from '../components/global/AppEmptyState.vue'
import SearchInput from '../components/global/SearchInput.vue'
import AppDataTable from '../components/global/AppDataTable.vue'
import CampaignFormModal from '../components/pages/signup-campaigns/CampaignFormModal.vue'
import DeleteCampaignModal from '../components/pages/signup-campaigns/DeleteCampaignModal.vue'
import { useClipboard } from '../composables/useClipboard'
import { useAuthStore } from '../stores/auth'
import {
  CAMPAIGN_STATUS,
  campaignLink,
  getCampaign,
  listCampaignRegistrations,
  formatDay,
  formatDateTime,
} from '../utils/signupCampaigns.js'

const columns = [
  { key: 'name', label: 'Nome' },
  { key: 'contact', label: 'Contato' },
  { key: 'registeredAt', label: 'Cadastro', width: '150px' },
  { key: 'clinic', label: 'Clínica' },
  { key: 'subscription', label: 'Assinatura', width: '140px' },
]
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const { copy } = useClipboard()

const canWrite = computed(() => ['super admin', 'admin'].includes(authStore.user?.role))
const campaign = ref(null)
const loading = ref(true)
const rows = ref([])
const loadingRows = ref(true)
const rowsPagination = ref({ page: 1, pages: 1, total: 0, limit: 20 })
const search = ref('')
const formOpen = ref(false)
const deleteOpen = ref(false)
let searchTimeout = null

const status = computed(() => CAMPAIGN_STATUS[campaign.value?.status] || CAMPAIGN_STATUS.expired)
const link = computed(() => campaignLink(campaign.value?.code || ''))
const periodLabel = computed(() => {
  const c = campaign.value
  if (!c.startsAt && !c.endsAt) return 'sem prazo'
  if (!c.startsAt) return `cadastros até ${formatDay(c.endsAt)}`
  if (!c.endsAt) return `a partir de ${formatDay(c.startsAt)}`
  return `${formatDay(c.startsAt)} a ${formatDay(c.endsAt)}`
})

const SUBSCRIPTION_LABELS = { trialing: 'Em teste', active: 'Ativa', lifetime: 'Vitalícia', past_due: 'Em atraso', canceled: 'Cancelada', unpaid: 'Não paga', incomplete: 'Incompleta', incomplete_expired: 'Expirada' }
const SUBSCRIPTION_CLASSES = { trialing: 'info', active: 'success', lifetime: 'success', past_due: 'warning', canceled: 'danger', unpaid: 'danger' }
// Funil: visitantes únicos → cadastros → clínicas → cartão cadastrado → assinantes.
const funnel = computed(() => {
  const st = campaign.value?.stats || {}
  const base = st.uniqueVisitors || st.visits || 0
  return [
    { label: 'Visitantes únicos', value: st.uniqueVisitors ?? st.visits ?? 0 },
    { label: 'Cadastros', value: st.registrations || 0 },
    { label: 'Clínicas criadas', value: st.clinics || 0 },
    { label: 'Cartão cadastrado', value: st.trialsStarted || 0 },
    { label: 'Assinantes', value: st.paying || 0 },
  ].map((r) => ({ ...r, pct: base ? Math.min((r.value / base) * 100, 100) : 0, pctLabel: base ? `${((r.value / base) * 100).toFixed(1).replace('.', ',')}%` : '—' }))
})
const subscriptionLabel = (row) => (row.clinic ? SUBSCRIPTION_LABELS[row.clinic.subscriptionStatus] || 'Sem assinatura' : '—')
const subscriptionClass = (row) => (row.clinic ? SUBSCRIPTION_CLASSES[row.clinic.subscriptionStatus] || 'neutral' : 'neutral')

async function fetchCampaign() {
  loading.value = true
  try {
    const { data } = await getCampaign(route.params.id)
    campaign.value = data
  } catch {
    campaign.value = null
  } finally {
    loading.value = false
  }
}

async function fetchRows(page = 1) {
  loadingRows.value = true
  try {
    const { data } = await listCampaignRegistrations(route.params.id, { page, limit: rowsPagination.value.limit, ...(search.value.trim() && { search: search.value.trim() }) })
    rows.value = data.data
    rowsPagination.value = { page: data.page, pages: data.pages, total: data.total, limit: data.limit }
  } catch {
    rows.value = []
  } finally {
    loadingRows.value = false
  }
}

watch(search, () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => fetchRows(1), 400)
})

function onSaved(updated) {
  formOpen.value = false
  campaign.value = updated
}
function onDeleted() {
  deleteOpen.value = false
  router.push({ name: 'signup-campaigns' })
}

onMounted(async () => {
  await fetchCampaign()
  if (campaign.value) fetchRows(1)
})
</script>

<style scoped>
.back-link { display: inline-flex; align-items: center; gap: 0.375rem; font-size: 0.84rem; font-weight: 500; color: var(--slate-500); text-decoration: none; width: fit-content; }
.back-link:hover { color: var(--azul-principal); }
.detail-header { padding: 1.25rem; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 1rem; align-items: flex-start; }
.title-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.625rem; }
.title-row h1 { font-size: 1.375rem; font-weight: 650; color: var(--slate-900); }
.meta { margin-top: 0.25rem; font-size: 0.84rem; color: var(--slate-500); }
.link-pill { margin-top: 0.75rem; display: inline-flex; align-items: center; gap: 0.375rem; max-width: 100%; padding: 0.375rem 0.75rem; border: 1px solid var(--azul-100); border-radius: var(--radius-pill); background: var(--azul-50); color: var(--azul-principal); font: 500 0.8125rem var(--fonte-mono); cursor: pointer; overflow-wrap: anywhere; text-align: left; }
.link-pill:hover { background: var(--azul-100); }
.header-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
.stats-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 1rem; }
.stat-card { background: var(--branco); border: 1px solid var(--borda-superficie); border-radius: var(--radius-card); box-shadow: var(--shadow-card); padding: 1rem 1.125rem; display: flex; flex-direction: column; gap: 0.375rem; min-width: 0; }
.stat-card span { font-size: 0.8125rem; font-weight: 500; color: var(--slate-500); }
.stat-card strong { font-size: 1.375rem; font-weight: 600; color: var(--gray-900); letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.stat-card small { font-size: 0.75rem; color: var(--slate-500); }
.stat-card.highlight { border-color: var(--azul-principal); }
.funnel { display: flex; flex-direction: column; gap: 0.75rem; }
.funnel-row { display: grid; grid-template-columns: 150px minmax(0, 1fr) 120px; gap: 0.75rem; align-items: center; font-size: 0.84rem; color: var(--slate-700); }
.ad-meter.big { height: 10px; }
.f-val { text-align: right; }
.f-val b { font-weight: 600; color: var(--slate-900); }
.registrations { display: flex; flex-direction: column; gap: 0.75rem; }
.section-header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem; }
.section-header h2 { font-size: 1rem; font-weight: 600; color: var(--slate-900); }
.name { font-weight: 500; color: var(--slate-700); }
.stack { display: flex; flex-direction: column; gap: 2px; }
.stack small, .muted { color: var(--slate-500); font-size: 0.78rem; }
.clinic-link { display: inline-flex; align-items: center; gap: 0.25rem; font-weight: 500; }
@media (max-width: 1100px) { .stats-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 720px) {
  .stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }
  .funnel-row { grid-template-columns: minmax(0, 1fr) auto; }
  .funnel-row .ad-meter { grid-column: 1 / -1; grid-row: 2; }
}
</style>
