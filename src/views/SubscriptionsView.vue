<template>
  <div class="ad-page subscriptions-view">
    <header class="page-heading-local">
      <h1>Assinaturas</h1>
      <p>Gerencie as assinaturas das clínicas.<template v-if="isSuperAdmin"> Cobranças e reembolsos ficam na <RouterLink to="/finance">Central Financeira</RouterLink>.</template></p>
    </header>

    <section class="status-grid" aria-label="Assinaturas por status">
      <button v-for="c in STATUS_CARDS" :key="c.key" type="button" class="ad-card status-card" :class="{ on: filters.status === c.key }" :aria-pressed="filters.status === c.key" @click="setFilter(filters.status === c.key ? '' : c.key)">
        <span class="lbl">{{ c.label }}</span>
        <span class="val ad-num">{{ fmtInt(store.summary[c.key]) }}</span>
        <span class="ad-meter"><span :style="{ width: pctOf(c.key) + '%', background: c.color }"></span></span>
      </button>
    </section>

    <AppDataTable :columns="columns" :rows="store.subscriptions" :loading="store.loading" :skeleton-rows="8" :pagination="store.pagination" :empty-icon="CreditCard" empty-title="Nenhuma assinatura encontrada" :empty-text="filters.status || filters.search ? 'Nada corresponde aos filtros escolhidos.' : 'Assinaturas aparecem aqui quando as clínicas se cadastram.'" @page-change="changePage">
      <template #filters>
        <SearchInput v-model="searchQuery" class="grow-search" placeholder="Buscar por nome, responsável ou CNPJ" aria-label="Buscar assinatura" />
        <span class="ad-muted total">{{ fmtInt(store.summary.total) }} clínicas</span>
        <AppButton v-if="filters.status || filters.search" variant="ghost" @click="clearFilters"><X :size="16" />Limpar filtros</AppButton>
      </template>
      <template #empty-actions><AppButton v-if="filters.status || filters.search" @click="clearFilters">Limpar filtros</AppButton></template>
      <template #cell-name="{ row }">
        <span class="cell"><span class="t">{{ row.name }}</span><span class="s">{{ row.responsibleName || row.owner?.email || 'Sem proprietário' }}</span></span>
      </template>
      <template #cell-status="{ row }">
        <span class="badges"><StatusBadge :variant="getStatusClass(row.subscriptionStatus)" :label="getStatusLabel(row.subscriptionStatus)" /><StatusBadge v-if="row.overdue" variant="warning" :label="overdueLabel(row.overdue)" /></span>
      </template>
      <template #cell-createdAt="{ row }"><span class="ad-num">{{ formatDate(row.createdAt) }}</span></template>
      <template #cell-failure="{ row }"><span v-if="row.lastPaymentFailureDate" class="fail ad-num">{{ formatDate(row.lastPaymentFailureDate) }}</span><span v-else class="ad-muted">—</span></template>
      <template #cell-fee="{ row }">
        <label class="fee">
          <input type="checkbox" role="switch" class="ad-switch" :checked="isInstallationFeeWaived(row)" :aria-label="`Retirar taxa de instalação de ${row.name}`" :disabled="isInstallationFeeLoading(row._id) || (row.installationFeeCharged && !isInstallationFeeWaived(row))" @click.stop @change="(e) => { e.target.checked = isInstallationFeeWaived(row); handleInstallationFeeToggle(row) }" />
          <span class="s">{{ getInstallationFeeStatus(row) }}</span>
        </label>
      </template>
      <template #cell-actions="{ row }"><AppButton size="sm" @click="openDetails(row._id)">Detalhes</AppButton></template>
    </AppDataTable>

    <SideDrawer v-if="showDetailsModal" size="md" @close="closeDetails">
      <template #header>
        <div class="dh">
          <span class="ad-hint">Assinatura</span>
          <h2>{{ store.selectedDetails?.clinic?.name || 'Carregando…' }}</h2>
          <div v-if="store.selectedDetails" class="ad-row wrap">
            <StatusBadge :variant="getStatusClass(store.selectedDetails.clinic.subscriptionStatus)" :label="getStatusLabel(store.selectedDetails.clinic.subscriptionStatus)" />
            <StatusBadge v-if="store.selectedDetails.clinic.overdue" variant="warning" :label="overdueLabel(store.selectedDetails.clinic.overdue)" />
            <span v-if="store.selectedDetails.subscription?.amount" class="ad-tag ad-num">{{ formatCurrency(store.selectedDetails.subscription.amount) }} / mês</span>
            <span v-if="store.selectedDetails.subscription" class="ad-tag" data-test="payment-method-tag">{{ paymentMethodLabel(store.selectedDetails.subscription.card) }}</span>
          </div>
        </div>
      </template>

      <template v-if="store.loadingDetails">
        <SkeletonLoader height="80px" radius="12px" /><SkeletonLoader height="160px" radius="12px" />
      </template>

      <template v-else-if="store.selectedDetails">
        <AppAlert v-if="store.selectedDetails.clinic.lastPaymentFailureDate" tone="error" :title="`Última cobrança recusada em ${formatDate(store.selectedDetails.clinic.lastPaymentFailureDate)}`">
          O Stripe tenta de novo automaticamente. Se a clínica pagou por fora, marque a fatura como paga abaixo.
        </AppAlert>

        <dl class="ad-kv">
          <div><dt>Responsável</dt><dd>{{ store.selectedDetails.clinic.responsibleName || '—' }}</dd></div>
          <div><dt>E-mail</dt><dd>{{ store.selectedDetails.clinic.owner?.email || '—' }}</dd></div>
          <div v-if="store.selectedDetails.clinic.overdue"><dt>Atraso</dt><dd>{{ overdueLabel(store.selectedDetails.clinic.overdue) }} · desde {{ formatDate(store.selectedDetails.clinic.overdue.since) }}</dd></div>
          <template v-if="store.selectedDetails.subscription">
            <div><dt>ID Stripe</dt><dd class="ad-mono">{{ store.selectedDetails.subscription.stripeSubscriptionId }}</dd></div>
            <div v-if="store.selectedDetails.subscription.currentPeriodEnd"><dt>Próxima cobrança</dt><dd class="ad-num">{{ formatDate(store.selectedDetails.subscription.currentPeriodEnd) }}</dd></div>
            <div data-test="payment-method"><dt>Forma de pagamento</dt><dd>{{ paymentMethodLabel(store.selectedDetails.subscription.card) }}</dd></div>
            <div><dt>Status no Stripe</dt><dd class="ad-mono">{{ store.selectedDetails.subscription.status }}</dd></div>
          </template>
        </dl>

        <div class="boxed ad-between">
          <div><span class="ad-label">Retirar taxa de instalação</span><p class="ad-hint">{{ getInstallationFeeStatus(store.selectedDetails.clinic) }}</p></div>
          <input type="checkbox" role="switch" class="ad-switch" :checked="isInstallationFeeWaived(store.selectedDetails.clinic)" aria-label="Retirar taxa de instalação" :disabled="isInstallationFeeLoading(store.selectedDetails.clinic._id) || (store.selectedDetails.clinic.installationFeeCharged && !isInstallationFeeWaived(store.selectedDetails.clinic))" @change="(e) => { e.target.checked = isInstallationFeeWaived(store.selectedDetails.clinic); handleInstallationFeeToggle(store.selectedDetails.clinic) }" />
        </div>

        <section>
          <h3 class="sec-title">Ações</h3>
          <div class="ad-row wrap">
            <AppButton v-if="!store.selectedDetails.clinic.subscriptionStatus || ['canceled', 'none'].includes(store.selectedDetails.clinic.subscriptionStatus)" :disabled="store.actionLoading" @click="handleGrantTrial(store.selectedDetails.clinic._id, store.selectedDetails.clinic.name)"><Gift :size="16" />Teste grátis de 30 dias</AppButton>
            <AppButton v-if="['active', 'trialing', 'past_due'].includes(store.selectedDetails.clinic.subscriptionStatus)" :disabled="store.actionLoading" @click="handleGrantFreeMonth(store.selectedDetails.clinic._id, store.selectedDetails.clinic.name)"><Gift :size="16" />1 mês grátis</AppButton>
            <AppButton v-if="store.selectedDetails.clinic.subscriptionStatus !== 'lifetime'" :disabled="store.actionLoading" @click="handleSetLifetime(store.selectedDetails.clinic._id, store.selectedDetails.clinic.name)"><Crown :size="16" />Tornar vitalícia</AppButton>
          </div>
        </section>

        <section v-if="store.selectedDetails.invoices?.length">
          <h3 class="sec-title">Faturas <small>últimas {{ store.selectedDetails.invoices.length }}</small></h3>
          <div class="inv-table">
            <div v-for="invoice in store.selectedDetails.invoices" :key="invoice.invoiceId" class="inv-row">
              <span class="cell"><span class="t ad-num">{{ formatDate(invoice.createdAtStripe) }}</span><span class="s ad-mono">{{ invoice.number || invoice.invoiceId }}</span></span>
              <span class="ad-num">{{ formatCurrency(invoice.amountDue) }}</span>
              <StatusBadge :variant="getInvoiceStatusClass(invoice)" :label="getInvoiceStatusLabel(invoice)" />
              <span class="inv-actions">
                <AppButton v-if="canMarkInvoicePaid(invoice)" size="sm" :disabled="store.actionLoading" @click="handleMarkInvoicePaidOutOfBand(invoice)">Pago fora</AppButton>
                <AppButton v-if="isSuperAdmin && invoice.status === 'paid'" size="sm" :to="{ path: '/finance', query: { tab: 'charges', clinicId: store.selectedDetails.clinic._id, clinicName: store.selectedDetails.clinic.name } }">Reembolsar</AppButton>
                <a v-if="invoice.hostedInvoiceUrl" :href="invoice.hostedInvoiceUrl" target="_blank" rel="noopener" class="ad-btn ghost sm icon" aria-label="Abrir fatura"><ExternalLink :size="16" /></a>
              </span>
            </div>
          </div>
        </section>
        <p v-else-if="!store.selectedDetails.subscription" class="ad-muted small">Nenhuma assinatura Stripe configurada.</p>

        <ClinicBillingTimeline :clinic-id="store.selectedDetails.clinic._id" />

        <section v-if="store.selectedDetails.schedule?.phases?.length">
          <h3 class="sec-title">Cronograma de fases</h3>
          <ol class="timeline">
            <li v-for="phase in store.selectedDetails.schedule.phases" :key="phase.index" :class="{ now: phase.isCurrent, past: phase.isPast }">
              <span class="t">{{ phase.coupon ? 'Mês grátis' : 'Cobrança normal' }}<StatusBadge v-if="phase.isCurrent" variant="info" label="Em andamento" /></span>
              <span class="s ad-num">{{ formatDate(phase.startDate) }} → {{ formatDate(phase.endDate) }}<template v-if="phase.metadata?.reason"> · {{ phase.metadata.reason }}</template></span>
            </li>
          </ol>
        </section>
      </template>
      <AppAlert v-else tone="error" title="Não foi possível carregar a assinatura.">Feche e abra os detalhes de novo.</AppAlert>

      <template #footer>
        <div class="dfoot">
          <AppButton v-if="isSuperAdmin" :to="{ path: '/finance', query: { tab: 'charges' } }">Reembolsar / ver cobranças</AppButton>
          <AppButton v-if="store.selectedDetails" variant="primary" :to="{ name: 'clinic-detail', params: { id: store.selectedDetails.clinic._id } }">Abrir clínica</AppButton>
        </div>
      </template>
    </SideDrawer>

    <AppModal :show="payOut.open" width="460px" :icon="CircleAlert" tone="warning" title="Marcar fatura como paga fora" :subtitle="`Fatura ${payOut.invoice?.number || payOut.invoice?.id || ''} de ${store.selectedDetails?.clinic?.name || ''}. Nenhuma cobrança será feita no cartão.`" @close="payOut.open = false">
      <div class="ad-field">
        <label for="pay-method" class="ad-label">Forma de pagamento</label>
        <select id="pay-method" v-model="payOut.method" class="ad-control"><option v-for="m in PAY_METHODS" :key="m">{{ m }}</option></select>
      </div>
      <div class="ad-field">
        <label for="pay-note" class="ad-label">Observação (opcional)</label>
        <textarea id="pay-note" v-model="payOut.note" class="ad-control" placeholder="Ex.: comprovante enviado pelo WhatsApp"></textarea>
      </div>
      <template #footer>
        <AppButton @click="payOut.open = false">Cancelar</AppButton>
        <AppButton variant="primary" :loading="store.actionLoading" @click="confirmPaidOutOfBand">Marcar como paga</AppButton>
      </template>
    </AppModal>
  </div>
