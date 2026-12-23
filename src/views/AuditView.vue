<script setup>
import AppAlert from '@/components/global/AppAlert.vue'
import AppEmptyState from '@/components/global/AppEmptyState.vue'
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { AlertCircle, ChevronDown, Filter, RefreshCw, Search, ShieldCheck, WalletCards } from 'lucide-vue-next'
import AppPageHeader from '../components/global/AppPageHeader.vue'
import AppPagination from '../components/global/AppPagination.vue'
import SkeletonLoader from '../components/global/SkeletonLoader.vue'
import StatusBadge from '../components/global/StatusBadge.vue'
import AuditId from '../components/pages/audits/AuditId.vue'
import { useFinancialAuditStore, useSystemAuditStore } from '../stores/audits'

const props = defineProps({ kind: { type: String, required: true } })
const route = useRoute()
const router = useRouter()
const isFinancial = computed(() => props.kind === 'financial')
const store = isFinancial.value ? useFinancialAuditStore() : useSystemAuditStore()
const expanded = ref(new Set())
const debounceTimer = ref()

const filters = reactive({
  search: String(route.query.search || ''), startDate: String(route.query.startDate || '').slice(0, 10),
  endDate: String(route.query.endDate || '').slice(0, 10), clinicId: String(route.query.clinicId || ''),
  userId: String(route.query.userId || ''), action: String(route.query.action || ''),
  eventType: String(route.query.eventType || ''), outcome: String(route.query.outcome || ''), source: String(route.query.source || ''),
  limit: Math.min(100, Math.max(1, Number(route.query.limit) || 20))
})

const outcomeOptions = computed(() => isFinancial.value
  ? [['', 'Todos os resultados'], ['PENDING', 'Pendente'], ['SUCCESS', 'Sucesso'], ['FAILURE', 'Falha']]
  : [['', 'Todos os resultados'], ['SUCCESS', 'Sucesso'], ['FAILURE', 'Falha'], ['DENIED', 'Negado']])
const actionOptions = [
  ['', 'Todas as ações'],
  ['ADMIN_LOGIN_SUCCESS', 'Login administrativo'], ['ADMIN_LOGIN_FAILURE', 'Falha no login administrativo'],
  ['LOGIN_SUCCESS', 'Login de usuário'], ['LOGIN_FAILURE', 'Falha no login de usuário'],
  ['ACCOUNT_CREATE', 'Conta criada'], ['ACCOUNT_UPDATE', 'Conta alterada'],
  ['PASSWORD_RESET', 'Senha redefinida'], ['ADMIN_PASSWORD_CHANGE', 'Senha administrativa alterada'],
  ['ADMIN_LOGOUT', 'Saída administrativa'], ['TERMS_ACCEPTED', 'Termos aceitos'],
  ['PRIVACY_POLICY_ACCEPTED', 'Privacidade aceita'],
  ['RATE_LIMIT_BLOCK', 'IP bloqueado'], ['RATE_LIMIT_UNBLOCK', 'IP desbloqueado'],
  ['SUBSCRIPTION_CHECKOUT_STARTED', 'Assinatura iniciada'],
  ['SUBSCRIPTION_CANCELLATION_REQUESTED', 'Cancelamento solicitado'],
  ['EMPLOYEE_INVITE_CREATE', 'Convite de equipe'], ['EMPLOYEE_INVITE_CANCEL', 'Convite cancelado'],
  ['EMPLOYEE_INVITE_ACCEPT', 'Convite aceito'], ['EMPLOYEE_ROLE_UPDATE', 'Cargo alterado'],
  ['EMPLOYEE_REMOVE', 'Usuário removido'], ['EMPLOYEE_LEAVE', 'Saiu da equipe'], ['USER_ACTIVATE', 'Usuário ativado'],
  ['USER_DEACTIVATE', 'Usuário desativado'], ['ADMIN_ACCESS_CHANGE', 'Acesso administrativo alterado'],
  ['ADMIN_DELETE', 'Acesso administrativo removido'], ['ADMIN_2FA_RESET', 'Duas etapas desligada por outro admin'], ['STORAGE_RECONCILIATION_RUN', 'Verificação de armazenamento'],
]
const quickFilters = [
  { label: 'Todos', action: '', outcome: '' },
  { label: 'Login admin', action: 'ADMIN_LOGIN_SUCCESS', outcome: '' },
  { label: 'Falhas', action: '', outcome: 'FAILURE' },
  { label: 'IPs bloqueados', action: 'RATE_LIMIT_BLOCK', outcome: '' },
  { label: 'Contas criadas', action: 'ACCOUNT_CREATE', outcome: '' },
  { label: 'Assinaturas', action: 'SUBSCRIPTION_CHECKOUT_STARTED', outcome: '' },
]
const sourceOptions = [['', 'Todas as origens'], ['USER_REQUEST', 'Solicitação do usuário'], ['ADMIN_REQUEST', 'Solicitação administrativa'], ['STRIPE_WEBHOOK', 'Webhook Stripe'], ['SYSTEM_JOB', 'Rotina do sistema'], ['MANUAL_ADJUSTMENT', 'Ajuste manual']]
const title = computed(() => isFinancial.value ? 'Auditoria financeira' : 'Auditoria do sistema')
const subtitle = computed(() => isFinancial.value ? 'Acompanhe eventos de cobrança e assinatura.' : 'Acompanhe contas, acessos, segurança, equipe e assinaturas.')

