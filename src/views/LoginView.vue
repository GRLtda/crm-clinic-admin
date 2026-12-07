<script setup>
import { ref } from 'vue'
import { User, Lock, CircleAlert, Eye, EyeOff, Building2, CreditCard, Sparkles } from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth.js'
import AppAlert from '../components/global/AppAlert.vue'

const authStore = useAuthStore()

const username = ref('')
const password = ref('')
const showPassword = ref(false)
const errors = ref({ username: '', password: '' })

function handleSubmit() {
  errors.value = {
    username: username.value.trim() ? '' : 'Informe seu usuário.',
    password: password.value ? '' : 'Informe sua senha.',
  }
  if (errors.value.username || errors.value.password) return
  authStore.login(username.value.trim(), password.value)
}
</script>

<template>
  <div class="login">
    <section class="login-form-side">
      <form class="login-form" novalidate aria-labelledby="login-title" @submit.prevent="handleSubmit">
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
    </section>

    <aside class="login-aside" aria-hidden="true">
      <img src="/logo_agenda.svg" alt="" class="logo-white" />
      <div class="pitch">
        <h2>Clínicas, assinaturas e a Lia em um só painel.</h2>
        <ul>
          <li><Building2 :size="18" /> Acompanhe cadastros, testes e inadimplência.</li>
          <li><CreditCard :size="18" /> Gerencie planos, cobranças e reembolsos.</li>
          <li><Sparkles :size="18" /> Veja o uso e a qualidade da Lia.</li>
        </ul>
      </div>
      <span class="foot">Agenda Doutor · uso interno</span>
    </aside>
  </div>
</template>

<style scoped>
.login { display: flex; flex-wrap: wrap; min-height: 100vh; background: #fff; }
.login-form-side { flex: 1 1 480px; display: flex; align-items: center; justify-content: center; padding: 3rem 1.5rem; }
.login-form { width: 100%; max-width: 400px; display: flex; flex-direction: column; gap: 1.25rem; }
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
.login-aside { flex: 1 1 480px; min-height: 420px; background: var(--azul-principal); color: #fff; padding: 56px; display: flex; flex-direction: column; justify-content: space-between; gap: 2rem; }
.logo-white { height: 32px; align-self: flex-start; }
.pitch { display: flex; flex-direction: column; gap: 1.5rem; max-width: 480px; }
.pitch h2 { margin: 0; font-size: 34px; line-height: 1.15; font-weight: 650; letter-spacing: -0.01em; }
.pitch ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.75rem; }
.pitch li { display: flex; align-items: center; gap: 0.75rem; padding: 0.875rem 1rem; border-radius: var(--radius-card); background: rgba(255, 255, 255, 0.12); font-size: 15px; }
.foot { font-size: 13px; opacity: 0.85; }
@media (max-width: 960px) { .login-aside { display: none; } }
</style>
