<template>
  <div class="ad-page clinics-list-view">
    <AppPageHeader title="Clínicas" subtitle="Acompanhe as clínicas, seus planos e o status da assinatura.">
      <template #actions>
        <AppButton variant="primary" :to="{ path: '/invitations', query: { novo: '1' } }"><UserPlus :size="16" />Convidar clínica</AppButton>
      </template>
    </AppPageHeader>

    <section v-if="overviewLoading || kpis" class="kpis" aria-label="Resumo">
      <KPICard v-for="k in (kpis || Array.from({ length: 5 }, (_, i) => ({ title: ' ', key: i })))" :key="k.title + k.key" class="small-kpi" :class="{ warn: k.tone === 'warning' && k.value }" :title="k.title" :value="fmt(k.value)" :loading="overviewLoading" />
    </section>

    <AppDataTable
      :columns="columns"
      :rows="store.clinics"
      :loading="store.loading"
      :skeleton-rows="store.pagination.limit"
      clickable
      :pagination="store.pagination"
      :empty-icon="Building2"
      empty-title="Nenhuma clínica encontrada"
      :empty-text="localSearch ? `Nada corresponde a “${localSearch}”.` : 'Ajuste o filtro de origem.'"
      @row-click="openClinic"
      @page-change="handlePageChange"
    >
      <template #filters>
        <SearchInput v-model="localSearch" class="grow-search" placeholder="Buscar clínica por nome, CNPJ ou ID" aria-label="Buscar clínica" />
        <AppSelect v-model="localCampaign" :icon="Megaphone" defaultOption="Todas as origens" :options="campaignFilterOptions" class="origin" />
      </template>
      <template #empty-actions>
        <AppButton v-if="localSearch || localCampaign" @click="localSearch = ''; localCampaign = ''">Limpar filtros</AppButton>
      </template>
      <template #cell-name="{ row: clinic }">
        <span class="who">
          <span class="logo"><img v-if="clinic.logoUrl && !failedLogos.has(clinic._id)" :src="clinic.logoUrl" :alt="''" @error="failedLogos.add(clinic._id)" /><template v-else>{{ initials(clinic.name) }}</template></span>
          <span class="cell"><span class="t">{{ clinic.name }}</span><span class="s ad-num">{{ clinic.cnpj ? `CNPJ ${clinic.cnpj}` : 'CNPJ não informado' }}</span></span>
        </span>
      </template>
      <template #skeleton-name>
        <span class="who"><SkeletonLoader width="36px" height="36px" radius="10px" /><span class="cell"><SkeletonLoader width="150px" height="14px" /><SkeletonLoader width="110px" height="11px" /></span></span>
      </template>
      <template #cell-responsible="{ row: clinic }">
        <span class="cell"><span class="t">{{ clinic.responsibleName || clinic.owner?.name || 'Não informado' }}</span><span v-if="clinic.owner?.email || clinic.email" class="s">{{ clinic.owner?.email || clinic.email }}</span></span>
      </template>
      <template #cell-plan="{ row: clinic }"><span class="ad-tag">{{ clinic.plan || '—' }}</span></template>
      <template #cell-status="{ row: clinic }">
        <span class="badges">
          <StatusBadge :variant="statusClass(clinic.subscriptionStatus)" :label="statusLabel(clinic.subscriptionStatus)" />
          <StatusBadge v-if="clinic.overdue" variant="warning" :label="overdueLabel(clinic.overdue)" />
          <StatusBadge v-if="clinic.acquisition?.campaign" variant="info" :label="campaignLabel(clinic.acquisition.campaign, clinic.acquisition.label)" />
        </span>
      </template>
      <template #cell-location="{ row: clinic }"><span class="loc">{{ clinic.address?.city ? `${clinic.address.city}${clinic.address.state ? ` / ${clinic.address.state}` : ''}` : 'Não informada' }}</span></template>
      <template #cell-action><ChevronRight :size="18" class="go" aria-hidden="true" /></template>
      <template #skeleton-action><span></span></template>
    </AppDataTable>
  </div>
</template>

<script setup>
import AppPageHeader from '@/components/global/AppPageHeader.vue'
import { overdueLabel } from '../utils/overdue.js'
  import { computed, onMounted, ref, watch } from 'vue'
  import axios from 'axios'
