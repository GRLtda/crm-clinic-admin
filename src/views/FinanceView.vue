<template>
  <div class="ad-page finance-view">
    <AppPageHeader title="Central Financeira" subtitle="Assinaturas, cobranças, reembolsos e histórico em um só lugar." >
      <template #actions>
        <AppSegmented :model-value="store.period" :options="PERIODS" label="Período" @update:model-value="setPeriod" />
      </template>
    </AppPageHeader>

    <FinanceKpis :summary="store.summary" :loading="store.summaryLoading" />

    <section class="panel">
      <div role="tablist" aria-label="Visões" class="ad-tabs tabs">
        <button
          v-for="item in TABS"
          :id="`tab-${item.value}`"
          :key="item.value"
          type="button"
          role="tab"
          :aria-selected="tab === item.value"
          :aria-controls="`panel-${item.value}`"
          :class="{ 'is-active': tab === item.value }"
          @click="setTab(item.value)"
        >{{ item.label }}</button>
        <span v-if="store.chargesFilters.clinicId" class="clinic-filter">
          Cobranças de {{ chargesClinicName }}
          <button type="button" aria-label="Remover filtro de clínica" @click="clearClinicFilter"><X :size="14" /></button>
        </span>
      </div>

      <div v-if="tab === 'subscriptions'" id="panel-subscriptions" role="tabpanel" aria-labelledby="tab-subscriptions">
        <RecentSubscriptionsTable
          :rows="store.recent"
          :loading="store.recentLoading"
          :pagination="store.recentPagination"
          :filters="store.recentFilters"
          @filter="store.fetchRecent(1)"
          @page-change="store.fetchRecent"
          @open-clinic="openClinic"
        />
      </div>
      <div v-else id="panel-charges" role="tabpanel" aria-labelledby="tab-charges">
        <ChargesTable
          :rows="store.charges"
          :loading="store.chargesLoading"
          :pagination="store.chargesPagination"
          :duplicates="store.duplicates"
          :truncated="store.chargesTruncated"
          :filters="store.chargesFilters"
          :can-refund="isSuper"
          @filter="store.fetchCharges(1)"
          @page-change="store.fetchCharges"
          @refund="refunding = $event"
          @open-clinic="openClinic({ clinicId: $event.clinicId, name: $event.clinicName })"
        />
      </div>
    </section>

    <RefundDrawer
      v-if="refunding"
      :charge="refunding"
      :twin="twinOf(refunding)"
      @close="refunding = null"
      @refunded="onRefunded"
    />

    <SideDrawer v-if="clinic" size="xl" @close="clinic = null">
      <template #header>
        <header class="clinic-header">
          <div class="clinic-id">
            <span class="initial" aria-hidden="true">{{ (clinic.name || '?').charAt(0).toUpperCase() }}</span>
            <div>
              <h2>{{ clinic.name }}</h2>
              <p v-if="clinic.cnpj || clinic.responsibleName">{{ [clinic.cnpj, clinic.responsibleName].filter(Boolean).join(' · ') }}</p>
            </div>
          </div>
          <div class="badges">
            <StatusBadge v-if="clinic.subscriptionStatus" :variant="statusVariant(clinic)" :label="statusLabel(clinic)" />
            <WithdrawalBadge v-if="clinic.withdrawal" :withdrawal="clinic.withdrawal" />
          </div>
                  </header>
      </template>

      <dl v-if="clinic.planLabel" class="facts">
        <div><dt>Plano</dt><dd>{{ clinic.planLabel }}<template v-if="clinic.monthlyAmount"> · {{ formatCents(clinic.monthlyAmount) }}/mês</template></dd></div>
        <div><dt>Contratação</dt><dd>{{ formatDate(clinic.contractedAt || clinic.createdAt) }}</dd></div>
        <div><dt>Último pagamento</dt><dd>{{ formatDate(clinic.lastPaidAt) }}</dd></div>
      </dl>
      <div class="clinic-links">
        <AppButton size="sm" variant="default" @click="showClinicCharges">Ver cobranças</AppButton>
        <AppButton size="sm" variant="ghost" :to="`/clinics/${clinic.clinicId}`">Abrir clínica</AppButton>
      </div>
      <SubscriptionTimeline :clinic-id="clinic.clinicId" />
    </SideDrawer>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Landmark, X } from 'lucide-vue-next'
