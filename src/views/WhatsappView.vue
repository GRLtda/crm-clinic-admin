<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import {
  Loader2, CircleCheck, CircleAlert, Send, Lock, Megaphone, RefreshCw, Smartphone, QrCode, Phone,
} from 'lucide-vue-next'
import AppPageHeader from '@/components/global/AppPageHeader.vue'
import AppModal from '@/components/global/AppModal.vue'
import AppAlert from '@/components/global/AppAlert.vue'
import StatusBadge from '@/components/global/StatusBadge.vue'
import SkeletonLoader from '@/components/global/SkeletonLoader.vue'
import { useWhatsappStore } from '../stores/whatsapp.js'

const store = useWhatsappStore()

// Envio de teste
const form = reactive({ to: '', message: 'Olá! Esta é uma mensagem de teste do Admin CRM.' })
const toError = ref('')

// Envio em massa
const broadcastForm = reactive({ message: '' })
const showConfirmModal = ref(false)

const connected = computed(() => store.status === 'connected')
const statusBadge = computed(() => {
  if (store.loading) return { variant: 'neutral', text: 'Verificando' }
  if (connected.value) return { variant: 'success', text: 'Conexão ativa' }
  if (store.status === 'qrcode') return { variant: 'warning', text: 'Aguardando leitura' }
  return { variant: 'danger', text: 'Desconectado' }
})

const result = computed(() => store.broadcastResult)
const resultPct = computed(() => (result.value?.total ? Math.round((result.value.success / result.value.total) * 100) : 0))

onMounted(() => store.checkConnection())
onUnmounted(() => store.stopPolling())

function validatePhone() {
  const digits = form.to.replace(/\D/g, '')
  toError.value = digits.length >= 12 && digits.length <= 13 ? '' : 'Informe o número completo, ex.: 5511999998888.'
  return !toError.value
}

async function handleSend() {
  if (!validatePhone()) return
  await store.sendMessage(form.to.replace(/\D/g, ''), form.message)
}

function openConfirmModal() {
  if (broadcastForm.message.trim()) showConfirmModal.value = true
}

async function handleBroadcast() {
  showConfirmModal.value = false
  const success = await store.broadcastMessage(broadcastForm.message)
  if (success) broadcastForm.message = ''
}
</script>

