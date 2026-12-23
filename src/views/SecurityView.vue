<script setup>
import { computed, onMounted, ref } from 'vue'
import { ShieldCheck, ShieldAlert, Copy, Check } from 'lucide-vue-next'
import api from '../utils/api'
import AppAlert from '../components/global/AppAlert.vue'
import AppPageHeader from '../components/global/AppPageHeader.vue'

/** Verificação em duas etapas da própria conta (docs/SEGURANCA_CONTA.md). */
const status = ref(null)
const loadError = ref('')
const step = ref('idle') // idle | password | scan | codes | disable
const password = ref('')
const code = ref('')
const setup = ref(null)
const recoveryCodes = ref([])
const saving = ref(false)
const fieldError = ref('')
const copied = ref(false)

const title = computed(() => (status.value?.enabled ? 'Ativa' : 'Desativada'))
const messageOf = (err) => err.response?.data?.message || 'Não foi possível concluir porque o sistema não respondeu. Confira sua conexão e tente de novo.'

async function load() {
  loadError.value = ''
  try {
    status.value = (await api.get('/auth/2fa')).data
  } catch (err) {
    loadError.value = messageOf(err)
  }
}

function go(next) {
  step.value = next
  password.value = ''
  code.value = ''
  fieldError.value = ''
}

function finish() {
  setup.value = null
  recoveryCodes.value = []
  go('idle')
  load()
}

async function send(path, body, done) {
  if (saving.value) return
  saving.value = true
  fieldError.value = ''
  try {
    done((await api.post(path, body)).data)
  } catch (err) {
    fieldError.value = messageOf(err)
  } finally {
    saving.value = false
  }
}

function submit() {
  if (step.value === 'password') {
    if (!password.value) { fieldError.value = 'Informe sua senha atual.'; return }
    send('/auth/2fa/setup', { currentPassword: password.value }, (data) => { setup.value = data; go('scan') })
  } else if (step.value === 'scan') {
    if (!/^\d{6}$/.test(code.value.trim())) { fieldError.value = 'Informe os 6 dígitos que aparecem no aplicativo.'; return }
    send('/auth/2fa/enable', { code: code.value.trim() }, (data) => { recoveryCodes.value = data.recoveryCodes; setup.value = null; go('codes') })
  } else if (step.value === 'disable') {
    if (!code.value.trim()) { fieldError.value = 'Informe o código do aplicativo ou um código de recuperação.'; return }
    send('/auth/2fa/disable', { code: code.value.trim() }, finish)
  }
}

async function copyCodes() {
  try {
    await navigator.clipboard.writeText(recoveryCodes.value.join('\n'))
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  } catch {
    fieldError.value = 'O navegador não permitiu copiar. Selecione os códigos e copie manualmente.'
  }
}

onMounted(load)
</script>