import { API_BASE_URL } from '../utils/apiResponse'
  import { useAuthStore } from '../stores/auth.js'
  import KPICard from '../components/layout/KPICard.vue'
  import AppButton from '../components/global/AppButton.vue'
  import StatusBadge from '../components/global/StatusBadge.vue'
  import { useClinicsStore } from '../stores/clinics.js' // (Ajuste o caminho)
  import { Building2, ChevronRight, Megaphone, UserPlus } from 'lucide-vue-next'
  import AppSelect from '../components/global/AppSelect.vue'
  import { loadCampaignFilterOptions, campaignLabel } from '../utils/signupCampaigns.js'
  import { useRoute, useRouter } from 'vue-router'
  import AppDataTable from '../components/global/AppDataTable.vue'
  import SearchInput from '../components/global/SearchInput.vue'
  import SkeletonLoader from '../components/global/SkeletonLoader.vue'
  
  const store = useClinicsStore()
  const router = useRouter()
  const route = useRoute()
  const authStore = useAuthStore()
  const columns = [
    { key: 'name', label: 'Clínica' },
    { key: 'responsible', label: 'Proprietário(a)' },
    { key: 'plan', label: 'Plano', width: '140px' },
    { key: 'status', label: 'Status', width: '200px' },
    { key: 'location', label: 'Localização' },
    { key: 'action', label: '', width: '48px', align: 'right' },
  ]
  const openClinic = (clinic) => router.push({ name: 'clinic-detail', params: { id: clinic._id } })
  const debounceTimeout = ref(null)
  const failedLogos = ref(new Set())
  const statusLabels = { active: 'Ativo', past_due: 'Atrasado', canceled: 'Cancelado', incomplete: 'Incompleto', incomplete_expired: 'Expirado', trialing: 'Em teste', unpaid: 'Não pago', lifetime: 'Vitalício' }
  const statusLabel = (status) => statusLabels[status] || status || 'Sem assinatura'
  const statusClass = (status) => ({ active: 'success', lifetime: 'success', trialing: 'violet', past_due: 'warning', canceled: 'danger', unpaid: 'danger' })[status] || 'neutral'
  const initials = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?'
  
  // A busca global da topbar abre /clinics?search=termo.
  if (route.query.search != null) store.filters.search = String(route.query.search)
  const localSearch = ref(store.filters.search)
  watch(() => route.query.search, (q) => { if (q != null && q !== localSearch.value) localSearch.value = String(q) })
  const localCampaign = ref(store.filters.campaign)

  watch(localCampaign, (newValue) => {
    store.setCampaignFilter(newValue)
  })
  
  // Carrega os dados iniciais
  const campaignFilterOptions = ref([{ value: '', label: 'Todas as origens' }])
  onMounted(() => {
    loadCampaignFilterOptions().then((options) => { campaignFilterOptions.value = options })
    store.fetchClinics(1)
    loadOverview()
  })

  // Resumo da base (mesma fonte do dashboard: /summary dos últimos 30 dias).
  const overview = ref(null)
  const overviewLoading = ref(true)
  async function loadOverview() {
    overviewLoading.value = true
    try {
      const { data } = await axios.get(`${API_BASE_URL}/summary`, { params: { period: '1m' }, headers: authStore.authHeaders })
      overview.value = data
    } catch {
      overview.value = null
    } finally {
      overviewLoading.value = false
    }
  }
  const countOf = (...statuses) => (overview.value?.base?.byStatus || []).filter((r) => statuses.includes(r.status)).reduce((a, r) => a + r.count, 0)
  const kpis = computed(() => overview.value && [
    { title: 'Total', value: overview.value.base.totalClinics },
    { title: 'Ativas', value: countOf('active', 'lifetime') },
    { title: 'Em teste', value: countOf('trialing') },
    { title: 'Atrasadas', value: countOf('past_due', 'unpaid'), tone: 'warning' },
    { title: 'Novas em 30 dias', value: overview.value.funnel?.createdInPeriod ?? 0 },
  ])
  const fmt = (n) => new Intl.NumberFormat('pt-BR').format(n || 0)
  
  // Watch para o filtro de busca com Debounce
  watch(localSearch, (newValue) => {
    if (debounceTimeout.value) {
      clearTimeout(debounceTimeout.value)
    }
    debounceTimeout.value = setTimeout(() => {
      store.setSearchFilter(newValue)
    }, 500)
  })
  
  // Manipulador da paginação
  const handlePageChange = (newPage) => {
    store.fetchClinics(newPage)
    window.scrollTo(0, 0); // Opcional: rola para o topo
  }
  </script>

<style scoped>
.kpis { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 1rem; }
.small-kpi :deep(.kpi-value) { font-size: 1.375rem; }
.small-kpi.warn :deep(.kpi-value) { color: var(--atencao-texto); }
.grow-search { flex: 1 1 280px; width: auto; }
.origin { flex: 0 1 220px; margin: 0; }
.origin :deep(.form-group) { margin: 0; }
.who { display: flex; align-items: center; gap: 0.625rem; min-width: 0; }
.logo { flex: none; width: 36px; height: 36px; border-radius: var(--radius-ui); display: grid; place-items: center; overflow: hidden; background: var(--azul-100); color: var(--azul-principal); font-size: 0.8125rem; font-weight: 600; }
.logo img { width: 100%; height: 100%; object-fit: cover; }
.cell { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.t { font-weight: 500; color: var(--slate-700); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.s { font-size: 0.78rem; color: var(--slate-500); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.badges { display: flex; flex-wrap: wrap; gap: 0.375rem; }
.loc { color: var(--slate-600); }
.go { color: var(--slate-400); }
@media (max-width: 1100px) { .kpis { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 720px) { .kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; } .kpis > :last-child { grid-column: 1 / -1; } .origin { flex-basis: 100%; } .go { display: none; } }
</style>
