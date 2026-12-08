<template>
  <div class="ad-page bd-page">
    <RouterLink class="bd-back" :to="{ name: 'broadcasts' }"><ArrowLeft :size="16" aria-hidden="true" /> Disparos</RouterLink>

    <AppPageHeader title="Acompanhar disparo" :subtitle="headerSubtitle">
      <template v-if="canWrite && isActive" #actions>
        <button v-if="broadcast.status === 'running'" type="button" class="ad-btn" :disabled="acting" @click="act('pause')">
          <Pause :size="16" aria-hidden="true" /> Pausar
        </button>
        <button v-else type="button" class="ad-btn pri" :disabled="acting" @click="act('resume')">
          <Play :size="16" aria-hidden="true" /> Retomar
        </button>
        <button type="button" class="ad-btn danger-outline" :disabled="acting" @click="cancelOpen = true">
          <Ban :size="16" aria-hidden="true" /> Cancelar disparo
        </button>
      </template>
    </AppPageHeader>

    <!-- Celular: contagem regressiva sempre visível no topo -->
    <div v-if="broadcast && isActive" class="bd-sticky" aria-hidden="true">
      <BroadcastWaitRing :progress="ring" :paused="broadcast.status !== 'running'" />
      <div class="bd-sticky-text">
        <span>{{ broadcast.status === 'running' ? 'Próximo envio em' : 'Disparo' }}</span>
        <strong class="ad-num">{{ broadcast.status === 'running' ? remainingShort : 'pausado' }}</strong>
      </div>
      <span class="bd-sticky-count ad-num">{{ processed }}/{{ broadcast.counts.total }}</span>
    </div>

    <!-- Carregando -->
    <template v-if="loading && !broadcast">
      <SkeletonLoader width="100%" height="200px" radius="14px" />
      <div class="ad-grid ad-grid-2">
        <SkeletonLoader width="100%" height="260px" radius="14px" />
        <SkeletonLoader width="100%" height="260px" radius="14px" />
      </div>
    </template>

    <!-- Erro ao carregar -->
    <AppEmptyState v-else-if="loadError && !broadcast" tone="error" title="Não foi possível abrir este disparo" :text="`${loadError} O envio não é afetado: ele continua no servidor.`" :icon="CircleAlert">
      <template #actions>
        <RouterLink class="ad-btn" :to="{ name: 'broadcasts' }">Voltar para Disparos</RouterLink>
        <button type="button" class="ad-btn pri" @click="load()">Tentar de novo</button>
      </template>
    </AppEmptyState>

    <template v-else-if="broadcast">
      <AppAlert v-if="actionError" tone="error" title="A ação não foi feita.">{{ actionError }}</AppAlert>

      <!-- Aviso de situação no topo -->
      <AppAlert v-if="broadcast.pauseReason === 'whatsapp_disconnected'" tone="warning" :title="`Pausado sozinho ${broadcast.pausedAt ? `às ${formatTime(broadcast.pausedAt)} ` : ''}porque o WhatsApp do admin desconectou.`">
        Nenhuma mensagem foi perdida. Reconecte o número e retome daqui.
        <template #actions><RouterLink class="ad-btn pri sm" :to="{ name: 'whatsapp-connection' }">Abrir WhatsApp</RouterLink></template>
      </AppAlert>
      <AppAlert v-else-if="broadcast.status === 'paused'" tone="warning" :title="`Pausado por ${broadcast.pausedBy?.name || 'um administrador'}${broadcast.pausedAt ? ` às ${formatTime(broadcast.pausedAt)}` : ''}.`">
        {{ broadcast.counts.pending.toLocaleString('pt-BR') }} pessoas esperam na fila, na mesma ordem. Nada sai até alguém retomar.
        <template v-if="canWrite" #actions>
          <button type="button" class="ad-btn pri sm" :disabled="acting" @click="act('resume')">Retomar disparo</button>
        </template>
      </AppAlert>
      <AppAlert v-else-if="broadcast.status === 'completed' && broadcast.counts.failed" tone="error" :title="`Concluído ${formatDateTime(broadcast.finishedAt)}, mas ${plural(broadcast.counts.failed, 'pessoa não recebeu', 'pessoas não receberam')}.`">
        Confira os telefones dessas clínicas antes de tentar de novo.
        <template #actions><button type="button" class="ad-btn sm" @click="showOnly('failed')">Ver {{ broadcast.counts.failed === 1 ? 'a falha' : `as ${broadcast.counts.failed} falhas` }}</button></template>
      </AppAlert>
      <AppAlert v-else-if="broadcast.status === 'completed'" tone="success" :title="`Concluído ${formatDateTime(broadcast.finishedAt)}, em ${elapsed}.`">
        Todas as {{ broadcast.counts.total.toLocaleString('pt-BR') }} pessoas receberam a mensagem.
      </AppAlert>
      <AppAlert v-else-if="broadcast.status === 'canceled'" tone="neutral" :title="`Cancelado por ${broadcast.canceledBy?.name || 'um administrador'} ${formatDateTime(broadcast.finishedAt)}.`">
        {{ plural(processed, 'pessoa recebeu', 'pessoas receberam') }} e {{ plural(broadcast.counts.canceled, 'ficou', 'ficaram') }} sem a mensagem. Elas aparecem como “Não enviada” na tabela.
        <template v-if="broadcast.counts.canceled" #actions><button type="button" class="ad-btn sm" @click="showOnly('canceled')">Ver não enviadas</button></template>
      </AppAlert>
      <AppAlert v-if="refreshError" tone="warning" title="Os números podem estar atrasados.">
        {{ refreshError }}
        <template #actions><button type="button" class="ad-btn ghost sm" @click="refresh(true)">Atualizar agora</button></template>
      </AppAlert>

      <!-- Progresso -->
      <article class="ad-card" aria-labelledby="bd-progress-title">
        <div class="ad-card-body bd-progress">
          <div class="ad-between">
            <div class="bd-progress-title">
              <StatusBadge :variant="status.variant" :label="status.label" :live="broadcast.status === 'running'" />
              <h2 id="bd-progress-title" class="bd-big ad-num">{{ processed.toLocaleString('pt-BR') }} <small>de {{ broadcast.counts.total.toLocaleString('pt-BR') }} pessoas</small></h2>
            </div>
            <span class="bd-pct ad-num">{{ broadcast.progressPercent }}%</span>
          </div>
          <div
            class="ad-meter seg"
            role="progressbar"
            aria-label="Progresso do disparo"
            aria-valuemin="0"
            :aria-valuemax="broadcast.counts.total"
            :aria-valuenow="processed"
            :aria-valuetext="`${processed} de ${broadcast.counts.total} pessoas`"
          >
            <span class="ok" :style="{ width: pctOf(broadcast.counts.sent) }" />
            <span class="err" :style="{ width: pctOf(broadcast.counts.failed) }" />
          </div>
          <div class="bd-counts">
            <div class="bd-count"><span>Enviadas</span><strong class="ad-num ok">{{ broadcast.counts.sent.toLocaleString('pt-BR') }}</strong></div>
            <div class="bd-count">
              <span>Com falha</span><strong class="ad-num" :class="{ err: broadcast.counts.failed }">{{ broadcast.counts.failed.toLocaleString('pt-BR') }}</strong>
              <button v-if="broadcast.counts.failed" type="button" class="bd-link" @click="showOnly('failed')">Ver falhas</button>
            </div>
            <div class="bd-count"><span>Na fila</span><strong class="ad-num">{{ broadcast.counts.pending.toLocaleString('pt-BR') }}</strong></div>
            <div class="bd-count"><span>Não enviadas</span><strong class="ad-num muted">{{ broadcast.counts.canceled.toLocaleString('pt-BR') }}</strong></div>
          </div>
        </div>
      </article>

      <section class="ad-grid ad-grid-2 bd-top">
        <!-- Agora -->
        <article class="ad-card" :class="{ 'is-live': isActive }" aria-labelledby="bd-now-title">
          <div class="ad-card-head"><div><h3 id="bd-now-title">Agora</h3><p>Quem está recebendo e quem vem a seguir</p></div></div>
          <div class="ad-card-body bd-now">
            <div v-if="isActive && broadcast.next" class="bd-next">
              <BroadcastWaitRing size="lg" :progress="ring" :paused="broadcast.status !== 'running'">
                <span class="bd-ring-label">{{ ringLabel }}</span>
                <strong class="bd-ring-value ad-num" aria-hidden="true">{{ ringValue }}</strong>
              </BroadcastWaitRing>
              <div class="bd-next-text">
                <span class="bd-eyebrow">Próxima pessoa</span>
                <strong class="bd-next-name">{{ broadcast.next.clinicName }}</strong>
                <span class="ad-hint">{{ broadcast.next.ownerName }} · {{ broadcast.next.phone }} · pessoa {{ broadcast.next.order }} de {{ broadcast.counts.total }}</span>
                <span v-if="broadcast.next.gapSeconds" class="bd-gap">Espera sorteada desta vez: {{ formatDuration(broadcast.next.gapSeconds * 1000) }}</span>
              </div>
            </div>
            <p v-else-if="!isActive" class="ad-hint bd-now-empty">{{ broadcast.status === 'completed' ? 'O disparo terminou. Ninguém mais está na fila.' : 'O disparo foi encerrado antes do fim.' }}</p>

            <ul class="bd-recent">
              <li v-if="broadcast.current">
                <Loader2 :size="16" class="icon-spin bd-ic info" aria-hidden="true" />
                <span class="bd-recent-lbl">Enviando agora</span>
                <b>{{ broadcast.current.clinicName }}</b>
                <span class="bd-recent-at">{{ broadcast.current.ownerName }}</span>
              </li>
              <li v-if="broadcast.lastSent">
                <CircleX v-if="broadcast.lastSent.status === 'failed'" :size="16" class="bd-ic err" aria-hidden="true" />
                <Check v-else :size="16" class="bd-ic ok" aria-hidden="true" />
                <span class="bd-recent-lbl">{{ broadcast.lastSent.status === 'failed' ? 'Última falha' : 'Última enviada' }}</span>
                <b>{{ broadcast.lastSent.clinicName }}</b>
                <span class="bd-recent-at ad-num">{{ formatTime(broadcast.lastSent.sentAt) }}</span>
              </li>
              <li v-if="!broadcast.current && !broadcast.lastSent" class="ad-hint">Nenhum envio ainda. A primeira pessoa recebe na hora.</li>
            </ul>
          </div>
          <p class="ad-sr-only" aria-live="polite">{{ srText }}</p>
        </article>

        <!-- Tempo -->
        <article class="ad-card" aria-labelledby="bd-time-title">
          <div class="ad-card-head"><div><h3 id="bd-time-title">Tempo</h3><p>Estimativa atualizada a cada envio</p></div></div>
          <div class="ad-card-body bd-time">
            <dl class="bd-kv">
              <dt>Início</dt><dd>{{ formatDateTime(broadcast.startedAt) }}</dd>
              <dt>{{ broadcast.finishedAt ? 'Duração' : 'Tempo decorrido' }}</dt><dd class="ad-num">{{ elapsed }}</dd>
              <template v-if="isActive">
                <dt>Próximo envio</dt><dd class="ad-num">{{ broadcast.status === 'running' ? nextClock : 'pausado' }}</dd>
                <dt>Término previsto</dt>
                <dd>
                  <template v-if="broadcast.status === 'running'">{{ formatDateTime(broadcast.estimatedEndAt) }} <span class="ad-muted">· {{ remaining }}</span></template>
                  <template v-else>Recalculado ao retomar</template>
                </dd>
              </template>
              <template v-else>
                <dt>{{ broadcast.status === 'canceled' ? 'Cancelado em' : 'Concluído em' }}</dt><dd>{{ formatDateTime(broadcast.finishedAt) }}</dd>
              </template>
              <dt>Janela de tempo</dt><dd>{{ broadcast.interval.minSeconds }} a {{ broadcast.interval.maxSeconds }} s entre cada pessoa</dd>
              <dt>Público</dt><dd>{{ audienceLabel(broadcast.audience.subscriptionStatuses) }}</dd>
              <dt>Criado por</dt><dd>{{ broadcast.createdBy?.name || 'Administrador' }}</dd>
              <dt>Cancelado por</dt><dd :class="{ 'ad-muted': !broadcast.canceledBy }">{{ broadcast.canceledBy?.name || '—' }}</dd>
            </dl>
            <details class="bd-message" open>
              <summary>Mensagem enviada</summary>
              <!-- eslint-disable-next-line vue/no-v-html -- texto escapado antes de aplicar *negrito* e _itálico_ -->
              <p v-html="whatsappHtml(broadcast.message)" />
            </details>
          </div>
        </article>
      </section>

      <!-- Pessoas -->
      <div ref="peopleRef">
        <AppDataTable
          :columns="columns"
          :rows="recipients"
          row-key="id"
          :loading="recipientsLoading"
          :skeleton-rows="6"
          height="auto"
          :pagination="recipientsPage"
          :error="recipientsError"
          error-title="Não foi possível carregar as pessoas do disparo."
          :empty-icon="Users"
          :empty-title="statusFilter ? 'Ninguém nesta situação' : 'Nenhuma pessoa neste disparo'"
          :empty-text="statusFilter ? 'Escolha outra situação para ver as demais pessoas.' : 'As pessoas do público aparecem aqui assim que o disparo é criado.'"
          @page-change="loadRecipients"
          @retry="loadRecipients(recipientsPage.page)"
        >
          <template #filters>
            <div class="ad-between bd-filters">
              <h3 class="bd-table-title">Pessoas</h3>
              <AppSegmented v-model="statusFilter" :options="filterOptions" label="Filtrar pessoas por situação" />
            </div>
          </template>
          <template #cell-order="{ row }"><span class="ad-num ad-muted">{{ row.order }}</span></template>
          <template #cell-clinic="{ row }">
            <div class="bd-cell"><strong>{{ row.clinicName }}</strong><small>{{ row.ownerName }} · {{ row.phone }}</small></div>
          </template>
          <template #cell-status="{ row }">
            <div class="bd-cell">
              <StatusBadge :variant="recipientStatus(row).variant" :label="recipientStatus(row).label" :live="row.status === 'sending'" />
              <small v-if="row.errorMessage" class="bd-error">{{ row.errorMessage }}</small>
            </div>
          </template>
          <template #cell-when="{ row }">
            <span v-if="row.sentAt" class="ad-num">{{ formatDateTime(row.sentAt) }}</span>
            <span v-else-if="row.status === 'sending'">agora</span>
            <span v-else-if="row.plannedAt" class="ad-muted ad-num">previsto {{ formatTime(row.plannedAt) }}</span>
            <span v-else class="ad-muted">—</span>
          </template>
          <template #cell-gap="{ row }"><span class="ad-muted ad-num">{{ row.gapSeconds ? formatDuration(row.gapSeconds * 1000) : 'na hora' }}</span></template>
        </AppDataTable>
      </div>
    </template>

    <AppModal :show="cancelOpen" width="520px" title="Cancelar este disparo?" :icon="Ban" tone="danger" @close="cancelOpen = false">
      <div v-if="broadcast" class="bd-cancel">
        <p class="bd-cancel-big ad-num">{{ broadcast.counts.pending.toLocaleString('pt-BR') }} pessoas <small>ainda não receberam</small></p>
        <p>Elas não vão receber esta mensagem. Quem já recebeu ({{ processed.toLocaleString('pt-BR') }}) não é afetado. Não dá para desfazer: para avisar quem ficou de fora, crie um novo disparo.</p>
        <p v-if="broadcast.status === 'running'" class="ad-hint">Se quer só dar um tempo, use <b>Pausar</b>: a fila fica guardada.</p>
      </div>
      <template #footer>
        <button ref="keepRef" type="button" class="ad-btn" :disabled="acting" @click="cancelOpen = false">Manter disparo</button>
        <button type="button" class="ad-btn danger" :disabled="acting" :aria-busy="acting" @click="act('cancel')">
          <Loader2 v-if="acting" :size="16" class="icon-spin" aria-hidden="true" />
          {{ acting ? 'Cancelando…' : 'Cancelar disparo' }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import {
  ArrowLeft, Ban, Check, CircleAlert, CircleX, Loader2, Pause, Play, Users,
} from 'lucide-vue-next'
import AppPageHeader from '@/components/global/AppPageHeader.vue'
import AppAlert from '@/components/global/AppAlert.vue'
import AppDataTable from '@/components/global/AppDataTable.vue'
import AppEmptyState from '@/components/global/AppEmptyState.vue'
import AppModal from '@/components/global/AppModal.vue'
import AppSegmented from '@/components/global/AppSegmented.vue'
import SkeletonLoader from '@/components/global/SkeletonLoader.vue'
import StatusBadge from '@/components/global/StatusBadge.vue'
import BroadcastWaitRing from '@/components/pages/broadcasts/BroadcastWaitRing.vue'
import { useAuthStore } from '@/stores/auth'
import {
  BROADCAST_STATUS, RECIPIENT_STATUS, audienceLabel, cancelBroadcast, errorMessage, formatDateTime, formatDuration,
  formatRemaining, formatTime, getBroadcast, listBroadcastRecipients, pauseBroadcast, resumeBroadcast, waitProgress,
  whatsappHtml,
} from '@/utils/broadcasts'

const POLL_MS = 5_000
const route = useRoute()
const toast = useToast()
const authStore = useAuthStore()
const canWrite = computed(() => ['super admin', 'admin'].includes(authStore.user?.role))

const broadcast = ref(null)
const loading = ref(true)
const loadError = ref('')
const refreshError = ref('')
const actionError = ref('')
const acting = ref(false)
const cancelOpen = ref(false)
const peopleRef = ref(null)
const keepRef = ref(null)

const recipients = ref([])
const recipientsLoading = ref(true)
const recipientsError = ref('')
const recipientsPage = ref({ page: 1, pages: 1, total: 0, limit: 20 })
const statusFilter = ref('')

// Relógio local corrigido pela hora do servidor, para a contagem regressiva não "pular".
const now = ref(Date.now())
let clockOffset = 0
let clock = null
let poll = null

const columns = [
  { key: 'order', label: '#', width: '56px' },
  { key: 'clinic', label: 'Clínica e dono' },
  { key: 'status', label: 'Situação', width: '300px' },
  { key: 'when', label: 'Horário', width: '160px' },
  { key: 'gap', label: 'Espera antes', width: '120px' },
]
const filterOptions = computed(() => {
  const c = broadcast.value?.counts
  const n = (v) => (c ? ` ${v.toLocaleString('pt-BR')}` : '')
  return [
    { label: `Todas${n(c?.total ?? 0)}`, value: '' },
    { label: `Na fila${n(c?.pending ?? 0)}`, value: 'pending' },
    { label: `Enviadas${n(c?.sent ?? 0)}`, value: 'sent' },
    { label: `Falhas${n(c?.failed ?? 0)}`, value: 'failed' },
    { label: `Não enviadas${n(c?.canceled ?? 0)}`, value: 'canceled' },
  ]
})

const plural = (n, one, many) => `${n.toLocaleString('pt-BR')} ${n === 1 ? one : many}`
const isActive = computed(() => ['running', 'paused'].includes(broadcast.value?.status))
const status = computed(() => {
  if (broadcast.value?.pauseReason === 'whatsapp_disconnected') return { variant: 'warning', label: 'Pausado: WhatsApp desconectado' }
  return BROADCAST_STATUS[broadcast.value?.status] || BROADCAST_STATUS.completed
})
const processed = computed(() => (broadcast.value ? broadcast.value.counts.sent + broadcast.value.counts.failed : 0))
const pctOf = (n) => `${broadcast.value?.counts.total ? (n / broadcast.value.counts.total) * 100 : 0}%`

const ring = computed(() => {
  const b = broadcast.value
  if (!b || b.status !== 'running') return 0
  if (b.current) return 1
  return waitProgress(b.nextSendAt, (b.next?.gapSeconds || 0) * 1000, now.value, b.interval)
})
const remainingShort = computed(() => {
  const b = broadcast.value
  if (!b) return '—'
  if (b.current) return 'enviando'
  return formatRemaining(b.nextSendAt, now.value)
})
const ringLabel = computed(() => {
  const b = broadcast.value
  if (b?.status !== 'running') return 'pausado'
  if (b.current) return 'aguardando'
  return 'próximo em'
})
const ringValue = computed(() => {
  const b = broadcast.value
  if (b?.status !== 'running') return '—'
  if (b.current) return 'envio atual'
  return remainingShort.value
})
const nextClock = computed(() => (broadcast.value?.nextSendAt ? `às ${formatTime(broadcast.value.nextSendAt)}` : '—'))
const elapsed = computed(() => {
  const b = broadcast.value
  if (!b?.startedAt) return '—'
  const end = b.finishedAt ? new Date(b.finishedAt).getTime() : now.value
  return formatDuration(end - new Date(b.startedAt).getTime())
})
const remaining = computed(() => {
  const b = broadcast.value
  if (!b?.estimatedEndAt) return '—'
  const diff = new Date(b.estimatedEndAt).getTime() - now.value
  return diff > 0 ? `faltam cerca de ${formatDuration(diff)}` : 'terminando'
})
const headerSubtitle = computed(() => {
  const b = broadcast.value
  if (!b) return 'Progresso, pessoa atual e estimativa de término.'
  return `Criado em ${formatDateTime(b.createdAt)} por ${b.createdBy?.name || 'Administrador'} · ${b.counts.total.toLocaleString('pt-BR')} pessoas`
})
// Leitor de tela: anuncia a cada envio (o número muda), nunca a cada segundo.
const srText = computed(() => {
  const b = broadcast.value
  if (!b) return ''
  if (b.status === 'paused') return 'Disparo pausado.'
  if (!isActive.value) return `Disparo ${status.value.label.toLowerCase()}.`
  return `${processed.value} de ${b.counts.total} pessoas.${b.next ? ` Próxima: ${b.next.clinicName}.` : ''}`
})

const recipientStatus = (row) => {
  if (row.status === 'sent' && row.deliveryStatus === 'read') return { variant: 'success', label: 'Lida' }
  if (row.status === 'sent' && row.deliveryStatus === 'delivered') return { variant: 'success', label: 'Entregue' }
  return RECIPIENT_STATUS[row.status] || RECIPIENT_STATUS.pending
}

async function load({ silent = false } = {}) {
  if (!silent) loading.value = true
  try {
    const { data } = await getBroadcast(route.params.id)
    broadcast.value = data
    if (data.serverTime) clockOffset = new Date(data.serverTime).getTime() - Date.now()
    now.value = Date.now() + clockOffset
    loadError.value = ''
    refreshError.value = ''
  } catch (error) {
    if (silent && broadcast.value) refreshError.value = `${errorMessage(error, 'atualizar o andamento')} O disparo segue no servidor.`
    else loadError.value = errorMessage(error, 'abrir o disparo')
  } finally {
    loading.value = false
  }
}

async function loadRecipients(page = 1, { silent = false } = {}) {
  if (!silent) recipientsLoading.value = true
  try {
    const { data } = await listBroadcastRecipients(route.params.id, {
      page, limit: recipientsPage.value.limit, ...(statusFilter.value && { status: statusFilter.value }),
    })
    recipients.value = data.data
    recipientsPage.value = { page: data.page, pages: data.pages, total: data.total, limit: data.limit }
    recipientsError.value = ''
  } catch (error) {
    if (!silent) recipientsError.value = errorMessage(error, 'carregar as pessoas do disparo')
  } finally {
    recipientsLoading.value = false
  }
}

function showOnly(filter) {
  statusFilter.value = filter
  nextTick(() => peopleRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
}

const ACTIONS = {
  pause: { call: pauseBroadcast, done: 'Disparo pausado. Nenhuma nova mensagem sai até você retomar.', verb: 'pausar o disparo' },
  resume: { call: resumeBroadcast, done: 'Disparo retomado. A próxima pessoa recebe depois da espera sorteada.', verb: 'retomar o disparo' },
  cancel: { call: cancelBroadcast, done: 'Disparo cancelado. Quem estava na fila não vai receber.', verb: 'cancelar o disparo' },
}

async function act(kind) {
  const action = ACTIONS[kind]
  acting.value = true
  actionError.value = ''
  try {
    const { data } = await action.call(route.params.id)
    broadcast.value = data
    cancelOpen.value = false
    toast.success(action.done)
    loadRecipients(recipientsPage.value.page, { silent: true })
  } catch (error) {
    cancelOpen.value = false
    actionError.value = errorMessage(error, action.verb)
    load({ silent: true })
  } finally {
    acting.value = false
  }
}

// Atualiza enquanto o disparo está ativo e a aba visível. Ao terminar, para sozinho.
function refresh(force = false) {
  if (!force && (document.visibilityState !== 'visible' || !isActive.value)) return
  load({ silent: true })
  loadRecipients(recipientsPage.value.page, { silent: true })
}
const onVisibility = () => refresh()

// O foco do modal de cancelar abre na ação segura.
watch(cancelOpen, (open) => { if (open) nextTick(() => keepRef.value?.focus()) })
watch(statusFilter, () => loadRecipients(1))
watch(() => route.params.id, () => { broadcast.value = null; load(); loadRecipients(1) })

onMounted(() => {
  load()
  loadRecipients(1)
  clock = setInterval(() => { now.value = Date.now() + clockOffset }, 1000)
  poll = setInterval(() => refresh(), POLL_MS)
  document.addEventListener('visibilitychange', onVisibility)
})
onUnmounted(() => {
  clearInterval(clock)
  clearInterval(poll)
  document.removeEventListener('visibilitychange', onVisibility)
})
</script>

<style scoped>
.bd-back { align-self: flex-start; display: inline-flex; align-items: center; gap: 0.375rem; min-height: 32px; margin-bottom: -1rem; font-size: 0.8125rem; font-weight: 600; color: var(--azul-principal); text-decoration: none; }
.bd-back:hover { color: var(--azul-hover); }
.bd-page :deep(.page-heading) { margin-bottom: 0; }

.bd-sticky { display: none; }

.bd-progress { display: flex; flex-direction: column; gap: 1rem; padding: 1.5rem; }
.bd-progress-title { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
.bd-big { margin: 0; font-size: 1.5rem; font-weight: 600; color: var(--slate-900); line-height: 1.2; }
.bd-big small { font-size: 0.9375rem; font-weight: 500; color: var(--slate-500); }
.bd-pct { font-size: 0.9375rem; font-weight: 600; color: var(--azul-principal); }
.bd-counts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.75rem; }
.bd-count { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; padding: 0.875rem 1rem; border: 1px solid var(--borda-superficie); border-radius: var(--radius-md); }
.bd-count span { font-size: 0.75rem; font-weight: 600; letter-spacing: 0.03em; text-transform: uppercase; color: var(--slate-500); }
.bd-count strong { font-size: 1.75rem; font-weight: 600; color: var(--slate-900); line-height: 1.2; }
.bd-count strong.ok { color: var(--sucesso-texto); }
.bd-count strong.err { color: var(--erro-texto); }
.bd-count strong.muted { color: var(--slate-600); }
.bd-link { padding: 0; border: 0; background: none; font: 600 0.75rem var(--fonte-principal); color: var(--azul-principal); cursor: pointer; }
.bd-link:hover { text-decoration: underline; }

.bd-top { align-items: start; }
.bd-now { display: flex; flex-direction: column; gap: 1.125rem; }
.bd-next { display: flex; flex-wrap: wrap; align-items: center; gap: 1.5rem; }
.bd-ring-label { font-size: 0.75rem; color: var(--slate-500); }
.bd-ring-value { font-size: 1.375rem; font-weight: 650; color: var(--slate-900); line-height: 1.15; padding: 0 0.75rem; }
.bd-next-text { display: flex; flex-direction: column; gap: 0.25rem; flex: 1; min-width: 200px; }
.bd-eyebrow { font-size: 0.75rem; font-weight: 600; letter-spacing: 0.03em; text-transform: uppercase; color: var(--slate-500); }
.bd-next-name { font-size: 1.125rem; font-weight: 600; color: var(--slate-900); }
.bd-gap { margin-top: 0.375rem; font-size: 0.8125rem; color: var(--slate-600); }
.bd-now-empty { margin: 0; }
.bd-recent { list-style: none; margin: 0; padding: 0.875rem 0 0; border-top: 1px solid var(--borda-separacao); display: flex; flex-direction: column; gap: 0.625rem; font-size: 0.8125rem; }
.bd-recent li { display: flex; align-items: center; gap: 0.625rem; min-width: 0; }
.bd-recent-lbl { flex: none; width: 104px; color: var(--slate-500); }
.bd-recent b { font-weight: 500; color: var(--slate-900); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bd-recent-at { margin-left: auto; color: var(--slate-500); white-space: nowrap; }
.bd-ic { flex: none; }
.bd-ic.info { color: var(--azul-principal); }
.bd-ic.ok { color: var(--sucesso-texto); }
.bd-ic.err { color: var(--erro-texto); }

.bd-time { display: flex; flex-direction: column; gap: 1rem; }
.bd-kv { display: grid; grid-template-columns: 140px minmax(0, 1fr); gap: 0.75rem 1rem; margin: 0; font-size: 0.875rem; }
.bd-kv dt { color: var(--slate-500); }
.bd-kv dd { margin: 0; color: var(--slate-900); overflow-wrap: anywhere; }
.bd-message { padding-top: 0.875rem; border-top: 1px solid var(--borda-separacao); }
.bd-message summary { min-height: 32px; display: flex; align-items: center; font-size: 0.875rem; font-weight: 600; color: var(--slate-900); cursor: pointer; }
.bd-message p { margin: 0.5rem 0 0; white-space: pre-wrap; font-size: 0.875rem; color: var(--slate-700); line-height: 1.55; }

.bd-filters { flex-wrap: wrap; width: 100%; }
.bd-table-title { margin: 0; font-size: 0.9375rem; font-weight: 600; color: var(--slate-900); }
.bd-cell { display: flex; flex-direction: column; gap: 4px; min-width: 0; align-items: flex-start; }
.bd-cell strong { font-weight: 500; color: var(--slate-900); }
.bd-cell small { font-size: 0.75rem; color: var(--slate-500); }
.bd-cell .bd-error { color: var(--erro-texto); white-space: normal; line-height: 1.45; }

.bd-cancel { display: flex; flex-direction: column; gap: 0.75rem; }
.bd-cancel p { margin: 0; font-size: 0.875rem; color: var(--slate-600); line-height: 1.5; }
.bd-cancel .bd-cancel-big { font-size: 1.75rem; font-weight: 600; color: var(--erro-texto); line-height: 1.2; }
.bd-cancel-big small { font-size: 0.9375rem; font-weight: 500; color: var(--slate-600); }

.icon-spin { animation: spin 1.2s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .icon-spin { animation: none; } }

@media (max-width: 1100px) { .bd-counts { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 720px) {
  .bd-sticky {
    position: sticky; top: calc(var(--topbar-h) + 4px); z-index: 20; display: flex; align-items: center; gap: 0.625rem;
    padding: 0.5rem 0.75rem; border: 1px solid var(--borda-superficie); border-radius: var(--radius-md); background: var(--branco); box-shadow: var(--shadow-card);
  }
  .bd-sticky-text { display: flex; flex-direction: column; flex: 1; min-width: 0; }
  .bd-sticky-text span { font-size: 0.75rem; color: var(--slate-500); }
  .bd-sticky-text strong { font-size: 1.0625rem; font-weight: 650; color: var(--slate-900); }
  .bd-sticky-count { font-size: 0.8125rem; font-weight: 600; color: var(--azul-principal); }
  .bd-back { margin-bottom: -0.5rem; }
  .bd-page :deep(.heading-actions) { display: grid; grid-template-columns: 1fr 1fr; width: 100%; }
  .bd-page :deep(.heading-actions .ad-btn) { justify-content: center; min-height: 44px; }
  .bd-progress { padding: 1rem; }
  .bd-count { padding: 0.625rem 0.75rem; }
  .bd-count strong { font-size: 1.375rem; }
  .bd-next { gap: 1rem; }
  .bd-kv { grid-template-columns: minmax(0, 1fr); gap: 0.125rem; }
  .bd-kv dd { margin-bottom: 0.5rem; }
}
</style>