function isoBoundary(value, end = false) {
  if (!value) return undefined
  return new Date(`${value}T${end ? '23:59:59.999' : '00:00:00.000'}`).toISOString()
}
function requestParams(page = Number(route.query.page) || 1) {
  const common = { page, limit: filters.limit, startDate: isoBoundary(filters.startDate), endDate: isoBoundary(filters.endDate, true), clinicId: filters.clinicId || undefined, outcome: filters.outcome || undefined, search: filters.search.trim() || undefined }
  return isFinancial.value
    ? { ...common, eventType: filters.eventType || undefined, source: filters.source || undefined }
    : { ...common, userId: filters.userId || undefined, action: filters.action || undefined }
}
async function load(page = Number(route.query.page) || 1) {
  const params = requestParams(page)
  const query = Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== ''))
  await router.replace({ query })
  await store.fetchAudits(params)
}
function applyFilters() { load(1) }
function applyQuickFilter(preset) {
  filters.action = preset.action
  filters.outcome = preset.outcome
  load(1)
}
function clearFilters() {
  Object.assign(filters, { search: '', startDate: '', endDate: '', clinicId: '', userId: '', action: '', eventType: '', outcome: '', source: '', limit: 20 })
  load(1)
}
function toggle(id) {
  const next = new Set(expanded.value)
  next.has(id) ? next.delete(id) : next.add(id)
  expanded.value = next
}
watch(() => filters.search, () => { clearTimeout(debounceTimer.value); debounceTimer.value = setTimeout(() => load(1), 400) })
onMounted(() => load())
onBeforeUnmount(() => clearTimeout(debounceTimer.value))

const fallback = value => value === undefined || value === null || value === '' ? 'Não informado' : String(value)
function displayValue(value) {
  if (value === undefined || value === null || value === '') return 'Não informado'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}