</template>

<script setup>
import AppPageHeader from '@/components/global/AppPageHeader.vue'
import AppButton from '@/components/global/AppButton.vue'
import { useAuthStore } from '@/stores/auth'
import { ref, onMounted, computed } from 'vue'
import { useSubscriptionsStore } from '../stores/subscriptions.js'
import { useClinicsStore } from '../stores/clinics.js'
import { overdueLabel } from '../utils/overdue.js'
import { paymentMethodLabel } from '../utils/billing.js'
import { CircleAlert, CreditCard, Crown, ExternalLink, Gift, X } from 'lucide-vue-next'
import AppDataTable from '@/components/global/AppDataTable.vue'
import SearchInput from '@/components/global/SearchInput.vue'
import SideDrawer from '@/components/global/SideDrawer.vue'
import AppModal from '@/components/global/AppModal.vue'
import ClinicBillingTimeline from '@/components/pages/billing/ClinicBillingTimeline.vue'
import AppAlert from '@/components/global/AppAlert.vue'
import StatusBadge from '@/components/global/StatusBadge.vue'
import SkeletonLoader from '@/components/global/SkeletonLoader.vue'
import { watch } from 'vue'

// A Central Financeira (cobranças e reembolsos) é exclusiva de super admin.
const isSuperAdmin = computed(() => useAuthStore().user?.role === 'super admin')
const store = useSubscriptionsStore()
const clinicsStore = useClinicsStore()

