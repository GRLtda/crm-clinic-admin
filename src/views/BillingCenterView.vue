<template>
  <div class="ad-page billing-center">
    <AppPageHeader title="Saúde do faturamento" subtitle="Inadimplência, reembolsos, disputas, webhooks e operações da Stripe em um só lugar.">
      <template #actions>
        <AppButton @click="refresh"><RefreshCw :size="16" />Atualizar</AppButton>
      </template>
    </AppPageHeader>

    <AppAlert v-if="health && health.state !== 'ok'" :tone="healthInfo.tone" title="Stripe instável">
      {{ healthInfo.label }}. Nada é mostrado como concluído antes da confirmação da Stripe.
    </AppAlert>
    <AppAlert v-if="store.overviewError" tone="error" title="Resumo indisponível">{{ store.overviewError }}</AppAlert>

    <section class="kpis" aria-label="Resumo" :aria-busy="store.overviewLoading">
      <article v-for="card in cards" :key="card.label" class="ad-card kpi" :class="{ alert: card.alert }">
        <span class="ad-muted">{{ card.label }}</span>
        <b class="ad-num">{{ card.value }}</b>
        <small v-if="card.hint" class="ad-muted">{{ card.hint }}</small>
      </article>
    </section>

    <section class="panel">
      <div role="tablist" aria-label="Visões" class="ad-tabs tabs">
        <button v-for="item in TABS" :key="item.value" type="button" role="tab" :aria-selected="tab === item.value" :class="{ 'is-active': tab === item.value }" @click="setTab(item.value)">
          {{ item.label }}<span v-if="badgeFor(item.value)" class="count">{{ badgeFor(item.value) }}</span>
        </button>
      </div>

      <AppDataTable v-if="tab === 'delinquency'" :columns="COLS.delinquency" :rows="store.delinquency.rows" row-key="clinicId" :loading="store.delinquency.loading" :error="store.delinquency.error" :pagination="paging(store.delinquency)" empty-title="Nenhuma clínica inadimplente" @page-change="store.delinquency.fetch" @retry="store.delinquency.fetch(1)">
        <template #cell-clinicName="{ row }"><b>{{ row.clinicName || row.clinicId }}</b></template>
        <template #cell-state="{ row }"><StatusBadge v-bind="delinquencyBadge(row.state)" /></template>
        <template #cell-amountDue="{ row }"><span class="ad-num">{{ brl(row.amountDue) }}</span></template>
        <template #cell-nextAttemptAt="{ row }">{{ dateTime(row.nextAttemptAt) }}</template>
        <template #cell-failureMessage="{ row }"><span class="ad-muted">{{ row.failureMessage || '—' }}</span></template>
      </AppDataTable>

      <AppDataTable v-else-if="tab === 'refunds'" :columns="COLS.refunds" :rows="store.refunds.rows" row-key="refundId" :loading="store.refunds.loading" :error="store.refunds.error" :pagination="paging(store.refunds)" empty-title="Nenhum reembolso" @page-change="store.refunds.fetch" @retry="store.refunds.fetch(1)">
        <template #cell-amount="{ row }"><span class="ad-num">{{ brl(row.amount) }}</span></template>
        <template #cell-kind="{ row }">{{ row.kind === 'full' ? 'Integral' : 'Parcial' }}</template>
        <template #cell-origin="{ row }">{{ row.origin === 'stripe_dashboard' ? 'Painel da Stripe' : 'Painel admin' }}</template>
        <template #cell-refundedAt="{ row }">{{ dateTime(row.refundedAt) }}</template>
        <template #cell-status="{ row }"><StatusBadge :variant="row.status === 'succeeded' ? 'success' : row.status === 'failed' ? 'danger' : 'warning'" :label="row.status === 'succeeded' ? 'Concluído' : row.status === 'failed' ? 'Falhou' : 'Em andamento'" /></template>
      </AppDataTable>

      <AppDataTable v-else-if="tab === 'disputes'" :columns="COLS.disputes" :rows="store.disputes.rows" row-key="disputeId" :loading="store.disputes.loading" :error="store.disputes.error" :pagination="paging(store.disputes)" empty-title="Nenhuma disputa" @page-change="store.disputes.fetch" @retry="store.disputes.fetch(1)">
        <template #cell-clinicName="{ row }"><b>{{ row.clinicName || '—' }}</b></template>
        <template #cell-amount="{ row }"><span class="ad-num">{{ brl(row.amount) }}</span></template>
        <template #cell-outcome="{ row }"><StatusBadge v-bind="disputeBadge(row.outcome)" /></template>
        <template #cell-evidenceDueBy="{ row }"><span :class="{ warn: row.actionRequired }">{{ dateTime(row.evidenceDueBy) }}</span></template>
      </AppDataTable>

      <div v-else-if="tab === 'webhooks'">
        <div class="filters">
          <AppSegmented v-model="store.webhooks.filters.status" label="Situação" :options="WEBHOOK_FILTERS" @update:model-value="store.webhooks.fetch(1)" />
        </div>
        <AppDataTable :columns="COLS.webhooks" :rows="store.webhooks.rows" row-key="eventId" :loading="store.webhooks.loading" :error="store.webhooks.error" :pagination="paging(store.webhooks)" empty-title="Nenhum webhook nesta situação" @page-change="store.webhooks.fetch" @retry="store.webhooks.fetch(1)">
          <template #cell-eventId="{ row }"><span class="ad-mono">{{ row.eventId }}</span></template>
          <template #cell-status="{ row }"><StatusBadge v-bind="webhookBadge(row.status)" /></template>
          <template #cell-stripeCreated="{ row }">{{ dateTime(row.stripeCreated) }}</template>
          <template #cell-lastError="{ row }"><span class="ad-muted">{{ row.lastError?.message || '—' }}</span></template>
          <template #cell-actions="{ row }">
            <div v-if="canFinance && ['dead', 'failed'].includes(row.status)" class="row-actions">
              <AppButton size="sm" @click="store.requeueWebhook(row.eventId)">Reprocessar</AppButton>
              <AppButton size="sm" variant="ghost" @click="askDismiss(row)">Descartar</AppButton>
            </div>
          </template>
        </AppDataTable>
      </div>

      <div v-else-if="tab === 'operations'">
        <div class="filters">
          <AppButton v-if="canFinance" size="sm" @click="store.retryOperations()"><RotateCw :size="14" />Tentar as pendentes agora</AppButton>
        </div>
        <AppDataTable :columns="COLS.operations" :rows="store.operations.rows" :loading="store.operations.loading" :error="store.operations.error" :pagination="paging(store.operations)" empty-title="Nenhuma operação pendente" empty-text="Operações pedidas à Stripe aparecem aqui até serem confirmadas." @page-change="store.operations.fetch" @retry="store.operations.fetch(1)">
          <template #cell-label="{ row }">{{ row.type }}</template>
          <template #cell-status="{ row }"><StatusBadge v-bind="operationBadge(row.status)" /></template>
          <template #cell-nextAttemptAt="{ row }">{{ row.status === 'pending' ? dateTime(row.nextAttemptAt) : '—' }}</template>
          <template #cell-lastError="{ row }"><span class="ad-muted">{{ row.lastError?.message || '—' }}</span></template>
          <template #cell-actions="{ row }"><AppButton v-if="canFinance && ['pending', 'failed_permanent'].includes(row.status)" size="sm" @click="store.retryOperation(row._id)">Tentar agora</AppButton></template>
        </AppDataTable>
      </div>

      <div v-else>
        <div class="filters">
          <AppButton size="sm" :disabled="!canFinance" @click="store.runReconciliation('detect')"><Search :size="14" />Verificar divergências</AppButton>
          <AppButton size="sm" variant="primary" :disabled="!canFinance" @click="store.runReconciliation('fix')"><Wrench :size="14" />Verificar e corrigir</AppButton>
          <span class="ad-muted">A correção só lê a Stripe: nunca cria cobrança.</span>
        </div>
        <AppDataTable :columns="COLS.reconciliations" :rows="store.reconciliations.rows" :loading="store.reconciliations.loading" :error="store.reconciliations.error" empty-title="Nenhuma conciliação ainda">
          <template #cell-startedAt="{ row }">{{ dateTime(row.startedAt) }}</template>
          <template #cell-mode="{ row }">{{ row.mode === 'fix' ? 'Corrigir' : 'Verificar' }}</template>
          <template #cell-status="{ row }"><StatusBadge :variant="row.status === 'completed' ? 'success' : row.status === 'failed' ? 'danger' : 'info'" :label="row.status === 'completed' ? 'Concluída' : row.status === 'failed' ? 'Falhou' : 'Em andamento'" /></template>
          <template #cell-divergences="{ row }"><span class="ad-num">{{ row.stats?.divergences ?? 0 }} ({{ row.stats?.fixed ?? 0 }} corrigidas)</span></template>
        </AppDataTable>
      </div>
    </section>

    <AppModal :show="!!dismissing" width="480px" title="Descartar webhook" subtitle="O evento sai da fila de falhas e não será mais processado." @close="dismissing = null">
      <label class="ad-label" for="dn">Justificativa (obrigatória)</label>
      <textarea id="dn" v-model.trim="dismissNote" class="ad-control" rows="3" maxlength="300" placeholder="Ex.: conferido e resolvido manualmente no painel da Stripe" />
      <template #footer>
        <AppButton @click="dismissing = null">Cancelar</AppButton>
        <AppButton variant="primary" :disabled="dismissNote.length < 5" @click="confirmDismiss">Descartar</AppButton>
      </template>
    </AppModal>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { RefreshCw, RotateCw, Search, Wrench } from 'lucide-vue-next'
