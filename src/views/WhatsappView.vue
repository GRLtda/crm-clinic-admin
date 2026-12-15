<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  Loader2, CircleAlert, Send, Lock, Megaphone, RefreshCw, Smartphone, Phone, ArrowRight,
} from 'lucide-vue-next'
import AppPageHeader from '@/components/global/AppPageHeader.vue'
import AppAlert from '@/components/global/AppAlert.vue'
import StatusBadge from '@/components/global/StatusBadge.vue'
import SkeletonLoader from '@/components/global/SkeletonLoader.vue'
import { useWhatsappStore } from '../stores/whatsapp.js'

const store = useWhatsappStore()

// Envio de teste
const form = reactive({ to: '', message: 'Olá! Esta é uma mensagem de teste do Admin CRM.' })
const toError = ref('')

const connected = computed(() => store.status === 'connected')
const statusBadge = computed(() => {
  if (store.loading) return { variant: 'neutral', text: 'Verificando' }
  if (connected.value) return { variant: 'success', text: 'Conexão ativa' }
  if (store.status === 'qrcode') return { variant: 'warning', text: 'Aguardando leitura' }
  return { variant: 'danger', text: 'Desconectado' }
})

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

</script>

<template>
  <div class="ad-page">
    <AppPageHeader title="WhatsApp da plataforma" subtitle="Número da plataforma usado para lembretes, avisos e envios em massa. O WhatsApp de cada clínica fica em Clínicas.">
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

      <!-- Disparos -->
      <article class="ad-card">
        <div class="ad-card-head"><div><h3>Disparos em massa</h3><p>Mensagens para os donos das clínicas, uma pessoa por vez</p></div></div>
        <div class="ad-card-body stack">
          <div class="ad-row">
            <span class="ad-ico info big"><Megaphone :size="20" /></span>
            <div class="who">
              <b>Envio com espera sorteada entre cada pessoa</b>
              <span class="ad-hint">Escolha quem recebe e a janela de tempo, acompanhe a pessoa atual, a estimativa de término e pause ou cancele quando quiser.</span>
            </div>
          </div>
          <RouterLink class="ad-btn pri self-start" :to="{ name: 'broadcasts' }">Abrir disparos <ArrowRight :size="16" /></RouterLink>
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
    </section>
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
.with-icon { position: relative; }
.with-icon > svg { position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%); color: var(--slate-400); pointer-events: none; }
.with-icon .ad-control { padding-left: 2.25rem; width: 100%; }
.ad-card.locked { position: relative; }
.lock { display: flex; align-items: center; gap: 0.5rem; padding: 0.75rem 1.25rem; border-top: 1px solid var(--borda-separacao); background: #fbfcfd; font-size: 0.8125rem; color: var(--slate-500); border-radius: 0 0 var(--radius-card) var(--radius-card); }
.icon-spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