const searchQuery = ref('')
const showDetailsModal = ref(false)
const brokenLogoIds = ref(new Set())
const filters = computed(() => store.filters)

// Status helpers
const statusLabels = {
  active: 'Ativo',
  trialing: 'Em Trial',
  past_due: 'Atrasado',
  canceled: 'Cancelado',
  lifetime: 'Vitalício',
  incomplete: 'Incompleto',
  unpaid: 'Não Pago'
}

const statusClasses = { active: 'success', trialing: 'violet', past_due: 'warning', canceled: 'danger', lifetime: 'success', incomplete: 'neutral', unpaid: 'danger' }
const columns = [
  { key: 'name', label: 'Clínica' },
  { key: 'status', label: 'Status', width: '200px' },
  { key: 'createdAt', label: 'Cadastro', width: '120px' },
  { key: 'failure', label: 'Último erro', width: '140px' },
  { key: 'fee', label: 'Taxa de instalação', width: '210px' },
  { key: 'actions', label: '', width: '110px', align: 'right' },
]
const STATUS_CARDS = [
  { key: 'active', label: 'Ativas', color: 'var(--sucesso-forte)' },
  { key: 'trialing', label: 'Em teste', color: 'var(--roxo-texto)' },
  { key: 'past_due', label: 'Atrasadas', color: 'var(--atencao-forte)' },
  { key: 'canceled', label: 'Canceladas', color: 'var(--erro-forte)' },
  { key: 'lifetime', label: 'Vitalícias', color: 'var(--slate-500)' },
  { key: 'none', label: 'Sem assinatura', color: 'var(--slate-300)' },
]
const pctOf = (key) => (store.summary.total ? Math.min(((store.summary[key] || 0) / store.summary.total) * 100, 100) : 0)
const fmtInt = (n) => new Intl.NumberFormat('pt-BR').format(n || 0)
let searchTimer
watch(searchQuery, () => { clearTimeout(searchTimer); searchTimer = setTimeout(handleSearch, 450) })

