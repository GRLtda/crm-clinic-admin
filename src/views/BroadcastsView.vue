<template>
  <div class="ad-page">
    <AppPageHeader title="Disparos" subtitle="Envie um aviso pelo WhatsApp da plataforma para os donos das clínicas, uma pessoa por vez.">
      <template v-if="canWrite" #actions>
        <span class="bl-new" :class="{ locked: Boolean(active) }">
          <button
            type="button"
            class="ad-btn pri"
            :disabled="Boolean(active)"
            :aria-describedby="active ? 'bl-new-tip' : undefined"
            @click="formOpen = true"
          >
            <Plus :size="18" aria-hidden="true" /> Novo disparo
          </button>
          <span v-if="active" id="bl-new-tip" role="tooltip" class="bl-tip">
            Já existe um disparo em andamento. Para criar outro, espere ele terminar ou cancele-o.
          </span>
        </span>
      </template>
    </AppPageHeader>

    <AppAlert v-if="!canWrite" tone="info" title="Você pode acompanhar os disparos.">
      Criar, pausar e cancelar ficam com administradores. Se precisar parar um envio, chame alguém da equipe de administração.
    </AppAlert>

    <!-- Carregando: forma do cartão ativo -->
    <SkeletonLoader v-if="loading && !rows.length && !loadError" width="100%" height="168px" radius="14px" />

    <!-- Disparo em andamento -->
    <article v-else-if="active" class="ad-card is-live bl-active" aria-labelledby="bl-active-title">
      <div class="ad-card-head bl-active-head">
        <div class="bl-title">
          <StatusBadge :variant="activeStatus.variant" :label="activeStatus.label" :live="active.status === 'running'" />
          <h3 id="bl-active-title">Disparo em andamento</h3>
          <span class="ad-hint">criado {{ formatDateTime(active.createdAt) }} por {{ active.createdBy?.name || 'Administrador' }}</span>
        </div>
        <RouterLink class="ad-btn pri" :to="{ name: 'broadcast-detail', params: { id: active.id } }">
          Acompanhar disparo <ArrowRight :size="16" aria-hidden="true" />
        </RouterLink>
      </div>
      <div class="ad-card-body bl-active-body">
        <div class="bl-col">
          <span class="bl-eyebrow">Mensagem</span>
          <p class="bl-quote">“{{ active.messagePreview }}”</p>
          <span class="ad-hint">Para: {{ audienceLabel(active.audience.subscriptionStatuses) }}</span>
        </div>
        <div class="bl-col">
          <div class="ad-between">
            <span class="bl-big ad-num">{{ processed }} <small>de {{ active.counts.total }} pessoas</small></span>
            <span class="bl-pct ad-num">{{ active.progressPercent }}%</span>
          </div>
          <div
            class="ad-meter seg"
            role="progressbar"
            aria-label="Progresso do disparo"
            aria-valuemin="0"
            :aria-valuemax="active.counts.total"
            :aria-valuenow="processed"
            :aria-valuetext="`${processed} de ${active.counts.total} pessoas`"
          >
            <span class="ok" :style="{ width: pctOf(active.counts.sent) }" />
            <span class="err" :style="{ width: pctOf(active.counts.failed) }" />
          </div>
          <span class="ad-hint ad-num">
            {{ active.counts.sent }} enviadas<template v-if="active.counts.failed"> · <b class="bl-fail">{{ active.counts.failed }} com falha</b></template> · {{ active.counts.pending }} na fila
          </span>
        </div>
        <div class="bl-next">
          <BroadcastWaitRing :progress="ringProgress" :paused="active.status !== 'running'" />
          <div>
            <span class="ad-hint">Próximo envio</span>
            <strong class="bl-countdown ad-num" aria-hidden="true">{{ active.status === 'running' ? `em ${formatRemaining(active.nextSendAt, now)}` : 'Pausado' }}</strong>
            <span class="ad-hint">{{ active.status === 'running' ? `Término previsto ${formatDateTime(active.estimatedEndAt)}` : 'O término é recalculado ao retomar.' }}</span>
          </div>
        </div>
      </div>
      <p class="ad-sr-only" aria-live="polite">{{ srProgress }}</p>
    </article>

    <AppDataTable
      :columns="columns"
      :rows="rows"
      row-key="id"
      :loading="loading"
      :skeleton-rows="5"
      height="auto"
      clickable
      :pagination="pagination"
      :error="loadError"
      error-title="Não foi possível carregar os disparos."
      :empty-icon="Send"
      empty-title="Nenhum disparo ainda"
      :empty-text="canWrite
        ? 'Use um disparo para avisar os donos das clínicas sobre novidades, manutenção ou cobrança. As mensagens saem uma de cada vez, com pausas sorteadas, para proteger o número.'
        : 'Os disparos criados pela equipe de administração aparecem aqui.'"
      @row-click="openDetail"
      @page-change="fetchList"
      @retry="fetchList(pagination.page)"
    >
      <template v-if="canWrite && !active" #empty-actions>
        <button type="button" class="ad-btn pri" @click="formOpen = true"><Plus :size="16" aria-hidden="true" /> Criar primeiro disparo</button>
      </template>
      <template #cell-createdAt="{ row }">
        <div class="bl-cell"><strong>{{ formatDateTime(row.createdAt) }}</strong><small>por {{ row.createdBy?.name || 'Administrador' }}</small></div>
      </template>
      <template #cell-message="{ row }">
        <div class="bl-cell"><span class="bl-message">{{ row.messagePreview }}</span><small>{{ audienceLabel(row.audience.subscriptionStatuses) }}</small></div>
      </template>
      <template #cell-result="{ row }">
        <div class="bl-cell">
          <span class="ad-num">{{ row.counts.sent }} enviadas de {{ row.counts.total }}</span>
          <small v-if="row.counts.failed" class="bl-fail">{{ row.counts.failed }} com falha</small>
          <small v-else-if="row.counts.canceled">{{ row.counts.canceled }} não enviadas</small>
        </div>
      </template>
      <template #cell-interval="{ row }">
        <span class="ad-num ad-muted">{{ row.interval.minSeconds }}–{{ row.interval.maxSeconds }} s</span>
      </template>
      <template #cell-status="{ row }">
        <StatusBadge :variant="statusOf(row).variant" :label="statusOf(row).label" :live="row.status === 'running'" />
      </template>
    </AppDataTable>

    <BroadcastFormDrawer v-if="formOpen" @close="formOpen = false" @created="onCreated" />
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { ArrowRight, Plus, Send } from 'lucide-vue-next'
import AppPageHeader from '@/components/global/AppPageHeader.vue'
import AppDataTable from '@/components/global/AppDataTable.vue'
import AppAlert from '@/components/global/AppAlert.vue'
import SkeletonLoader from '@/components/global/SkeletonLoader.vue'
import StatusBadge from '@/components/global/StatusBadge.vue'
import BroadcastFormDrawer from '@/components/pages/broadcasts/BroadcastFormDrawer.vue'
import BroadcastWaitRing from '@/components/pages/broadcasts/BroadcastWaitRing.vue'
import { useAuthStore } from '@/stores/auth'
import {
  BROADCAST_STATUS, audienceLabel, errorMessage, formatDateTime, formatRemaining, listBroadcasts, waitProgress,
} from '@/utils/broadcasts'

