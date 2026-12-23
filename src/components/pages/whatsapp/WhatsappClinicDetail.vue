<script setup>
/**
 * Conteúdo do WhatsApp de uma clínica (status, conta, erros, histórico e depuração).
 * Usado no painel lateral da lista e na aba WhatsApp do detalhe da clínica.
 * Recebe os dados de `useWhatsappClinic`. Ver docs/WHATSAPP_CLINICAS.md.
 */
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Copy, ExternalLink, Smartphone, CircleAlert, History, Bug, MessageSquare } from 'lucide-vue-next'
import StatusBadge from '@/components/global/StatusBadge.vue'
import AppAlert from '@/components/global/AppAlert.vue'
import SkeletonLoader from '@/components/global/SkeletonLoader.vue'
import {
  statusBadge, statusHeadline, formatWhen, timeAgo, formatPhone, eventLabel,
  ERROR_KIND_LABELS, MESSAGE_STATUS_LABELS,
} from '@/utils/whatsappClinics'

const props = defineProps({
  data: { type: Object, default: null },
  loading: { type: Boolean, default: false },
  error: { type: String, default: '' },
  // Link "Abrir clínica": some quando já estamos no detalhe da clínica.
  showClinicLink: { type: Boolean, default: true },
})
const emit = defineEmits(['retry'])
const toast = useToast()

const connection = computed(() => props.data?.connection || null)
const badge = computed(() => statusBadge(connection.value?.status))
const debug = computed(() => props.data?.debug || null)

const lastLines = computed(() => {
  const c = connection.value
  if (!c) return []
  return [
    { label: 'Conectou em', value: c.connectedAt, empty: 'Nunca conectou' },
    { label: 'Última desconexão', value: c.lastDisconnectedAt, empty: 'Sem registro nos últimos 30 dias' },
    { label: 'Última sincronização', value: c.lastSyncedAt, empty: '—' },
  ]
})

const messageRows = computed(() => {
  const m = props.data?.messages
  if (!m) return []
  return [
    { label: 'Enviadas', value: m.delivered, tone: 'ok' },
    { label: 'Na fila', value: m.pending, tone: 'info' },
    { label: 'Aguardando reconexão', value: m.waitingReconnection, tone: 'warn' },
    { label: 'Com falha', value: m.failed, tone: 'err' },
  ]
})

const debugRows = computed(() => {
  const d = debug.value
  if (!d) return []
  const sending = d.sending
  return [
    { label: 'ID da instância', value: d.instanceId, copy: true },
    { label: 'Nome da instância', value: d.instanceName },
    { label: 'Provedor', value: d.provider },
    { label: 'JID do WhatsApp', value: d.jid || '—', copy: !!d.jid },
    { label: 'Último aviso recebido', value: d.lastWebhookAt ? `${formatWhen(d.lastWebhookAt)} · ${d.lastWebhookEvent}` : 'Nenhum nos últimos 30 dias' },
    { label: 'Último QR gerado', value: d.lastQrAt ? formatWhen(d.lastQrAt) : '—' },
    { label: 'Código de pareamento', value: d.pairingCodePending ? 'Ativo (gerado há menos de 10 min)' : 'Sem código ativo' },
    { label: 'Envio', value: sending.paused ? `Pausado até ${formatWhen(sending.pausedUntil)}${sending.pauseReason ? ` · ${sending.pauseReason}` : ''}` : 'Liberado' },
    { label: 'Limite por minuto', value: sending.rateLimitPerMinute ?? '—' },
    { label: 'Intervalo entre envios', value: sending.minDelayMs != null ? `${sending.minDelayMs}–${sending.maxDelayMs ?? sending.minDelayMs} ms` : '—' },
    { label: 'Cadastro criado em', value: formatWhen(connection.value?.createdAt) },
    { label: 'Atualizado em', value: formatWhen(connection.value?.updatedAt) },
  ]
})

