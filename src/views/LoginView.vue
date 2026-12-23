<script setup>
import { ref, watch } from 'vue'
import { User, Lock, ShieldCheck, CircleAlert, Eye, EyeOff } from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth.js'
import AppAlert from '../components/global/AppAlert.vue'

const authStore = useAuthStore()

const username = ref('')
const password = ref('')
const showPassword = ref(false)
const code = ref('')
const errors = ref({ username: '', password: '', code: '' })

// Entrou ou saiu da segunda etapa: o código anterior não serve mais.
watch(() => authStore.challengeToken, () => { code.value = ''; errors.value.code = '' })

const vFocus = { mounted: (el) => el.focus() }

function handleSubmit() {
  errors.value = {
    username: username.value.trim() ? '' : 'Informe seu usuário.',
    password: password.value ? '' : 'Informe sua senha.',
    code: '',
  }
  if (errors.value.username || errors.value.password) return
  authStore.login(username.value.trim(), password.value)
}

function handleCode() {
  errors.value.code = code.value.trim() ? '' : 'Informe o código do aplicativo.'
  if (!errors.value.code) authStore.loginTwoFactor(code.value.trim())
}

function backToPassword() {
  password.value = ''
  authStore.cancelTwoFactor()
}
</script>

<template>
  <div class="login">
    <main class="login-center">
      <form v-if="authStore.challengeToken" class="login-form" novalidate aria-labelledby="code-title" @submit.prevent="handleCode">
        <img src="/logo_brand.svg" alt="Agenda Doutor" class="logo" />
        <div>
          <h1 id="code-title">Confirme que é você</h1>
          <p class="lead">Digite o código do aplicativo autenticador. Sem o celular? Use um código de recuperação.</p>
        </div>

        <AppAlert v-if="authStore.error" tone="error" title="Não foi possível entrar.">{{ authStore.error }}</AppAlert>

        <div class="ad-field">
          <label class="ad-label" for="login-code">Código</label>
          <div class="with-icon">
            <ShieldCheck :size="16" />
            <input id="login-code" v-model="code" v-focus class="ad-control" autocomplete="one-time-code" maxlength="11" placeholder="000000"
              :aria-invalid="!!errors.code" @input="errors.code = ''" />
          </div>
          <p v-if="errors.code" class="ad-field-error"><CircleAlert :size="14" />{{ errors.code }}</p>
        </div>

        <button type="submit" class="ad-btn pri submit" :disabled="authStore.loading" :aria-busy="authStore.loading">
          {{ authStore.loading ? 'Entrando…' : 'Entrar' }}
        </button>
        <button type="button" class="ad-btn ghost" :disabled="authStore.loading" @click="backToPassword">Voltar</button>
      </form>

      <form v-else class="login-form" novalidate aria-labelledby="login-title" @submit.prevent="handleSubmit">
        <img src="/logo_brand.svg" alt="Agenda Doutor" class="logo" />
        <div>
          <h1 id="login-title">Painel administrativo</h1>
          <p class="lead">Entre com seu usuário da equipe Agenda Doutor.</p>
        </div>

        <AppAlert v-if="authStore.error" tone="error" title="Não foi possível entrar.">{{ authStore.error }}</AppAlert>

        <div class="ad-field">
          <label class="ad-label" for="login-user">Usuário</label>
          <div class="with-icon">
            <User :size="16" />
            <input id="login-user" v-model="username" class="ad-control" autocomplete="username" placeholder="Digite seu usuário"
              :aria-invalid="!!errors.username" @input="errors.username = ''" />
          </div>
          <p v-if="errors.username" class="ad-field-error"><CircleAlert :size="14" />{{ errors.username }}</p>
        </div>

        <div class="ad-field">
          <label class="ad-label" for="login-pass">Senha</label>
          <div class="with-icon">
            <Lock :size="16" />
            <input id="login-pass" v-model="password" class="ad-control" :type="showPassword ? 'text' : 'password'" autocomplete="current-password"
              placeholder="Digite sua senha" :aria-invalid="!!errors.password" @input="errors.password = ''" />
            <button type="button" class="eye" :aria-label="showPassword ? 'Ocultar senha' : 'Mostrar senha'" @click="showPassword = !showPassword">
              <EyeOff v-if="showPassword" :size="16" /><Eye v-else :size="16" />
            </button>
          </div>
          <p v-if="errors.password" class="ad-field-error"><CircleAlert :size="14" />{{ errors.password }}</p>
        </div>

        <button type="submit" class="ad-btn pri submit" :disabled="authStore.loading" :aria-busy="authStore.loading">
          {{ authStore.loading ? 'Entrando…' : 'Entrar' }}
        </button>
        <p class="ad-hint center">Acesso restrito à equipe. Os acessos ficam registrados na auditoria.</p>
      </form>
    </main>
    <span class="foot">Agenda Doutor · uso interno</span>
  </div>
</template>

<style scoped>
.login { min-height: 100vh; display: flex; flex-direction: column; background: var(--azul-principal); }
.login-center { flex: 1; display: flex; align-items: center; justify-content: center; padding: 2rem 1rem; }
.login-form { width: 100%; max-width: 420px; display: flex; flex-direction: column; gap: 1.25rem; padding: 2rem; background: #fff; border-radius: var(--radius-card); box-shadow: 0 24px 48px rgba(15, 23, 42, 0.24); }
.logo { height: 36px; align-self: flex-start; }
h1 { margin: 0; font-size: 26px; font-weight: 650; color: var(--slate-900); letter-spacing: -0.02em; }
.lead { margin: 0.375rem 0 0; font-size: 14px; color: var(--slate-500); }
.with-icon { position: relative; }
.with-icon > svg { position: absolute; left: 0.875rem; top: 50%; transform: translateY(-50%); color: var(--slate-400); pointer-events: none; }
.with-icon .ad-control { width: 100%; padding-left: 2.375rem; }
.eye { position: absolute; right: 6px; top: 50%; transform: translateY(-50%); display: grid; place-items: center; width: 32px; height: 32px; border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--slate-500); cursor: pointer; }
.eye:hover { background: var(--slate-100); color: var(--slate-900); }
.submit { min-height: 46px; font-size: 15px; width: 100%; }
.center { text-align: center; margin: 0; }
.foot { padding: 0 1rem 1.5rem; text-align: center; font-size: 13px; color: rgba(255, 255, 255, 0.85); }
@media (max-width: 480px) { .login-form { padding: 1.5rem 1.25rem; } }
</style>