const router = useRouter()
const authStore = useAuthStore()
const canWrite = computed(() => ['super admin', 'admin'].includes(authStore.user?.role))

const columns = [
  { key: 'createdAt', label: 'Criado em', width: '170px' },
  { key: 'message', label: 'Mensagem e público' },
  { key: 'result', label: 'Resultado', width: '190px' },
  { key: 'interval', label: 'Espera', width: '110px' },
  { key: 'status', label: 'Situação', width: '130px' },
]

const rows = ref([])
const active = ref(null)
const loading = ref(true)
const loadError = ref('')
const pagination = ref({ page: 1, pages: 1, total: 0, limit: 10 })
const formOpen = ref(false)
const now = ref(Date.now())
let clock = null
let poll = null

const statusOf = (row) => BROADCAST_STATUS[row.status] || BROADCAST_STATUS.completed
const activeStatus = computed(() => (active.value?.pauseReason === 'whatsapp_disconnected'
  ? { variant: 'warning', label: 'Pausado: WhatsApp desconectado' }
  : statusOf(active.value)))
const processed = computed(() => (active.value ? active.value.counts.sent + active.value.counts.failed : 0))
const pctOf = (n) => `${active.value?.counts.total ? (n / active.value.counts.total) * 100 : 0}%`
const ringProgress = computed(() => (active.value?.status === 'running'
  ? waitProgress(active.value.nextSendAt, null, now.value, active.value.interval)
  : 0))