function formatDate(value) {
  if (!value || Number.isNaN(new Date(value).getTime())) return 'Não informado'
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'medium' }).format(new Date(value))
}
function formatMoney(amount) {
  if (amount?.value == null) return 'Não informado'
  try { return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: (amount.currency || 'BRL').toUpperCase() }).format(amount.value / 100) }
  catch { return `${amount.value / 100} ${amount.currency || 'BRL'}` }
}
function outcomeLabel(value) { return { SUCCESS: 'Sucesso', FAILURE: 'Falha', DENIED: 'Negado', PENDING: 'Pendente' }[value] || fallback(value) }
function outcomeVariant(value) { return value === 'SUCCESS' ? 'success' : value === 'PENDING' ? 'neutral' : 'danger' }
function actorName(item) { return (item.actor?.type === 'SYSTEM' ? null : item.actor?.name || item.actor?.email) || item.target?.email || item.target?.name || (item.action === 'RATE_LIMIT_BLOCK' ? 'Sistema' : 'Não informado') }
function eventTitle(item) { return item.title || item.description || fallback(item.action) }
function eventContext(item) { return item.displayReason || (item.title && item.description !== item.title ? item.description : '') }
function clinicName(item) { return item.clinicSnapshot?.name || item.clinicSnapshot?.email || 'Não informado' }
function snapshotId(snapshot, legacy) { return snapshot?.id || legacy || '' }
</script>