import AppPageHeader from '@/components/global/AppPageHeader.vue'
import AppButton from '@/components/global/AppButton.vue'
import AppAlert from '@/components/global/AppAlert.vue'
import AppDataTable from '@/components/global/AppDataTable.vue'
import AppSegmented from '@/components/global/AppSegmented.vue'
import AppModal from '@/components/global/AppModal.vue'
import StatusBadge from '@/components/global/StatusBadge.vue'
import { useAuthStore } from '@/stores/auth'
import { useBillingStore } from '@/stores/billing'
import { brl, dateTime, delinquencyBadge, disputeBadge, operationBadge, stripeHealth, webhookBadge } from '@/utils/billing'

const store = useBillingStore()
const auth = useAuthStore()
const canFinance = computed(() => auth.user?.role === 'super admin')

const TABS = [
  { value: 'delinquency', label: 'Inadimplência' },
  { value: 'refunds', label: 'Reembolsos' },
  { value: 'disputes', label: 'Disputas' },
  { value: 'webhooks', label: 'Webhooks' },
  { value: 'operations', label: 'Operações' },
  { value: 'reconciliations', label: 'Conciliação' },
]
const WEBHOOK_FILTERS = [
  { value: '', label: 'Todos' },
  { value: 'pending', label: 'Na fila' },
  { value: 'failed', label: 'Com falha' },
  { value: 'dead', label: 'DLQ' },
]
const COLS = {
  delinquency: [{ key: 'clinicName', label: 'Clínica' }, { key: 'state', label: 'Situação' }, { key: 'daysOverdue', label: 'Dias em atraso', align: 'right' }, { key: 'amountDue', label: 'Em aberto', align: 'right' }, { key: 'attemptCount', label: 'Tentativas', align: 'right' }, { key: 'nextAttemptAt', label: 'Próxima tentativa' }, { key: 'failureMessage', label: 'Motivo' }],
  refunds: [{ key: 'refundedAt', label: 'Data' }, { key: 'amount', label: 'Valor', align: 'right' }, { key: 'kind', label: 'Tipo' }, { key: 'origin', label: 'Origem' }, { key: 'status', label: 'Situação' }, { key: 'invoiceId', label: 'Fatura' }],
  disputes: [{ key: 'clinicName', label: 'Clínica' }, { key: 'amount', label: 'Valor', align: 'right' }, { key: 'reason', label: 'Motivo' }, { key: 'outcome', label: 'Situação' }, { key: 'evidenceDueBy', label: 'Enviar provas até' }],
  webhooks: [{ key: 'eventId', label: 'Evento' }, { key: 'type', label: 'Tipo' }, { key: 'status', label: 'Situação' }, { key: 'stripeCreated', label: 'Data na Stripe' }, { key: 'attempts', label: 'Tentativas', align: 'right' }, { key: 'lastError', label: 'Último erro' }, { key: 'actions', label: '', align: 'right' }],
  operations: [{ key: 'label', label: 'Operação' }, { key: 'status', label: 'Situação' }, { key: 'attempts', label: 'Tentativas', align: 'right' }, { key: 'nextAttemptAt', label: 'Próxima tentativa' }, { key: 'lastError', label: 'Último erro' }, { key: 'actions', label: '', align: 'right' }],
  reconciliations: [{ key: 'startedAt', label: 'Início' }, { key: 'mode', label: 'Modo' }, { key: 'status', label: 'Situação' }, { key: 'divergences', label: 'Divergências' }],
}

