<template>
  <div class="finance-view">
    <AppPageHeader title="Central Financeira" subtitle="Assinaturas, cobranças, reembolsos e histórico em um só lugar." :icon="Landmark">
      <template #actions>
        <div role="group" aria-label="Período" class="period">
          <button
            v-for="option in PERIODS"
            :key="option.value"
            type="button"
            :aria-pressed="store.period === option.value"
            :class="{ active: store.period === option.value }"
            @click="setPeriod(option.value)"
          >{{ option.label }}</button>
        </div>
      </template>
    </AppPageHeader>

    <FinanceKpis :summary="store.summary" :loading="store.summaryLoading" />

    <section class="panel">
      <div role="tablist" aria-label="Visões" class="tabs">
        <button
          v-for="item in TABS"
          :id="`tab-${item.value}`"
          :key="item.value"
          type="button"
          role="tab"
          :aria-selected="tab === item.value"
          :aria-controls="`panel-${item.value}`"
          :class="{ active: tab === item.value }"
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
          <button type="button" class="close-btn-header" aria-label="Fechar" @click="clinic = null"><X :size="20" /></button>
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
  store.refreshAll()
})
</script>

<style scoped>
.finance-view { display: flex; flex-direction: column; gap: 1.5rem; }
.finance-view :deep(.page-heading) { margin-bottom: 0; }
.period { display: flex; padding: 4px; border-radius: 12px; background: #f1f5f9; }
.period button {
  min-height: 36px;
  padding: 0 14px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #64748b;
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
}
.period button.active { background: #fff; color: #0047d6; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06); }
.panel { display: flex; flex-direction: column; gap: 0; min-width: 0; }
.tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  margin-bottom: 1rem;
  border-bottom: 1px solid #e5e7eb;
}
.tabs [role='tab'] {
  margin-bottom: -1px;
  padding: 12px 14px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: #64748b;
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
}
.tabs [role='tab'].active { color: #0047d6; border-bottom-color: #0057ff; }
.clinic-filter {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
  padding: 4px 6px 4px 12px;
  border-radius: 999px;
  background: #eff6ff;
  color: #0047d6;
  font-size: 0.8125rem;
  font-weight: 500;
}
.clinic-filter button {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.clinic-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  padding: 1.5rem 1.5rem 1.25rem;
  border-bottom: 1px solid #e5e7eb;
}
.clinic-id { display: flex; align-items: center; gap: 14px; }
.clinic-id h2 { margin: 0; font-size: 1.375rem; }
.clinic-id p { margin: 4px 0 0; color: #64748b; font-size: 0.875rem; }
.initial {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border-radius: 14px;
  background: var(--azul-50);
  color: var(--azul-principal);
  font-size: 1.25rem;
  font-weight: 700;
}
.badges { display: flex; flex-wrap: wrap; gap: 8px; }
.facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 16px;
  margin: 0;
}
.facts dt { color: #64748b; font-size: 0.75rem; font-weight: 500; }
.facts dd { margin: 4px 0 0; font-weight: 600; }
.clinic-links { display: flex; gap: 8px; margin-top: -1rem; }
</style>