// Anunciado só quando o número muda (a cada envio), nunca a cada segundo.
const srProgress = computed(() => (active.value ? `Disparo em andamento: ${processed.value} de ${active.value.counts.total} pessoas.` : ''))

async function fetchList(page = 1, { silent = false } = {}) {
  if (!silent) loading.value = true
  try {
    const { data } = await listBroadcasts({ page, limit: pagination.value.limit })
    rows.value = data.data
    active.value = data.active
    pagination.value = { page: data.page, pages: data.pages, total: data.total, limit: data.limit }
    loadError.value = ''
  } catch (error) {
    if (!silent) loadError.value = errorMessage(error, 'carregar os disparos')
  } finally {
    loading.value = false
  }
}

function openDetail(row) {
  router.push({ name: 'broadcast-detail', params: { id: row.id } })
}

function onCreated(detail) {
  formOpen.value = false
  router.push({ name: 'broadcast-detail', params: { id: detail.id } })
}

// Atualiza o cartão do disparo ativo enquanto a aba estiver visível.
function tick() {
  if (document.visibilityState === 'visible' && active.value) fetchList(pagination.value.page, { silent: true })
}

onMounted(() => {
  fetchList(1)
  clock = setInterval(() => { now.value = Date.now() }, 1000)
  poll = setInterval(tick, 10_000)
})
onUnmounted(() => {
  clearInterval(clock)
  clearInterval(poll)
})
</script>

<style scoped>
.bl-new { position: relative; display: inline-flex; }
.bl-tip {
  position: absolute; top: calc(100% + 8px); right: 0; z-index: 5; width: 280px; padding: 0.5rem 0.75rem;
  border-radius: var(--radius-sm); background: var(--slate-900); color: var(--branco); font-size: 0.75rem; line-height: 1.45;
  box-shadow: var(--shadow-pop); opacity: 0; visibility: hidden; transition: opacity .15s;
}
.bl-new.locked:hover .bl-tip, .bl-new.locked:focus-within .bl-tip { opacity: 1; visibility: visible; }

.bl-active-head { flex-wrap: wrap; }
.bl-title { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; min-width: 0; }
.bl-active-head .ad-btn { text-decoration: none; }
.bl-active-body { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1.5rem; align-items: start; }
.bl-col { display: flex; flex-direction: column; gap: 0.5rem; min-width: 0; }
.bl-eyebrow { font-size: 0.75rem; font-weight: 600; letter-spacing: 0.03em; text-transform: uppercase; color: var(--slate-500); }
.bl-quote { margin: 0; font-size: 0.875rem; line-height: 1.5; color: var(--slate-700); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.bl-big { font-size: 1.5rem; font-weight: 600; color: var(--slate-900); line-height: 1.2; }
.bl-big small { font-size: 0.875rem; font-weight: 500; color: var(--slate-500); }
.bl-pct { font-size: 0.875rem; font-weight: 600; color: var(--azul-principal); }
.bl-fail { color: var(--erro-texto); font-weight: 600; }
.bl-next { display: flex; align-items: center; gap: 0.75rem; padding: 0.875rem 1rem; border-radius: var(--radius-md); background: var(--slate-50); }
.bl-next > div { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.bl-countdown { font-size: 1.125rem; font-weight: 600; color: var(--slate-900); }

.bl-cell { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.bl-cell strong { font-weight: 500; color: var(--slate-900); }
.bl-cell small { font-size: 0.75rem; color: var(--slate-500); }
.bl-cell .bl-fail { font-size: 0.75rem; }
.bl-message { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 52ch; color: var(--slate-700); }

@media (max-width: 720px) {
  .bl-new, .bl-new .ad-btn { width: 100%; justify-content: center; }
  .bl-new.locked .bl-tip { position: static; width: auto; margin-top: 0.5rem; opacity: 1; visibility: visible; background: none; color: var(--slate-500); box-shadow: none; padding: 0; }
  .bl-new.locked { flex-direction: column; }
  .bl-active-head .ad-btn { width: 100%; justify-content: center; order: 3; }
}
</style>