const tab = ref('delinquency')
const lists = { delinquency: store.delinquency, refunds: store.refunds, disputes: store.disputes, webhooks: store.webhooks, operations: store.operations, reconciliations: store.reconciliations }
const paging = (list) => ({ page: list.page.page, pages: list.page.pages, total: list.page.total })
function setTab(value) { tab.value = value; lists[value].fetch(1) }

const overview = computed(() => store.overview)
const health = computed(() => overview.value?.stripe)
const healthInfo = computed(() => stripeHealth(health.value?.state))
const cards = computed(() => {
  const o = overview.value
  if (!o) return []
  return [
    { label: 'Assinaturas ativas', value: o.subscriptions.active, hint: `${o.subscriptions.trialing} em teste` },
    { label: 'Inadimplentes', value: o.delinquency.delinquent + o.delinquency.recovering, hint: `${o.delinquency.recovering} em recuperação`, alert: o.delinquency.delinquent > 0 },
    { label: 'Recebido em 30 dias', value: brl(o.payments.paidLast30Days.amount), hint: `${o.payments.paidLast30Days.count} pagamentos` },
    { label: 'Reembolsado em 30 dias', value: brl(o.refunds.last30Days.amount), hint: `${o.refunds.last30Days.count} reembolsos` },
    { label: 'Disputas abertas', value: o.disputes.open, hint: `${o.disputes.actionRequired} exigem ação`, alert: o.disputes.actionRequired > 0 },
    { label: 'Webhooks na DLQ', value: o.webhooks.dead, hint: `${o.webhooks.failed} com falha`, alert: o.webhooks.dead > 0 },
    { label: 'Operações pendentes', value: o.operations.awaitingProcessing, hint: `${o.operations.failed} falharam`, alert: o.operations.failed > 0 },
    { label: 'Divergências', value: o.sync.divergentSubscriptions, hint: o.sync.lastReconciliation ? `última conciliação ${dateTime(o.sync.lastReconciliation.at)}` : 'nenhuma conciliação ainda', alert: o.sync.divergentSubscriptions > 0 },
  ]
})
function badgeFor(value) {
  const o = overview.value
  if (!o) return 0
  return { delinquency: o.delinquency.delinquent, disputes: o.disputes.actionRequired, webhooks: o.webhooks.dead, operations: o.operations.failed }[value] || 0
}

const dismissing = ref(null)
const dismissNote = ref('')
function askDismiss(row) { dismissing.value = row; dismissNote.value = '' }
async function confirmDismiss() {
  await store.dismissWebhook(dismissing.value.eventId, dismissNote.value)
  dismissing.value = null
}

function refresh() { store.fetchOverview(); lists[tab.value].fetch(1) }
onMounted(() => { store.fetchOverview(); store.delinquency.fetch(1) })
</script>

<style scoped>
.kpis { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 0.75rem; margin-bottom: 1rem; }
.kpi { display: flex; flex-direction: column; gap: 0.15rem; padding: 0.9rem 1rem; }
.kpi b { font-size: 1.4rem; }
.kpi.alert { border-color: var(--ad-danger, #dc2626); }
.tabs .count { margin-left: 0.4rem; background: var(--ad-danger, #dc2626); color: #fff; border-radius: 999px; padding: 0 0.4rem; font-size: 0.7rem; }
.filters { display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 0; flex-wrap: wrap; }
.row-actions { display: inline-flex; gap: 0.4rem; }
.warn { color: var(--ad-danger, #dc2626); font-weight: 600; }
</style>