// "Pago fora da Stripe": formulário no lugar dos prompts do navegador.
const PAY_METHODS = ['Pix', 'Cartão', 'Débito', 'Dinheiro', 'Boleto', 'Transferência']
const payOut = ref({ open: false, invoice: null, method: 'Pix', note: '' })

function getStatusLabel(status) {
  return statusLabels[status] || 'Sem Assinatura'
}

function getStatusClass(status) {
  return statusClasses[status] || 'status-gray'
}

function formatDate(date) {
  if (!date) return '-'
  return new Date(date).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

function formatCurrency(amount) {
  if (!amount) return '-'
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(amount / 100)
}

function getInvoiceStatusLabel(invoice) {
  if (invoice.paidOutOfBand) return 'Pago fora'

  const labels = {
    paid: 'Paga',
    open: 'Aberta',
    draft: 'Rascunho',
    void: 'Cancelada',
    uncollectible: 'Incobrável'
  }

  return labels[invoice.status] || invoice.status || '-'
}

function getInvoiceStatusClass(invoice) {
  if (invoice.paidOutOfBand || invoice.status === 'paid') return 'success'
  if (invoice.status === 'open') return 'warning'
  if (invoice.status === 'uncollectible') return 'danger'
  return 'neutral'
}

function canMarkInvoicePaid(invoice) {
  return ['open', 'uncollectible'].includes(invoice.status)
}

function getInstallationFeeStatus(clinic) {
  if (isInstallationFeeWaived(clinic)) return 'Taxa retirada'
  if (clinic.installationFeeCharged) return 'Taxa já paga'
  return 'Pendente para o próximo checkout'
}

function isInstallationFeeLoading(id) {
  return store.installationFeeLoading.includes(id)
}

// Actions
async function setFilter(status) {
  await store.setStatusFilter(status)
}

async function handleSearch() {
  await store.setSearchFilter(searchQuery.value)
}

async function clearFilters() {
  searchQuery.value = ''
  await store.clearFilters()
}

async function changePage(page) {
  await store.fetchSubscriptions(page)
}

async function openDetails(id) {
  showDetailsModal.value = true
  await store.fetchDetails(id)
}

function closeDetails() {
  showDetailsModal.value = false
  store.clearDetails()
}

async function handleGrantTrial(id, name) {
  if (!confirm(`Conceder trial de 30 dias para "${name}"?`)) return
  const result = await store.grantTrial(id, 30)
  // O convite desta clínica exige cartão: liberar sem cartão é uma exceção que precisa de confirmação explícita (e fica auditada).
  if (result === 'card_required' && confirm(`O convite de "${name}" exige cartão cadastrado. Liberar o teste SEM cartão mesmo assim? A exceção fica registrada na auditoria.`)) {
    await store.grantTrial(id, 30, true)
  }
}

async function handleGrantFreeMonth(id, name) {
  if (!confirm(`Aplicar crédito de 1 mês grátis para "${name}"? A próxima fatura será R$0,00.`)) return
  await store.grantFreeMonth(id)
}

function isInstallationFeeWaived(clinic) {
  return Boolean(clinic?.installationFeeWaived || clinic?.installationFeeCanRestore)
}

async function handleInstallationFeeToggle(clinic) {
  if (clinic.installationFeeCharged && !isInstallationFeeWaived(clinic)) return
  const waived = !isInstallationFeeWaived(clinic)
  if (!confirm(waived ? `Retirar a taxa de instalação de "${clinic.name}"?` : `Colocar a taxa de instalação novamente para "${clinic.name}"?`)) return
  await store.setInstallationFeeWaived(clinic._id, waived)
}

function handleMarkInvoicePaidOutOfBand(invoice) {
  payOut.value = { open: true, invoice, method: 'Pix', note: '' }
}
async function confirmPaidOutOfBand() {
  const clinic = store.selectedDetails?.clinic
  const { invoice, method, note } = payOut.value
  if (!clinic?._id || !invoice) return
  await store.markInvoicePaidOutOfBand(clinic._id, invoice.invoiceId, { method: method || 'externo', note: note.trim() })
  payOut.value.open = false
}


async function handleSetLifetime(id, name) {
  if (!confirm(`Tornar assinatura de "${name}" vitalícia?`)) return
  await clinicsStore.updateSubscriptionStatus(id, 'lifetime')
  await store.fetchSubscriptions(store.pagination.page)
}

onMounted(() => {
  store.fetchSubscriptions()
})
</script>

<style scoped>
.page-heading-local h1 { font-size: 1.625rem; font-weight: 650; color: var(--slate-900); letter-spacing: -0.01em; }
.page-heading-local p { font-size: 0.875rem; color: var(--slate-500); margin-top: 0.25rem; }
.status-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 1rem; }
.status-card { text-align: left; font: inherit; cursor: pointer; padding: 1rem 1.125rem; display: flex; flex-direction: column; gap: 0.5rem; transition: border-color .15s, box-shadow .15s; }
.status-card:hover { border-color: var(--borda-hover); }
.status-card.on { border-color: var(--azul-principal); box-shadow: 0 0 0 3px rgba(0, 87, 255, 0.12); }
.status-card .lbl { font-size: 0.8125rem; font-weight: 500; color: var(--slate-500); }
.status-card .val { font-size: 1.375rem; font-weight: 600; color: var(--gray-900); letter-spacing: -0.02em; }
.grow-search { flex: 1 1 280px; width: auto; }
.total { font-size: 0.8125rem; }
.cell { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.t { font-weight: 500; color: var(--slate-700); display: inline-flex; align-items: center; gap: 0.5rem; }
.s { font-size: 0.78rem; color: var(--slate-500); }
.badges { display: flex; flex-wrap: wrap; gap: 0.375rem; }
.fail { color: var(--erro-texto); font-weight: 500; font-size: 0.8125rem; }
.fee { display: flex; align-items: center; gap: 0.625rem; cursor: pointer; }
.dh { padding: 1.25rem 1.5rem 1.125rem; display: flex; flex-direction: column; gap: 0.25rem; }
.dh h2 { font-size: 1.125rem; font-weight: 650; color: var(--slate-900); }
.wrap { flex-wrap: wrap; margin-top: 0.25rem; }
.boxed { padding: 0.75rem 0.875rem; border: 1px solid var(--borda-controle); border-radius: var(--radius-md); }
.sec-title { font-size: 0.875rem; font-weight: 600; color: var(--slate-900); margin-bottom: 0.625rem; }
.sec-title small { font-weight: 400; color: var(--slate-500); font-size: 0.75rem; margin-left: 0.25rem; }
.inv-table { border: 1px solid var(--borda-superficie); border-radius: var(--radius-lg); overflow: hidden; }
.inv-row { display: grid; grid-template-columns: minmax(0, 1.3fr) 1fr auto auto; gap: 0.75rem; align-items: center; padding: 0.625rem 1rem; border-top: 1px solid var(--borda-separacao); font-size: 0.875rem; }
.inv-row:first-child { border-top: 0; }
.inv-actions { display: flex; gap: 0.25rem; justify-content: flex-end; }
.timeline { list-style: none; margin: 0 0 0 0.5rem; padding: 0; border-left: 2px solid var(--borda-separacao); }
.timeline li { display: flex; flex-direction: column; gap: 2px; padding: 0.375rem 0 0.375rem 1rem; position: relative; }
.timeline li::before { content: ''; position: absolute; left: -6px; top: 0.75rem; width: 10px; height: 10px; border-radius: 999px; background: var(--slate-300); border: 2px solid #fff; }
.timeline li.now::before { background: var(--azul-principal); }
.timeline li.past { opacity: 0.7; }
.small { font-size: 0.875rem; }
.dfoot { display: flex; justify-content: flex-end; gap: 0.625rem; padding: 1rem 1.5rem; }
@media (max-width: 1100px) { .status-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 720px) {
  .status-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }
  .page-heading-local h1 { font-size: 1.375rem; }
  .total { display: none; }
  .inv-row { grid-template-columns: minmax(0, 1fr) auto; }
  .dfoot > * { flex: 1; }
}
</style>