<template>
  <section class="audit-page ad-page">
    <AppPageHeader :title="title" :subtitle="subtitle">
      <template #actions>
        <button class="ad-btn" type="button" :disabled="store.refreshing" @click="load()"><RefreshCw :size="16" :class="{ spinning: store.refreshing }" /> Atualizar</button>
      </template>
    </AppPageHeader>

    <form class="filters-card" @submit.prevent="applyFilters">
      <div class="search-field"><Search :size="18" /><input v-model="filters.search" type="search" :placeholder="isFinancial ? 'Buscar descrição, clínica, assinante, invoice...' : 'Buscar descrição, ator, clínica ou alvo...'" /></div>
      <label><span>Data inicial</span><input v-model="filters.startDate" type="date" /></label>
      <label><span>Data final</span><input v-model="filters.endDate" type="date" /></label>
      <label><span>Clínica (ID)</span><input v-model.trim="filters.clinicId" placeholder="ObjectId da clínica" /></label>
      <label v-if="!isFinancial"><span>Usuário autor (ID)</span><input v-model.trim="filters.userId" placeholder="ObjectId do usuário" /></label>
      <label v-if="isFinancial"><span>Tipo do evento</span><input v-model.trim="filters.eventType" placeholder="Ex.: PAYMENT_APPROVED" /></label>
      <label v-else><span>Ação</span><select v-model="filters.action"><option v-for="option in actionOptions" :key="option[0]" :value="option[0]">{{ option[1] }}</option></select></label>
      <label><span>Resultado</span><select v-model="filters.outcome"><option v-for="option in outcomeOptions" :key="option[0]" :value="option[0]">{{ option[1] }}</option></select></label>
      <label v-if="isFinancial"><span>Origem</span><select v-model="filters.source"><option v-for="option in sourceOptions" :key="option[0]" :value="option[0]">{{ option[1] }}</option></select></label>
      <label><span>Por página</span><select v-model.number="filters.limit"><option :value="10">10</option><option :value="20">20</option><option :value="50">50</option><option :value="100">100</option></select></label>
      <div class="filter-actions"><button type="button" class="ad-btn" @click="clearFilters">Limpar</button><button type="submit" class="ad-btn pri"><Filter :size="16" /> Aplicar filtros</button></div>
    </form>
    <div v-if="!isFinancial" class="quick-filters" aria-label="Filtros rápidos">
      <button v-for="preset in quickFilters" :key="preset.label" type="button" :class="{ active: filters.action === preset.action && filters.outcome === preset.outcome }" @click="applyQuickFilter(preset)">{{ preset.label }}</button>
    </div>

    <AppAlert v-if="store.error" tone="error" title="Não foi possível carregar a auditoria.">
      {{ store.error.message }}
      <span v-if="store.error.errorId" class="err-id">ID do erro: <AuditId :value="store.error.errorId" /></span>
      <span v-if="store.error.requestId" class="err-id">ID da requisição: <AuditId :value="store.error.requestId" /></span>
      <template #actions><button type="button" class="ad-btn sm" @click="load()">Tentar de novo</button></template>
    </AppAlert>

    <div v-else-if="!store.error && store.items.length" class="audit-list" :class="{ refreshing: store.refreshing }">
      <article v-for="item in store.items" :key="item._id" class="audit-item">
        <button type="button" class="audit-summary" :aria-expanded="expanded.has(item._id)" @click="toggle(item._id)">
          <div class="event-mark" :class="`mark-${item.outcome?.toLowerCase()}`"><component :is="isFinancial ? WalletCards : ShieldCheck" :size="20" /></div>
          <div class="event-main"><div class="event-title"><strong>{{ isFinancial ? fallback(item.description) : eventTitle(item) }}</strong><StatusBadge :variant="outcomeVariant(item.outcome)" :label="outcomeLabel(item.outcome)" /></div><div v-if="!isFinancial && eventContext(item)" class="event-context">{{ eventContext(item) }}</div><div class="event-meta"><span class="event-person">{{ isFinancial ? clinicName(item) : actorName(item) }}</span><span>{{ isFinancial ? fallback(item.eventType) : fallback(item.displaySource) }}</span><span>{{ formatDate(item.createdAt) }}</span></div></div>
          <div v-if="isFinancial" class="amount">{{ formatMoney(item.amount) }}</div><ChevronDown class="chevron" :class="{ open: expanded.has(item._id) }" :size="19" />
        </button>
        <div v-if="expanded.has(item._id)" class="audit-details">
          <div class="detail-grid">
            <div><span>ID do evento</span><AuditId :value="item._id" /></div>
            <div v-if="item.clinic || item.clinicSnapshot"><span>Clínica</span><AuditId :value="snapshotId(item.clinicSnapshot, item.clinic)" :label="clinicName(item)" /></div>
            <div><span>Usuário relacionado</span><AuditId :value="snapshotId(item.actor, item.user)" :label="actorName(item)" /></div>
            <div><span>Origem</span><strong>{{ isFinancial ? fallback(item.source) : fallback(item.displaySource) }}</strong></div>
            <template v-if="!isFinancial">
              <div v-if="item.target?.id && item.target.id !== item.actor?.id"><span>Alvo</span><AuditId :value="item.target.id" :label="item.target?.name || item.target?.email || ''" /></div>
              <div v-if="item.ip"><span>Endereço IP</span><strong>{{ item.ip }}</strong></div>
              <div v-if="item.requestId"><span>ID da requisição</span><AuditId :value="item.requestId" /></div>
              <div v-if="item.userAgent" class="wide"><span>Navegador e dispositivo</span><strong class="technical-value">{{ item.userAgent }}</strong></div>
            </template>
            <template v-else>
              <div><span>Assinante</span><AuditId :value="item.subscriberSnapshot?.id" :label="item.subscriberSnapshot?.name || item.subscriberSnapshot?.email || ''" /></div><div><span>Correlação</span><AuditId :value="item.correlationId" /></div><div><span>Request ID</span><AuditId :value="item.requestId" /></div>
              <div><span>Plano</span><strong>{{ fallback(item.plan?.name || item.plan?.current) }}</strong><small v-if="item.plan?.previous">Anterior: {{ item.plan.previous }}</small></div><div><span>Status</span><strong>{{ fallback(item.status?.current) }}</strong><small v-if="item.status?.previous">Anterior: {{ item.status.previous }}</small></div><div><span>Período</span><strong>{{ formatDate(item.billingPeriod?.start) }} — {{ formatDate(item.billingPeriod?.end) }}</strong></div>
              <div v-for="(value, key) in item.stripe" :key="key"><span>Stripe · {{ key }}</span><AuditId :value="value" /></div>
            </template>
          </div>
          <div v-if="!isFinancial && item.details?.summary && !item.displayReason" class="detail-section"><span>Resumo</span><p>{{ item.details.summary }}</p></div>
          <div v-if="!isFinancial && item.details?.changes?.length" class="changes"><span>Alterações</span><div v-for="(change, index) in item.details.changes" :key="`${change.field}-${index}`" class="change-row"><strong>{{ change.field }}</strong><code>{{ displayValue(change.old) }}</code><span>→</span><code>{{ displayValue(change.new) }}</code></div></div>
        </div>
      </article>
    </div>
    <div v-else-if="!store.error" class="ad-card"><AppEmptyState title="Nenhum evento encontrado" text="Não há registros para os filtros informados." :icon="isFinancial ? WalletCards : ShieldCheck"><template #actions><button type="button" class="ad-btn" @click="clearFilters">Limpar filtros</button></template></AppEmptyState></div>

    <AppPagination v-if="!store.loading && !store.error && store.pagination.pages > 1" :current-page="store.pagination.page" :total-pages="store.pagination.pages" :total-items="store.pagination.total" :items-on-page="store.items.length" label="eventos" @page-changed="load" />
  </section>