async function copy(text) {
  try {
    await navigator.clipboard.writeText(String(text))
    toast.success('Copiado.')
  } catch {
    toast.error('Não foi possível copiar. Selecione o texto e copie manualmente.')
  }
}

const errorTitle = (item) =>
  item.kind === 'message' ? MESSAGE_STATUS_LABELS[item.code] || ERROR_KIND_LABELS.message : eventLabel(item.code).label
</script>

<template>
  <div class="wa-detail">
    <div v-if="loading" class="stack" aria-busy="true">
      <SkeletonLoader width="100%" height="88px" radius="14px" />
      <SkeletonLoader width="100%" height="140px" radius="14px" />
      <SkeletonLoader width="100%" height="140px" radius="14px" />
    </div>

    <AppAlert v-else-if="error" tone="error" title="Não foi possível carregar o WhatsApp desta clínica.">
      {{ error }}
      <template #actions><button type="button" class="ad-btn sm" @click="emit('retry')">Tentar de novo</button></template>
    </AppAlert>

    <template v-else-if="data">
      <!-- Status -->
      <section class="ad-card hero" :class="`tone-${badge.variant}`">
        <span class="ad-ico big" :class="{ ok: badge.variant === 'success', err: badge.variant === 'danger', warn: badge.variant === 'warning' }"><Smartphone :size="22" /></span>
        <div class="hero-text">
          <StatusBadge :variant="badge.variant" :label="badge.label" :live="badge.variant === 'warning'" />
          <p>{{ statusHeadline(connection) }}</p>
        </div>
        <RouterLink v-if="showClinicLink" class="ad-btn sm" :to="{ name: 'clinic-detail', params: { id: data.clinic.id } }">
          Abrir clínica <ExternalLink :size="14" />
        </RouterLink>
      </section>

      <AppAlert v-if="!data.configured" tone="neutral" title="Sem conexão cadastrada">
        Quando a clínica conectar um número em Marketing › Conexão, as informações aparecem aqui.
      </AppAlert>

      <template v-else>
        <AppAlert v-if="debug.sending.paused" tone="warning" title="Os envios desta clínica estão pausados.">
          O provedor pausou os envios até {{ formatWhen(debug.sending.pausedUntil) }}.
          <template v-if="debug.sending.pauseReason"> Motivo informado: {{ debug.sending.pauseReason }}.</template>
        </AppAlert>
        <AppAlert v-if="debug.disconnectEpisode?.open" tone="warning" title="Há mensagens aguardando a reconexão.">
          {{ debug.disconnectEpisode.waitingCount }} mensagem(ns) esperavam quando a queda começou, em {{ formatWhen(debug.disconnectEpisode.startedAt) }}.
          O prazo para a clínica reconectar termina em {{ formatWhen(debug.disconnectEpisode.deadlineAt) }}.
        </AppAlert>
        <AppAlert v-if="debug.incident" tone="error" title="Falha recente na comunicação com o provedor.">
          {{ formatWhen(debug.incident.at) }} · {{ debug.incident.message }}
        </AppAlert>

        <!-- Conta -->
        <article class="ad-card">
          <div class="ad-card-head"><h3><Smartphone :size="16" /> Conta do WhatsApp</h3></div>
          <div class="ad-card-body body">
            <dl class="ad-kv">
              <div><dt>Nome da conta</dt><dd>{{ connection.accountName || 'Ainda não informado pelo WhatsApp' }}</dd></div>
              <div><dt>Número</dt><dd>{{ formatPhone(connection.phoneNumber) }}</dd></div>
              <div><dt>Tipo</dt><dd>{{ connection.isBusiness ? 'WhatsApp Business' : 'WhatsApp pessoal' }}</dd></div>
              <div v-if="connection.verifiedName"><dt>Nome verificado</dt><dd>{{ connection.verifiedName }}</dd></div>
              <div v-if="connection.about" class="wide"><dt>Recado do perfil</dt><dd>{{ connection.about }}</dd></div>
            </dl>
            <dl class="ad-kv dates">
              <div v-for="line in lastLines" :key="line.label">
                <dt>{{ line.label }}</dt>
                <dd>
                  <template v-if="line.value">{{ formatWhen(line.value) }} <small>{{ timeAgo(line.value) }}</small></template>
                  <template v-else>{{ line.empty }}</template>
                </dd>
              </div>
            </dl>
          </div>
        </article>

        <!-- Erros -->
        <article class="ad-card">
          <div class="ad-card-head"><h3><CircleAlert :size="16" /> Últimos erros</h3></div>
          <div class="ad-card-body body">
            <p v-if="!data.errors.length" class="ad-hint">Nenhum erro recente. Falhas de envio aparecem aqui por até 30 dias.</p>
            <ul v-else class="events">
              <li v-for="(item, index) in data.errors" :key="index">
                <div class="line">
                  <b>{{ errorTitle(item) }}</b>
                  <span class="ad-tag">{{ ERROR_KIND_LABELS[item.kind] }}</span>
                  <time class="ad-hint">{{ formatWhen(item.at) }}</time>
                </div>
                <p>{{ item.detail }}</p>
                <small v-if="item.context || item.recipient" class="ad-hint">
                  <template v-if="item.context">Tipo de envio: {{ item.context }}</template>
                  <template v-if="item.context && item.recipient"> · </template>
                  <template v-if="item.recipient">Destinatário {{ item.recipient }}</template>
                </small>
              </li>
            </ul>
          </div>
        </article>

        <!-- Mensagens -->
        <article class="ad-card">
          <div class="ad-card-head"><h3><MessageSquare :size="16" /> Mensagens dos últimos {{ data.messages.windowDays }} dias</h3></div>
          <div class="ad-card-body body">
            <p v-if="!data.messages.total" class="ad-hint">Esta clínica não enviou mensagens neste período.</p>
            <div v-else class="stats">
              <div v-for="row in messageRows" :key="row.label" class="stat">
                <span class="ad-num">{{ row.value }}</span>
                <small>{{ row.label }}</small>
              </div>
            </div>
          </div>
        </article>

        <!-- Histórico -->
        <article class="ad-card">
          <div class="ad-card-head"><h3><History :size="16" /> Histórico da conexão</h3></div>
          <div class="ad-card-body body">
            <p v-if="!data.timeline.length" class="ad-hint">Sem eventos nos últimos 30 dias.</p>
            <ul v-else class="events timeline">
              <li v-for="(event, index) in data.timeline" :key="index">
                <span class="dot" :class="eventLabel(event.event).tone" />
                <div>
                  <div class="line"><b>{{ eventLabel(event.event).label }}</b><time class="ad-hint">{{ formatWhen(event.at) }} · {{ timeAgo(event.at) }}</time></div>
                  <p v-if="event.reason">{{ event.reason }}</p>
                  <p v-if="event.processingError" class="err-text">Não foi possível processar este aviso: {{ event.processingError }}</p>
                </div>
              </li>
            </ul>
          </div>
        </article>

        <!-- Depuração -->
        <article class="ad-card">
          <div class="ad-card-head"><h3><Bug :size="16" /> Dados para depuração</h3></div>
          <div class="ad-card-body body">
            <dl class="debug">
              <div v-for="row in debugRows" :key="row.label">
                <dt>{{ row.label }}</dt>
                <dd>
                  <code v-if="row.copy">{{ row.value }}</code><template v-else>{{ row.value }}</template>
                  <button v-if="row.copy" type="button" class="copy" :aria-label="`Copiar ${row.label}`" @click="copy(row.value)"><Copy :size="14" /></button>
                </dd>
              </div>
            </dl>
          </div>
        </article>
      </template>
    </template>
  </div>