import AppPageHeader from '@/components/global/AppPageHeader.vue'
import AppButton from '@/components/global/AppButton.vue'
import AppSegmented from '@/components/global/AppSegmented.vue'
import SideDrawer from '@/components/global/SideDrawer.vue'
import StatusBadge from '@/components/global/StatusBadge.vue'
import FinanceKpis from '@/components/pages/finance/FinanceKpis.vue'
import RecentSubscriptionsTable from '@/components/pages/finance/RecentSubscriptionsTable.vue'
import ChargesTable from '@/components/pages/finance/ChargesTable.vue'
import RefundDrawer from '@/components/pages/finance/RefundDrawer.vue'
import SubscriptionTimeline from '@/components/pages/finance/SubscriptionTimeline.vue'
import WithdrawalBadge from '@/components/pages/finance/WithdrawalBadge.vue'
import { useFinanceStore, PERIODS } from '@/stores/finance'
import { useAuthStore } from '@/stores/auth'
import { formatCents, formatDate, SUBSCRIPTION_STATUS } from '@/utils/finance'
import { overdueLabel } from '@/utils/overdue'

const TABS = [
  { value: 'subscriptions', label: 'Assinaturas recentes' },
  { value: 'charges', label: 'Pagamentos e recibos' },
]

const store = useFinanceStore()
const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()

const isSuper = computed(() => authStore.user?.role === 'super admin')
const tab = ref(route.query.tab === 'charges' ? 'charges' : 'subscriptions')
const refunding = ref(null)
const clinic = ref(null)
const chargesClinicName = ref('')

function setTab(value) {
  tab.value = value
  router.replace({ query: { ...route.query, tab: value } })
}

function setPeriod(value) {
  store.period = value
  store.refreshAll()
}

function openClinic(row) {
  clinic.value = { ...row }
}

function showClinicCharges() {
  store.chargesFilters.clinicId = clinic.value.clinicId
  chargesClinicName.value = clinic.value.name
  clinic.value = null
  setTab('charges')
  store.fetchCharges(1)
}

function clearClinicFilter() {
  store.chargesFilters.clinicId = ''
  store.fetchCharges(1)
}

function twinOf(charge) {
  const id = charge.duplicateOf || store.charges.find((row) => row.duplicateOf === charge.chargeId)?.chargeId
  return id ? store.charges.find((row) => row.chargeId === id) || null : null
}

async function onRefunded() {
  refunding.value = null
  await Promise.all([store.fetchCharges(store.chargesPagination.page), store.fetchSummary()])
}

const statusLabel = (row) => (row.overdue ? overdueLabel(row.overdue) : SUBSCRIPTION_STATUS[row.subscriptionStatus]?.label || 'Sem assinatura')
const statusVariant = (row) => {
  const variant = SUBSCRIPTION_STATUS[row.subscriptionStatus]?.variant || 'neutral'
  return variant === 'info' ? 'neutral' : variant
}

onMounted(() => {
  // Vindo da tela de assinaturas: abre as cobranças só daquela clínica (onde fica o botão Reembolsar).
  if (typeof route.query.clinicId === 'string' && route.query.clinicId) {
    store.chargesFilters.clinicId = route.query.clinicId
    chargesClinicName.value = typeof route.query.clinicName === 'string' ? route.query.clinicName : ''
  }
  store.refreshAll()
})
</script>

<style scoped>
.panel { display: flex; flex-direction: column; min-width: 0; }
.tabs { align-items: center; margin-bottom: 1rem; }
.clinic-filter { display: inline-flex; align-items: center; gap: 6px; margin-left: auto; padding: 4px 6px 4px 12px; border-radius: 999px; background: var(--azul-50); color: var(--azul-principal); font-size: 0.8125rem; font-weight: 500; border: 0 !important; cursor: default !important; }
.clinic-filter button { display: grid; place-items: center; width: 26px; height: 26px; border: 0; border-radius: 50%; background: transparent; color: inherit; cursor: pointer; }
.clinic-filter button:hover { background: var(--azul-100); }
.clinic-header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 0.75rem; padding: 1.25rem 1.5rem 1.125rem; }
.clinic-id { display: flex; align-items: center; gap: 0.875rem; min-width: 0; }
.clinic-id h2 { font-size: 1.125rem; font-weight: 650; color: var(--slate-900); }
.clinic-id p { margin-top: 3px; color: var(--slate-500); font-size: 0.84rem; }
.initial { display: grid; place-items: center; width: 48px; height: 48px; flex: none; border-radius: var(--radius-card); background: var(--azul-100); color: var(--azul-principal); font-size: 1.0625rem; font-weight: 600; }
.badges { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 0.875rem 1.25rem; margin: 0; }
.facts dt { color: var(--slate-500); font-size: 0.75rem; font-weight: 500; }
.facts dd { margin: 3px 0 0; font-size: 0.875rem; font-weight: 500; color: var(--slate-900); }
.clinic-links { display: flex; gap: 0.5rem; margin-top: -0.5rem; }
</style>