</template>

<style scoped>
.audit-page { color: var(--slate-900); }
.spinning { animation: spin 1s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }
.quick-filters { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: -.5rem; }
.quick-filters button { height: 32px; padding: 0 .75rem; border: 1px solid var(--borda-controle); border-radius: var(--radius-pill); background: #fff; color: var(--slate-600); cursor: pointer; font: 500 .8125rem var(--fonte-principal); }
.quick-filters button:hover { border-color: var(--borda-hover); color: var(--slate-900); }
.quick-filters button.active { border-color: var(--azul-300); background: var(--azul-50); color: var(--azul-principal); font-weight: 600; }
.filters-card { display: grid; grid-template-columns: repeat(5, minmax(140px, 1fr)); gap: .875rem; padding: 1.25rem; border: 1px solid var(--borda-superficie); border-radius: var(--radius-card); background: #fff; box-shadow: var(--shadow-card); }
.filters-card label { display: flex; flex-direction: column; gap: .375rem; }
.filters-card label span { color: var(--slate-700); font-size: .8125rem; font-weight: 600; }
.filters-card input, .filters-card select { box-sizing: border-box; width: 100%; height: 42px; padding: 0 .75rem; border: 1px solid var(--borda-controle); border-radius: var(--radius-md); background: #fff; color: var(--slate-900); font: inherit; font-size: .875rem; outline: none; }
.filters-card input:hover, .filters-card select:hover { border-color: var(--borda-hover); }
.filters-card input:focus, .filters-card select:focus { border-color: var(--borda-foco); box-shadow: var(--shadow-foco); }
.search-field { position: relative; grid-column: span 2; align-self: end; }
.search-field svg { position: absolute; top: 12px; left: 12px; color: var(--slate-400); }
.search-field input { padding-left: 2.375rem; }
.filter-actions { display: flex; align-self: end; justify-content: flex-end; gap: .5rem; }
.err-id { display: block; margin-top: .25rem; font-size: .8125rem; }
.audit-list { overflow: hidden; border: 1px solid var(--borda-superficie); border-radius: var(--radius-lg); background: #fff; transition: opacity .2s; box-shadow: var(--shadow-card); }
.audit-list.refreshing { opacity: .6; pointer-events: none; }
.audit-item + .audit-item { border-top: 1px solid var(--borda-separacao); }
.audit-summary { display: flex; align-items: center; width: 100%; border: 0; background: #fff; text-align: left; cursor: pointer; font: inherit; }
.audit-summary:hover { background: var(--slate-50); }
.event-mark { display: grid; flex: 0 0 auto; place-items: center; background: var(--slate-100); color: var(--slate-600); }
.mark-success { color: var(--sucesso-texto); background: #ecfdf5; }
.mark-failure, .mark-denied { color: var(--erro-texto); background: #fef2f2; }
.mark-pending { color: var(--atencao-texto); background: #fffbeb; }
.event-main { min-width: 0; flex: 1; }
.event-title { display: flex; align-items: center; gap: .625rem; }
.event-title strong { overflow: hidden; color: var(--slate-900); text-overflow: ellipsis; white-space: nowrap; }
.event-meta { display: flex; color: var(--slate-500); }
.event-meta span + span::before { content: '•'; color: #cbd5e1; }
.amount { color: var(--slate-900); font-weight: 650; white-space: nowrap; font-variant-numeric: tabular-nums; }
.chevron { color: var(--slate-400); transition: transform .2s; }
.chevron.open { transform: rotate(180deg); }
.detail-grid { display: grid; border: 1px solid var(--borda-superficie); border-radius: var(--radius-md); background: #fff; }
.detail-grid > div { display: flex; min-width: 0; flex-direction: column; }
.detail-grid small { color: var(--slate-500); font-size: .72rem; }
.wide { grid-column: span 2; }
.detail-section, .changes { margin-top: .75rem; padding: .875rem 1rem; border: 1px solid var(--borda-superficie); border-radius: var(--radius-md); background: #fff; }
.detail-section p { margin: .35rem 0 0; font-size: .85rem; }
.change-row { display: grid; grid-template-columns: 1fr 2fr auto 2fr; align-items: center; gap: .6rem; margin-top: .55rem; font-size: .78rem; }
.change-row code { padding: .4rem; overflow-wrap: anywhere; border-radius: var(--radius-xs); background: var(--slate-100); font-family: var(--fonte-mono); }
.skeleton-list .audit-row { display: flex; align-items: center; gap: 1rem; padding: 1rem 1.25rem; }
.skeleton-copy { display: flex; flex: 1; flex-direction: column; gap: .55rem; }
@media (max-width: 1100px) { .filters-card { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 720px) { .filters-card { grid-template-columns: 1fr; } .search-field { grid-column: span 1; } .filter-actions { justify-content: stretch; } .filter-actions button { flex: 1; } .audit-summary { align-items: flex-start; } .event-title, .event-meta { align-items: flex-start; flex-direction: column; } .event-meta span + span::before { display: none; } .amount { display: none; } .change-row { grid-template-columns: 1fr; } .change-row > span { display: none; } }
.audit-item { border-left: 3px solid transparent; }
.audit-item:has(.mark-failure),.audit-item:has(.mark-denied) { border-left-color: #ef4444; }
.audit-item:has(.mark-success) { border-left-color: var(--sucesso-forte); }
.audit-summary { gap: 1rem; padding: 1.05rem 1.25rem; }
.audit-summary[aria-expanded="true"] { background: #f8fafc; }
.event-mark { width: 40px; height: 40px; border-radius: 11px; }
.event-title strong { font-size: .94rem; font-weight: 600; letter-spacing: -.01em; }
.event-context { margin-top: .3rem; color: var(--slate-600); font-size: .8rem; }
.event-meta { align-items: center; flex-wrap: wrap; gap: .35rem .7rem; margin-top: .45rem; font-size: .77rem; }
.event-meta .event-person { color: var(--slate-700); font-weight: 600; }
.event-meta span + span::before { margin-right: .7rem; }
.audit-details { padding: 0 1.25rem 1.1rem 5.2rem; background: #f8fafc; }
.detail-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem 1.5rem; padding: 1.15rem 1.25rem; border-color: var(--borda-superficie);  }
.detail-grid > div { gap: .4rem; }
.detail-grid span,.detail-section > span,.changes > span { color: var(--slate-500); font-size: .68rem; letter-spacing: .04em; }
.detail-grid strong { color: var(--slate-900); font-size: .8rem; font-weight: 600; text-transform: none; }
.detail-grid .technical-value { color: var(--slate-500); font-size: .75rem; font-weight: 400; line-height: 1.5; }
.detail-section,.changes { border-color: var(--borda-superficie);  }
@media (max-width: 1100px) { .detail-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 700px) { .audit-summary { padding: .9rem; }.audit-details { padding: 0 .75rem .85rem; }.detail-grid { grid-template-columns: 1fr; }.event-title strong { white-space: normal; }.event-meta { align-items: flex-start; }.wide { grid-column: auto; } }
</style>