</template>

<style scoped>
.wa-detail { display: flex; flex-direction: column; gap: 1rem; }
.stack { display: flex; flex-direction: column; gap: 1rem; }
.hero { display: flex; align-items: center; gap: 0.875rem; padding: 1rem 1.25rem; flex-wrap: wrap; }
.hero.tone-success { background: var(--sucesso-fundo); border-color: transparent; }
.hero.tone-danger { background: var(--erro-fundo); border-color: transparent; }
.hero.tone-warning { background: var(--atencao-fundo); border-color: transparent; }
.hero-text { flex: 1 1 220px; min-width: 0; display: flex; flex-direction: column; gap: 0.375rem; }
.hero-text p { margin: 0; font-size: 0.875rem; color: var(--slate-700); }
.ad-ico.big { width: 44px; height: 44px; background: var(--branco); }
.body { display: flex; flex-direction: column; gap: 0.75rem; }
.ad-card-head h3 svg { color: var(--slate-400); }
.ad-kv .wide { grid-column: 1 / -1; }
.ad-kv.dates { padding-top: 0.875rem; border-top: 1px solid var(--borda-separacao); grid-template-columns: repeat(3, minmax(0, 1fr)); }
.ad-kv small { color: var(--slate-500); font-weight: 400; }
/* Listas ocupam a largura toda do cartão, separadas só por divisórias. */
.events { list-style: none; margin: -1.25rem; padding: 0; display: flex; flex-direction: column; }
.events > li { padding: 0.75rem 1.25rem; border-top: 1px solid var(--borda-separacao); display: flex; flex-direction: column; gap: 0.25rem; }
.events > li:first-child { border-top: 0; }
.events .line { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
.events .line time { margin-left: auto; }
.events b { font-size: 0.875rem; font-weight: 600; color: var(--slate-900); }
.events p { margin: 0; font-size: 0.8125rem; color: var(--slate-600); overflow-wrap: anywhere; }
.events .err-text { color: var(--erro-texto); }
.timeline > li { flex-direction: row; align-items: flex-start; gap: 0.75rem; }
.timeline > li > div { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.25rem; }
.dot { width: 10px; height: 10px; border-radius: 999px; margin-top: 5px; flex: none; background: var(--slate-400); }
.dot.ok { background: var(--sucesso-forte); }
.dot.err { background: var(--erro-forte); }
.dot.warn { background: var(--atencao-forte); }
.dot.info { background: var(--azul-principal); }
.stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.625rem; }
.stat { display: flex; flex-direction: column; gap: 0.125rem; padding: 0.75rem; border: 1px solid var(--borda-superficie); border-radius: var(--radius-md); }
.stat .ad-num { font-size: 1.25rem; font-weight: 650; color: var(--slate-900); }
.stat small { font-size: 0.75rem; color: var(--slate-500); }
.debug { margin: -1.25rem; display: flex; flex-direction: column; }
.debug > div { display: grid; grid-template-columns: 11rem minmax(0, 1fr); gap: 0.75rem; padding: 0.625rem 1.25rem; border-top: 1px solid var(--borda-separacao); font-size: 0.8125rem; }
.debug > div:first-child { border-top: 0; }
.debug dt { color: var(--slate-500); }
.debug dd { margin: 0; color: var(--slate-900); overflow-wrap: anywhere; display: flex; align-items: center; gap: 0.5rem; }
.debug code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.78rem; background: var(--slate-50); padding: 0.125rem 0.375rem; border-radius: var(--radius-xs); }
.copy { display: inline-grid; place-items: center; width: 24px; height: 24px; border: 0; border-radius: var(--radius-xs); background: none; color: var(--slate-500); cursor: pointer; flex: none; }
.copy:hover { background: var(--slate-100); color: var(--azul-principal); }
@media (max-width: 720px) {
  .stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ad-kv.dates { grid-template-columns: minmax(0, 1fr); }
  .debug > div { grid-template-columns: minmax(0, 1fr); gap: 0.125rem; }
}
</style>