<template>
  <div class="ad-page">
    <AppPageHeader title="Conexão WhatsApp" subtitle="Número da plataforma usado para lembretes, avisos e envios em massa.">
      <template #actions>
        <button type="button" class="ad-btn" :disabled="store.loading" @click="store.checkConnection()">
          <RefreshCw :size="16" :class="{ 'icon-spin': store.loading }" /> Verificar status
        </button>
      </template>
    </AppPageHeader>

    <section class="ad-grid ad-grid-1-2">
      <!-- Conexão -->
      <article class="ad-card">
        <div class="ad-card-head">
          <h3>Conexão</h3>
          <StatusBadge :variant="statusBadge.variant" :label="statusBadge.text" />
        </div>

        <div v-if="store.loading" class="ad-card-body stack">
          <div class="ad-row"><SkeletonLoader width="44px" height="44px" radius="12px" /><SkeletonLoader width="60%" height="14px" /></div>
          <SkeletonLoader width="100%" height="40px" radius="10px" />
        </div>

        <div v-else-if="connected" class="ad-card-body stack">
          <div class="ad-row">
            <span class="ad-ico ok big"><Smartphone :size="20" /></span>
            <div class="who"><b>Aparelho conectado</b><span class="ad-hint">Pronto para enviar mensagens</span></div>
          </div>
          <AppAlert tone="success">O serviço de mensagens está funcionando normalmente.</AppAlert>
          <button type="button" class="ad-btn danger-outline" @click="store.logout">Desconectar aparelho</button>
        </div>

        <div v-else class="ad-card-body stack qr">
          <div class="qr-box">
            <img v-if="store.status === 'qrcode' && store.qrCodeData" :src="store.qrCodeData" alt="QR Code para conectar o WhatsApp" />
            <SkeletonLoader v-else width="240px" height="240px" radius="12px" />
          </div>
          <p class="ad-hint center">
            <template v-if="store.status === 'qrcode'">No celular, abra o WhatsApp › <b>Aparelhos conectados</b> › <b>Conectar um aparelho</b> e escaneie o código.</template>
            <template v-else><Loader2 :size="14" class="icon-spin" /> {{ store.status === 'creating_qr' ? 'Gerando QR Code…' : 'Carregando…' }}</template>
          </p>
        </div>
      </article>

      <!-- Último envio em massa -->
      <article class="ad-card">
        <div class="ad-card-head">
          <div><h3>Último envio em massa</h3><p>Resultado do disparo feito nesta sessão</p></div>
          <button v-if="result" type="button" class="ad-btn ghost sm" @click="store.broadcastResult = null">Limpar</button>
        </div>
        <div class="ad-card-body">
          <div v-if="store.broadcasting" class="sending">
            <Loader2 :size="20" class="icon-spin" />
            <div><b>Enviando mensagens…</b><p class="ad-hint">O envio é gradual e pode levar alguns minutos. Não feche esta página.</p></div>
          </div>
          <template v-else-if="result">
            <div class="ad-grid ad-grid-3 mini">
              <div><span class="lbl">Total</span><strong class="ad-num">{{ result.total }}</strong></div>
              <div><span class="lbl">Enviadas</span><strong class="ad-num ok">{{ result.success }}</strong></div>
              <div><span class="lbl">Falharam</span><strong class="ad-num" :class="{ err: result.failed }">{{ result.failed }}</strong></div>
            </div>
            <div class="ad-between meta"><span class="ad-muted">{{ result.success }} de {{ result.total }} entregues</span><span class="ad-num">{{ resultPct }}%</span></div>
            <div class="ad-meter" :class="resultPct < 80 ? 'warn' : 'ok'"><span :style="{ width: resultPct + '%' }" /></div>
            <ul v-if="result.errors?.length" class="ad-list fails">
              <li v-for="(err, idx) in result.errors" :key="idx">
                <span class="ad-ico err"><CircleAlert :size="16" /></span>
                <div class="who"><b>{{ err.clinic }}</b><span class="ad-hint">{{ err.owner }} · <span class="ad-mono">{{ err.phone }}</span> — {{ err.reason }}</span></div>
              </li>
            </ul>
          </template>
          <div v-else class="empty">
            <span class="ad-ico info big"><Megaphone :size="20" /></span>
            <b>Nenhum envio nesta sessão</b>
            <p class="ad-hint">Quando você disparar um envio em massa, o resultado aparece aqui.</p>
          </div>
        </div>
      </article>
    </section>

    <section class="ad-grid ad-grid-2">
      <!-- Teste -->
      <article class="ad-card" :class="{ locked: !connected }">
        <div class="ad-card-head"><div><h3>Mensagem de teste</h3><p>Confira a conexão enviando para um número</p></div></div>
        <form class="ad-card-body stack" novalidate @submit.prevent="handleSend">
          <div class="ad-field">
            <label class="ad-label" for="wa-to">Número (com DDI e DDD)</label>
            <div class="with-icon">
              <Phone :size="16" />
              <input id="wa-to" v-model="form.to" class="ad-control" inputmode="tel" placeholder="5511999998888"
                :aria-invalid="!!toError" :disabled="!connected" @blur="form.to && validatePhone()" />
            </div>
            <p v-if="toError" class="ad-field-error"><CircleAlert :size="14" />{{ toError }}</p>
          </div>
          <div class="ad-field">
            <label class="ad-label" for="wa-msg">Mensagem</label>
            <textarea id="wa-msg" v-model="form.message" class="ad-control" rows="3" placeholder="Digite sua mensagem de teste" :disabled="!connected" />
          </div>
          <button type="submit" class="ad-btn pri self-start" :disabled="!connected || store.sending || !form.message.trim()">
            <Loader2 v-if="store.sending" :size="16" class="icon-spin" /><Send v-else :size="16" />
            {{ store.sending ? 'Enviando…' : 'Enviar teste' }}
          </button>
        </form>
        <div v-if="!connected" class="lock"><Lock :size="16" /> Conecte o WhatsApp para enviar.</div>
      </article>

      <!-- Envio em massa -->
      <article class="ad-card" :class="{ locked: !connected }">
        <div class="ad-card-head">
          <div><h3>Envio em massa</h3><p>Para titulares de clínicas ativas e atrasadas</p></div>
          <span class="ad-tag">ativas + atrasadas</span>
        </div>
        <div class="ad-card-body stack">
          <div class="ad-field">
            <label class="ad-label" for="wa-bc">Mensagem do envio</label>
            <textarea id="wa-bc" v-model="broadcastForm.message" class="ad-control" rows="4"
              placeholder="Ex.: Olá! Temos uma novidade importante para sua clínica…" :disabled="!connected || store.broadcasting" />
            <span class="ad-hint">{{ broadcastForm.message.length }} caracteres · o envio é gradual e pode levar alguns minutos.</span>
          </div>
          <button type="button" class="ad-btn pri self-start" :disabled="!connected || store.broadcasting || !broadcastForm.message.trim()" @click="openConfirmModal">
            <Loader2 v-if="store.broadcasting" :size="16" class="icon-spin" /><Megaphone v-else :size="16" />
            {{ store.broadcasting ? 'Enviando…' : 'Revisar e enviar' }}
          </button>
        </div>
        <div v-if="!connected" class="lock"><Lock :size="16" /> Conecte o WhatsApp para enviar.</div>
      </article>
    </section>

    <AppModal :show="showConfirmModal" width="560px" title="Enviar para todos os titulares?" subtitle="Clínicas com assinatura ativa ou com pagamento atrasado." :icon="Megaphone" tone="warning" @close="showConfirmModal = false">
      <div class="stack">
        <div class="preview">
          <span class="lbl">Mensagem</span>
          <p>{{ broadcastForm.message }}</p>
        </div>
        <AppAlert tone="warning" title="Não dá para desfazer.">Depois de iniciado, o envio não pode ser cancelado por aqui.</AppAlert>
      </div>
      <template #footer>
        <button type="button" class="ad-btn" @click="showConfirmModal = false">Cancelar</button>
        <button type="button" class="ad-btn pri" @click="handleBroadcast"><Send :size="16" /> Confirmar e enviar</button>
      </template>
    </AppModal>
  </div>
