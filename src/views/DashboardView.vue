<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRight, Building2, CalendarClock, ChevronDown, ChevronRight, CircleAlert, Coins, CreditCard, HardDrive, MoonStar, RefreshCw, Timer } from 'lucide-vue-next'
import { useDashboardStore } from '../stores/dashboard.js'
import AppPageHeader from '../components/global/AppPageHeader.vue'
import AppDataTable from '../components/global/AppDataTable.vue'
import AppAlert from '../components/global/AppAlert.vue'
import AppButton from '../components/global/AppButton.vue'
import AppSegmented from '../components/global/AppSegmented.vue'
import StatusBadge from '../components/global/StatusBadge.vue'
import SkeletonLoader from '../components/global/SkeletonLoader.vue'
import KPICard from '../components/layout/KPICard.vue'
import AreaChart from '../components/layout/charts/AreaChart.vue'
import DoughnutChart from '../components/layout/charts/DoughnutChart.vue'
import { overdueShort } from '../utils/overdue'
import { formatBrl, formatInt, formatPercent, formatTokens, formatUsd, plural } from '../utils/liaFormat'

const store = useDashboardStore()
const periods = [
  { label: '7 dias', value: '7d' },
  { label: '30 dias', value: '1m' },
  { label: '6 meses', value: '6m' },
  { label: '12 meses', value: '12m' },
]
const STATUS_LABELS = { active: 'Ativas', trialing: 'Em teste', past_due: 'Atrasadas', unpaid: 'Não pagas', canceled: 'Canceladas', lifetime: 'Vitalícias', incomplete: 'Incompletas', incomplete_expired: 'Expiradas', none: 'Sem assinatura' }

const data = computed(() => store.summary)
const money = computed(() => data.value?.permissions?.money)
const lia = computed(() => (data.value?.lia && !data.value.lia.unavailable ? data.value.lia : null))
const revenue = computed(() => data.value?.revenue)
const funnel = computed(() => data.value?.funnel)

const clinicsChart = computed(() => ({
  categories: (funnel.value?.newClinics || []).map((item) => item.dateLabel),
  series: [{ name: 'Novas clínicas', data: (funnel.value?.newClinics || []).map((item) => item.count) }],
}))
// Status das assinaturas: barra empilhada + lista com badge (cor de status, sempre com palavra).
const STATUS_TONE = { active: ['success', '#10b981'], lifetime: ['success', '#047857'], trialing: ['violet', '#7c3aed'], past_due: ['warning', '#f59e0b'], unpaid: ['danger', '#b91c1c'], canceled: ['danger', '#ef4444'] }
const statusRows = computed(() => {
  const rows = (data.value?.base.byStatus || []).filter((r) => r.count > 0).sort((a, b) => b.count - a.count)
  const total = rows.reduce((a, r) => a + r.count, 0)
  return rows.map((r) => ({
    key: r.status,
    label: STATUS_LABELS[r.status] || r.status,
    count: r.count,
    variant: STATUS_TONE[r.status]?.[0] || 'neutral',
    color: STATUS_TONE[r.status]?.[1] || '#cbd5e1',
    pct: total ? (r.count / total) * 100 : 0,
  }))
})
// Ticket médio = receita mensal ÷ clínicas pagantes (só com permissão de ver valores).
const ticket = computed(() => (revenue.value?.payingClinics ? revenue.value.mrr / revenue.value.payingClinics : null))
// Mini barras das novas clínicas no período (até 12 pontos).
const spark = computed(() => {
  const list = (funnel.value?.newClinics || []).slice(-12)
  const max = Math.max(...list.map((r) => r.count), 1)
  return list.map((r) => ({ h: Math.max((r.count / max) * 100, 6), title: `${r.dateLabel}: ${r.count}` }))
})
const maxConversion = computed(() => Math.max(...campaignRows.value.map((r) => r.conversionRate || 0), 1))
const planChart = computed(() => ({
  labels: (data.value?.base.byPlan || []).map((item) => item.label),
  series: (data.value?.base.byPlan || []).map((item) => item.count),
}))