<template>
  <div class="security">
    <AppPageHeader :icon="ShieldCheck" title="Segurança" subtitle="Proteja o acesso da sua conta ao painel." />

    <AppAlert v-if="loadError" tone="error" title="Não foi possível carregar.">
      {{ loadError }} <button type="button" class="ad-btn ghost sm" @click="load">Tentar de novo</button>
    </AppAlert>

    <section v-else-if="status" class="card" aria-labelledby="tfa-title">
      <div class="head">
        <span class="ad-ico" :class="status.enabled ? 'ok' : 'warn'"><ShieldCheck v-if="status.enabled" :size="18" /><ShieldAlert v-else :size="18" /></span>
        <div>
          <h2 id="tfa-title">Verificação em duas etapas: {{ title }}</h2>
          <p>Além da senha, o login pede um código do aplicativo autenticador do seu celular.</p>
        </div>
      </div>

      <AppAlert v-if="!status.available" tone="warning" title="Indisponível neste ambiente.">A equipe técnica precisa liberar este recurso.</AppAlert>

      <template v-else-if="step === 'idle'">
        <p v-if="status.enabled" class="muted">Códigos de recuperação restantes: {{ status.recoveryCodesLeft }}</p>
        <button v-if="status.enabled" type="button" class="ad-btn" @click="go('disable')">Desativar</button>
        <button v-else type="button" class="ad-btn pri" @click="go('password')">Ativar</button>
      </template>

      <template v-else-if="step === 'codes'">
        <AppAlert tone="success" title="Verificação ativada.">Guarde estes códigos em lugar seguro. Cada um vale uma vez, se você ficar sem o celular. Eles não aparecem de novo.</AppAlert>
        <ul class="codes"><li v-for="item in recoveryCodes" :key="item">{{ item }}</li></ul>
        <p v-if="fieldError" class="ad-field-error" role="alert">{{ fieldError }}</p>
        <div class="actions">
          <button type="button" class="ad-btn" @click="copyCodes"><Check v-if="copied" :size="16" /><Copy v-else :size="16" />{{ copied ? 'Copiados' : 'Copiar códigos' }}</button>
          <button type="button" class="ad-btn pri" @click="finish">Já guardei</button>
        </div>
      </template>

      <form v-else novalidate class="form" @submit.prevent="submit">
        <template v-if="step === 'scan'">
          <p class="muted">Leia o QR code com o Google Authenticator, o Authy ou outro aplicativo do tipo. Depois, digite o código que aparecer.</p>
          <img :src="setup.qrCode" alt="QR code para o aplicativo autenticador" class="qr" width="220" height="220" />
          <p class="muted">Sem câmera? Digite esta chave no aplicativo: <code>{{ setup.secret }}</code></p>
        </template>
        <div class="ad-field">
          <label class="ad-label" for="tfa-field">{{ step === 'password' ? 'Senha atual' : step === 'scan' ? 'Código do aplicativo' : 'Código do aplicativo ou de recuperação' }}</label>
          <input v-if="step === 'password'" id="tfa-field" v-model="password" class="ad-control" type="password" autocomplete="current-password" :aria-invalid="!!fieldError" @input="fieldError = ''" />
          <input v-else id="tfa-field" v-model="code" class="ad-control" :inputmode="step === 'scan' ? 'numeric' : 'text'" autocomplete="one-time-code" maxlength="11" :aria-invalid="!!fieldError" @input="fieldError = ''" />
          <p v-if="fieldError" class="ad-field-error" role="alert">{{ fieldError }}</p>
        </div>
        <div class="actions">
          <button type="button" class="ad-btn" :disabled="saving" @click="finish">Cancelar</button>
          <button type="submit" class="ad-btn" :class="step === 'disable' ? 'danger' : 'pri'" :disabled="saving" :aria-busy="saving">
            {{ saving ? 'Aguarde…' : step === 'password' ? 'Continuar' : step === 'scan' ? 'Ativar' : 'Desativar' }}
          </button>
        </div>
      </form>
    </section>
  </div>
</template>

<style scoped>
.security { display: flex; flex-direction: column; gap: 1.25rem; }
.card { max-width: 560px; display: flex; flex-direction: column; align-items: flex-start; gap: 1rem; padding: 1.5rem; background: var(--branco); border: 1px solid var(--borda-superficie); border-radius: var(--radius-lg); }
.head { display: flex; gap: 0.75rem; }
h2 { margin: 0; font-size: 1rem; font-weight: 600; color: var(--slate-900); }
.head p, .muted { margin: 0.25rem 0 0; font-size: 0.875rem; color: var(--slate-600); }
.form { width: 100%; display: flex; flex-direction: column; gap: 1rem; }
.form .ad-control { width: 100%; }
.qr { align-self: center; border: 1px solid var(--borda-superficie); border-radius: var(--radius-md); }
code { overflow-wrap: anywhere; color: var(--slate-900); }
.actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 0.5rem; align-self: stretch; }
.codes { width: 100%; margin: 0; padding: 1rem; display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.5rem; list-style: none; font-family: monospace; color: var(--slate-900); background: var(--slate-50); border: 1px solid var(--borda-superficie); border-radius: var(--radius-md); }
</style>