</template>

<style scoped>
.stack { display: flex; flex-direction: column; gap: 1rem; }
.who { display: flex; flex-direction: column; min-width: 0; }
.who b { font-weight: 600; color: var(--slate-900); font-size: 0.875rem; }
.ad-ico.big { width: 44px; height: 44px; }
.self-start { align-self: flex-start; }
.center { text-align: center; display: flex; align-items: center; justify-content: center; gap: 0.375rem; flex-wrap: wrap; }
.qr { align-items: center; }
.qr-box { padding: 0.75rem; border: 1px solid var(--borda-superficie); border-radius: var(--radius-md); background: #fff; }
.qr-box img { display: block; width: 240px; height: 240px; }
.lbl { display: block; font-size: 0.78rem; font-weight: 500; color: var(--slate-500); margin-bottom: 0.25rem; }
.mini { margin-bottom: 1rem; }
.mini strong { font-size: 1.375rem; font-weight: 650; color: var(--slate-900); }
.mini strong.ok { color: var(--sucesso-texto); }
.mini strong.err { color: var(--erro-texto); }
.meta { font-size: 0.8125rem; margin-bottom: 0.375rem; }
.fails { margin-top: 1rem; max-height: 220px; overflow-y: auto; }
.sending { display: flex; gap: 0.75rem; align-items: flex-start; color: var(--azul-principal); }
.sending b { color: var(--slate-900); font-weight: 600; }
.empty { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 0.5rem; padding: 1.5rem 1rem; }
.empty b { font-weight: 600; color: var(--slate-900); }
.with-icon { position: relative; }
.with-icon > svg { position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%); color: var(--slate-400); pointer-events: none; }
.with-icon .ad-control { padding-left: 2.25rem; width: 100%; }
.ad-card.locked { position: relative; }
.lock { display: flex; align-items: center; gap: 0.5rem; padding: 0.75rem 1.25rem; border-top: 1px solid var(--borda-separacao); background: #fbfcfd; font-size: 0.8125rem; color: var(--slate-500); border-radius: 0 0 var(--radius-card) var(--radius-card); }
.preview { padding: 0.875rem 1rem; border: 1px solid var(--borda-superficie); border-radius: var(--radius-md); background: var(--slate-50); }
.preview p { margin: 0; white-space: pre-wrap; font-size: 0.875rem; color: var(--slate-900); line-height: 1.5; }
.icon-spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