const dayMonth = (value) => (value ? new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' }).format(new Date(value)) : '—')
const daysAgo = (value) => {
  if (!value) return 'nenhum atendimento registrado'
  const days = Math.max(Math.floor((Date.now() - new Date(value).getTime()) / 86400000), 0)
  return `último atendimento há ${plural(days, 'dia', 'dias')}`
}
const gib = (bytes) => `${(bytes / 1024 ** 3).toFixed(1).replace('.', ',')} GB`
const reasonLabel = (reason) => (reason ? reason.replaceAll('_', ' ') : 'motivo não informado')
const initial = (name) => (name || '?').trim().charAt(0).toUpperCase()
const daysFrom = (value) => Math.floor((new Date(value).getTime() - Date.now()) / 86400000)
// Vencimento do teste: hoje, amanhã ou em N dias; urgente quando falta até 2 dias.
const trialChip = (row) => {
  const left = Math.max(daysFrom(row.trialEndsAt), 0)
  return { text: left === 0 ? 'Vence hoje' : left === 1 ? 'Vence amanhã' : `Vence em ${left} dias`, tone: left <= 2 ? 'danger' : 'warning' }
}
const idleChip = (row) => {
  if (!row.lastAppointmentAt) return { text: 'Sem atendimentos', tone: 'muted' }
  const days = Math.max(-daysFrom(row.lastAppointmentAt), 0)
  return { text: `${days} dias parada`, tone: days >= 30 ? 'danger' : 'warning' }
}

const attentionPanels = computed(() => {
  const lists = data.value?.attention || {}
  return [
    { key: 'pastDue', tone: 'err', title: 'Pagamentos atrasados', icon: CreditCard, rows: lists.pastDue || [], total: revenue.value?.pastDue || 0, summary: (n) => `${plural(n, 'clínica atrasada ou não paga', 'clínicas atrasadas ou não pagas')}`, empty: 'Nenhum pagamento atrasado.', link: { to: '/subscriptions', label: 'Ver assinaturas' } },
    { key: 'trials', tone: 'warn', title: 'Testes vencendo', icon: Timer, rows: lists.trialsEnding || [], total: funnel.value?.trialsEnding || 0, summary: (n) => `${plural(n, 'clínica termina', 'clínicas terminam')} o teste nos próximos 7 dias`, empty: 'Nenhum teste vence nos próximos 7 dias.', link: { to: '/clinics', label: 'Ver clínicas' } },
    { key: 'storage', tone: 'warn', title: 'Armazenamento no limite', icon: HardDrive, rows: lists.storage || [], total: data.value?.base.storageNearLimitCount || 0, summary: (n) => `${plural(n, 'clínica perto', 'clínicas perto')} do limite do plano`, empty: 'Nenhuma clínica perto do limite do plano.', link: { to: '/storage', label: 'Ver uso' } },
    { key: 'inactive', tone: 'info', title: 'Sem movimento na agenda', icon: MoonStar, rows: lists.inactive || [], total: data.value?.base.inactiveCount || 0, summary: (n) => `${plural(n, 'clínica', 'clínicas')} sem atendimentos há 14 dias`, empty: 'Todas as clínicas têm atendimentos nos últimos 14 dias.', link: { to: '/clinics', label: 'Ver clínicas' } },
  ]
})
const alertCount = computed(() => attentionPanels.value.filter((p) => p.total > 0).length)
const openPanel = ref(null)

const campaignColumns = [
  { key: 'label', label: 'Campanha' },
  { key: 'clinics', label: 'Clínicas', width: '100px', align: 'right' },
  { key: 'trialing', label: 'Em teste', width: '100px', align: 'right' },
  { key: 'paying', label: 'Assinantes', width: '110px', align: 'right' },
  { key: 'conversionRate', label: 'Conversão', width: '200px' },
]
const campaignRows = computed(() => (funnel.value?.campaigns || []).map((row) => ({ ...row, id: row.campaign })))

const changePeriod = (period) => store.fetchSummary(period)
const reload = () => store.fetchSummary(store.currentPeriod)
onMounted(() => store.fetchSummary(store.currentPeriod))
</script>

<template>
  <div class="ad-page dashboard-view">
    <AppPageHeader title="Resumo geral" subtitle="Receita, entrada de clínicas e saúde da plataforma.">
      <template #actions>
        <AppSegmented :model-value="store.currentPeriod" :options="periods" label="Período" :disabled="store.loading" @update:model-value="changePeriod" />
      </template>
    </AppPageHeader>

    <AppAlert v-if="store.error" tone="error" title="Não foi possível carregar o resumo.">
      Verifique sua conexão e tente de novo. O período escolhido foi mantido.
      <template #actions><AppButton size="sm" @click="reload"><RefreshCw :size="14" />Tentar de novo</AppButton></template>
    </AppAlert>
    <AppAlert v-else-if="data?.permissions?.lia && data?.lia?.unavailable" tone="warning" title="Parte dos dados não carregou.">
      O painel da Lia está indisponível agora; os demais números estão corretos.
      <template #actions><AppButton size="sm" @click="reload">Recarregar</AppButton></template>
    </AppAlert>

    <section class="ad-grid ad-grid-4" aria-label="Indicadores principais">
      <KPICard v-if="money || store.loading" title="Receita mensal recorrente" :value="formatBrl(revenue?.mrr)" :icon="Coins" :loading="store.loading" :hint="revenue?.unpricedActive ? plural(revenue.unpricedActive, 'clínica sem preço de tabela', 'clínicas sem preço de tabela') : 'Assinaturas ativas no preço de tabela'" :tone="revenue?.unpricedActive ? 'warning' : 'neutral'" />
      <KPICard title="Clínicas pagantes" :value="formatInt(revenue?.payingClinics)" :icon="Building2" tone="success" :loading="store.loading" :hint="revenue?.lifetimeClinics ? `+ ${plural(revenue.lifetimeClinics, 'vitalícia', 'vitalícias')}` : 'Assinaturas ativas'" />
      <KPICard title="Em teste" :value="formatInt(funnel?.trialing)" :icon="Timer" tone="violet" :loading="store.loading">
        <span class="ad-delta flat">{{ formatInt(funnel?.trialsEnding) }} vencem em 7 dias</span>
      </KPICard>
      <KPICard title="Inadimplentes" :value="formatInt(revenue?.pastDue)" :icon="CircleAlert" tone="danger" :loading="store.loading" hint="Atrasadas ou não pagas" />
    </section>

    <section class="ad-grid ad-grid-4" aria-label="Indicadores de crescimento">
      <article class="ad-card mini">
        <span class="mini-l">Novas clínicas</span>
        <SkeletonLoader v-if="store.loading" width="50%" height="22px" />
        <div v-else class="ad-between"><span class="mini-v ad-num">{{ formatInt(funnel?.createdInPeriod) }}</span><div class="ad-spark" aria-hidden="true"><i v-for="(b, i) in spark" :key="i" :style="{ height: b.h + '%' }" :title="b.title"></i></div></div>
      </article>
      <article class="ad-card mini">
        <span class="mini-l">Conversão teste → pago</span>
        <SkeletonLoader v-if="store.loading" width="50%" height="22px" />
        <div v-else class="ad-between"><span class="mini-v ad-num">{{ formatPercent(funnel?.conversionRate) }}</span><span class="ad-delta flat">no período</span></div>
      </article>
      <article class="ad-card mini">
        <span class="mini-l">Cancelamentos</span>
        <SkeletonLoader v-if="store.loading" width="50%" height="22px" />
        <div v-else class="ad-between"><span class="mini-v ad-num">{{ formatInt(revenue?.canceledInPeriod) }}</span><span class="ad-delta flat">no período</span></div>
      </article>
      <article v-if="money || store.loading" class="ad-card mini">
        <span class="mini-l">Ticket médio</span>
        <SkeletonLoader v-if="store.loading" width="50%" height="22px" />
        <div v-else class="ad-between"><span class="mini-v ad-num">{{ ticket == null ? '—' : formatBrl(ticket) }}</span><span class="ad-delta flat">por clínica</span></div>
      </article>
      <article v-else class="ad-card mini">
        <span class="mini-l">Clínicas / usuários</span>
        <div class="ad-between"><span class="mini-v ad-num">{{ formatInt(data?.base?.totalClinics) }} / {{ formatInt(data?.base?.totalUsers) }}</span></div>
      </article>
    </section>

    <section class="ad-grid ad-grid-2-1">
      <article class="ad-card">
        <div class="ad-card-head"><div><h3>Novas clínicas</h3><p>Cadastros no período · {{ formatInt(data?.base?.totalClinics) }} clínicas e {{ formatInt(data?.base?.totalUsers) }} usuários no total</p></div></div>
        <div class="ad-card-body">
          <SkeletonLoader v-if="store.loading" height="240px" radius="12px" />
          <AreaChart v-else bare height="240px" :categories="clinicsChart.categories" :series="clinicsChart.series" />
        </div>
      </article>
      <DoughnutChart title="Clínicas por plano" :subtitle="`${formatInt(planChart.series.reduce((a, b) => a + b, 0))} clínicas com plano`" :labels="planChart.labels" :series="planChart.series" center-label="clínicas" />
    </section>

    <section class="ad-grid ad-grid-1-2">
      <article class="ad-card">
        <div class="ad-card-head"><div><h3>Status das assinaturas</h3><p>Todas as {{ formatInt(data?.base?.totalClinics) }} clínicas cadastradas</p></div></div>
        <div class="ad-card-body status-body">
          <div class="ad-stack big" role="img" :aria-label="statusRows.map((r) => `${r.label} ${r.count}`).join(', ')">
            <i v-for="r in statusRows" :key="r.key" :style="{ width: r.pct + '%', background: r.color }"></i>
          </div>
          <ul class="ad-list flush">
            <li v-for="r in statusRows" :key="r.key"><StatusBadge :variant="r.variant" :label="r.label" /><span class="grow"></span><b class="ad-num">{{ formatInt(r.count) }}</b></li>
            <li v-if="!statusRows.length && !store.loading" class="ad-muted">Sem clínicas cadastradas.</li>
          </ul>
        </div>
      </article>

      <article class="ad-card">
        <div class="ad-card-head">
          <div><h3>Precisa de atenção</h3><p>Itens que pedem uma ação da equipe</p></div>
          <StatusBadge v-if="!store.loading" :variant="alertCount ? 'danger' : 'success'" :label="alertCount ? plural(alertCount, 'alerta', 'alertas') : 'Tudo em dia'" />
        </div>
        <ul class="ad-list">
          <li v-for="panel in attentionPanels" :key="panel.key" class="att">
            <div class="att-row">
              <span class="ad-ico" :class="panel.tone"><component :is="panel.icon" :size="16" /></span>
              <div class="grow">
                <span class="t">{{ panel.title }}</span>
                <span class="s">{{ store.loading ? 'Carregando…' : panel.total ? panel.summary(panel.total) : panel.empty }}</span>
              </div>
              <button v-if="panel.rows.length" type="button" class="ad-btn sm" :aria-expanded="openPanel === panel.key" @click="openPanel = openPanel === panel.key ? null : panel.key">
                {{ openPanel === panel.key ? 'Ocultar' : 'Ver clínicas' }}<ChevronDown :size="14" :class="{ flip: openPanel === panel.key }" />
              </button>
              <RouterLink v-else-if="panel.total" :to="panel.link.to" class="ad-btn sm">{{ panel.link.label }}</RouterLink>
            </div>
            <ul v-if="openPanel === panel.key" class="clinic-rows">
              <li v-for="row in panel.rows" :key="row.clinicId">
                <RouterLink class="clinic-row" :to="{ name: 'clinic-detail', params: { id: row.clinicId } }">
                  <span class="info">
                    <strong :title="row.name">{{ row.name }}</strong>
                    <small v-if="panel.key === 'trials'">{{ row.plan }} · até {{ dayMonth(row.trialEndsAt) }}</small>
                    <small v-else-if="panel.key === 'pastDue'" :title="reasonLabel(row.reason)">{{ row.plan }} · {{ reasonLabel(row.reason) }}</small>
                    <small v-else-if="panel.key === 'storage'">{{ gib(row.usedBytes) }} de {{ gib(row.limitBytes) }}</small>
                    <small v-else>{{ daysAgo(row.lastAppointmentAt) }}</small>
                    <span v-if="panel.key === 'storage'" class="ad-meter" :class="row.percent >= 95 ? 'err' : 'warn'"><span :style="{ width: Math.min(row.percent, 100) + '%' }"></span></span>
                  </span>
                  <StatusBadge v-if="panel.key === 'trials'" :variant="trialChip(row).tone" :label="trialChip(row).text" />
                  <StatusBadge v-else-if="panel.key === 'pastDue'" variant="danger" :label="(row.status === 'unpaid' ? 'Não paga' : 'Atrasada') + (row.overdueDays != null ? ' ' + overdueShort(row.overdueDays) : '')" />
                  <StatusBadge v-else-if="panel.key === 'storage'" :variant="row.percent >= 95 ? 'danger' : 'warning'" :label="`${row.percent}% usado`" />
                  <StatusBadge v-else :variant="idleChip(row).tone === 'muted' ? 'neutral' : idleChip(row).tone" :label="idleChip(row).text" />
                  <ArrowRight :size="16" class="go" aria-hidden="true" />
                </RouterLink>
              </li>
              <li class="more"><RouterLink :to="panel.link.to">{{ panel.link.label }}<ChevronRight :size="14" /></RouterLink></li>
            </ul>
          </li>
        </ul>
      </article>
    </section>

    <section class="ad-grid" :class="data?.permissions?.lia ? 'ad-grid-2-1' : ''">
      <article class="ad-card flush">
        <div class="ad-card-head"><div><h3>Cadastros por campanha</h3><p>Do link de campanha até a assinatura</p></div><RouterLink to="/campaigns" class="ad-btn sm ghost">Ver campanhas<ChevronRight :size="14" /></RouterLink></div>
        <AppDataTable :columns="campaignColumns" :rows="campaignRows" row-key="id" :loading="store.loading" :skeleton-rows="3" height="20rem" :empty-icon="Building2" empty-title="Sem campanhas" empty-text="Cadastros vindos de links de campanha aparecem aqui.">
          <template #cell-label="{ row }"><span class="cell-t">{{ row.label }}</span><span class="ad-mono ad-muted">{{ row.campaign }}</span></template>
          <template #cell-clinics="{ row }"><span class="ad-num">{{ formatInt(row.clinics) }}</span></template>
          <template #cell-trialing="{ row }"><span class="ad-num">{{ formatInt(row.trialing) }}</span></template>
          <template #cell-paying="{ row }"><span class="ad-num">{{ formatInt(row.paying) }}</span></template>
          <template #cell-conversionRate="{ row }"><div class="conv"><div class="ad-meter"><span :style="{ width: ((row.conversionRate || 0) / maxConversion) * 100 + '%' }"></span></div><span class="ad-num">{{ formatPercent(row.conversionRate) }}</span></div></template>
        </AppDataTable>
      </article>

      <article v-if="data?.permissions?.lia" class="ad-card">
        <div class="ad-card-head"><div><h3>Lia no período</h3><p>{{ lia ? `Últimos ${lia.days} dias` : 'Assistente de IA das clínicas' }}</p></div><RouterLink to="/lia" class="ad-btn sm ghost">Detalhes<ChevronRight :size="14" /></RouterLink></div>
        <div class="ad-card-body">
          <p v-if="data.lia?.unavailable" class="ad-muted">Não foi possível carregar os dados da Lia agora.</p>
          <div v-else-if="lia" class="ad-grid ad-grid-2 lia-grid">
            <div><span class="mini-l">Tokens</span><div class="lia-v ad-num">{{ formatTokens(lia.tokens) }}</div></div>
            <div v-if="lia.cost"><span class="mini-l">Custo estimado</span><div class="lia-v ad-num">{{ formatBrl(lia.cost.brl) }}</div><span class="ad-hint">{{ formatUsd(lia.cost.usd) }}</span></div>
            <div><span class="mini-l">Taxa de erro</span><div class="lia-v ad-num" :class="{ bad: lia.errorRate >= 2 }">{{ formatPercent(lia.errorRate) }}</div></div>
            <div><span class="mini-l">Feedbacks novos</span><div class="lia-v ad-num" :class="{ bad: lia.newFeedback > 0 }">{{ formatInt(lia.newFeedback) }}</div></div>
          </div>
          <SkeletonLoader v-else height="120px" />
        </div>
      </article>
    </section>
  </div>
</template>

<style scoped>
.mini { padding: 1.125rem 1.25rem; display: flex; flex-direction: column; gap: 0.625rem; }
.mini-l { font-size: 0.8125rem; font-weight: 500; color: var(--slate-500); }
.mini-v { font-size: 1.375rem; font-weight: 600; color: var(--gray-900); letter-spacing: -0.02em; line-height: 1.1; }
.mini .ad-spark { width: 96px; }
.status-body { display: flex; flex-direction: column; gap: 1.125rem; }
.ad-stack.big { height: 14px; }
.ad-stack > i { display: block; height: 100%; }
.ad-list.flush { margin: 0 -1.25rem; }
.ad-list.flush > li { padding: 0.625rem 1.25rem; }
.ad-list .grow { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.ad-list b { font-weight: 600; color: var(--slate-900); }
.t { font-weight: 500; color: var(--slate-700); }
.s { font-size: 0.78rem; color: var(--slate-500); }
.att { flex-direction: column; align-items: stretch !important; }
.att-row { display: flex; align-items: center; gap: 0.75rem; }
.flip { transform: rotate(180deg); }
.clinic-rows { list-style: none; margin: 0.25rem 0 0 3rem; padding: 0; display: flex; flex-direction: column; gap: 0.375rem; }
.clinic-row { display: flex; align-items: center; gap: 0.625rem; padding: 0.5rem 0.625rem; border: 1px solid var(--borda-separacao); border-radius: var(--radius-md); text-decoration: none; }
.clinic-row:hover { background: var(--slate-50); border-color: var(--borda-superficie); }
.clinic-row .info { display: flex; flex-direction: column; gap: 0.2rem; min-width: 0; flex: 1; }
.clinic-row strong { color: var(--slate-700); font-size: 0.875rem; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.clinic-row small { color: var(--slate-500); font-size: 0.78rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.clinic-row .go { flex: none; color: var(--slate-300); }
.clinic-row:hover .go { color: var(--azul-principal); }
.more a { display: inline-flex; align-items: center; gap: 0.25rem; font-size: 0.8125rem; font-weight: 600; padding: 0.25rem 0.625rem; }
.flush { overflow: hidden; }
.flush :deep(.app-data-table) { border: 0; border-radius: 0; }
.cell-t { display: block; font-weight: 500; color: var(--slate-700); }
.conv { display: flex; align-items: center; gap: 0.625rem; }
.conv .ad-meter { flex: 1; min-width: 60px; }
.conv span.ad-num { font-size: 0.8125rem; min-width: 3.5rem; text-align: right; }
.lia-grid { gap: 0.875rem 1rem; }
.lia-v { font-size: 1.25rem; font-weight: 600; color: var(--gray-900); letter-spacing: -0.02em; }
.lia-v.bad { color: var(--erro-texto); }
@media (max-width: 720px) {
  .mini { padding: 0.875rem; }
  .mini .ad-spark, .mini .ad-delta { display: none; }
  .clinic-rows { margin-left: 0; }
  .ad-list.flush { margin: 0 -1rem; }
}
</style>
