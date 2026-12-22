<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { Lock, ShieldCheck, Eye, EyeOff, Loader2, Check, Circle, ArrowLeft } from 'lucide-vue-next'
import AppAlert from '../components/global/AppAlert.vue'
import api from '../utils/api'
import { useToast } from 'vue-toastification'

const authStore = useAuthStore()
const router = useRouter()
const toast = useToast()

const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const loading = ref(false)
const error = ref('')
const firstAccess = computed(() => !!authStore.mustChangePassword)
const rules = computed(() => [
  { ok: hasMinLength.value, text: 'Mínimo de 8 caracteres' },
  { ok: hasSymbol.value, text: 'Pelo menos um símbolo (!@#…)' },
  { ok: passwordsMatch.value, text: 'As duas senhas são iguais' },
])

const hasMinLength = computed(() => newPassword.value.length >= 8)
const hasSymbol = computed(() => /[!@#$%^&*(),.?":{}|<>]/.test(newPassword.value))
const passwordsMatch = computed(() => newPassword.value === confirmPassword.value && confirmPassword.value !== '')
const isFormValid = computed(() => !!currentPassword.value && hasMinLength.value && hasSymbol.value && passwordsMatch.value)

const handleSubmit = async () => {
  if (!isFormValid.value) return

  loading.value = true
  error.value = ''
  try {
    const response = await api.post('/auth/change-password', {
      currentPassword: currentPassword.value,
      newPassword: newPassword.value
    })

    // A troca encerra as sessões antigas: os dois tokens novos precisam ser guardados.
    const { token, refreshToken } = response.data

    toast.success('Senha alterada.')
    
    // Atualiza o estado no store
    authStore.updateToken(token, refreshToken)
    authStore.mustChangePassword = false
    localStorage.setItem('must_change_password', 'false')
    
    // Redireciona para o dashboard
    router.push({ name: 'dashboard' })
  } catch (err) {
    error.value = err.response?.data?.message || 'O servidor não respondeu. Tente de novo em instantes.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="cp">
    <form class="cp-card" novalidate aria-labelledby="cp-title" @submit.prevent="handleSubmit">
      <RouterLink v-if="!firstAccess" to="/" class="ad-btn ghost sm back"><ArrowLeft :size="16" /> Voltar ao painel</RouterLink>
      <img v-else src="/logo_brand.svg" alt="Agenda Doutor" class="logo" />
      <span class="ad-ico info big"><ShieldCheck :size="22" /></span>
      <div>
        <h1 id="cp-title">{{ firstAccess ? 'Defina sua senha' : 'Trocar senha' }}</h1>
        <p class="lead">{{ firstAccess ? 'Por segurança, crie uma senha nova no seu primeiro acesso.' : 'A nova senha vale a partir do próximo acesso.' }}</p>
      </div>

      <AppAlert v-if="error" tone="error" title="Não foi possível salvar a senha.">{{ error }}</AppAlert>

      <div class="ad-field">
        <label class="ad-label" for="cp-current">{{ firstAccess ? 'Senha provisória' : 'Senha atual' }}</label>
        <div class="with-icon">
          <Lock :size="16" />
          <input id="cp-current" v-model="currentPassword" class="ad-control" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" :placeholder="firstAccess ? 'A senha que você usou para entrar' : 'Digite a senha atual'" />
        </div>
      </div>
      <div class="ad-field">
        <label class="ad-label" for="cp-new">Nova senha</label>
        <div class="with-icon">
          <Lock :size="16" />
          <input id="cp-new" v-model="newPassword" class="ad-control" :type="showPassword ? 'text' : 'password'" autocomplete="new-password" placeholder="Digite a nova senha" />
          <button type="button" class="eye" :aria-label="showPassword ? 'Ocultar senha' : 'Mostrar senha'" @click="showPassword = !showPassword">
            <EyeOff v-if="showPassword" :size="16" /><Eye v-else :size="16" />
          </button>
        </div>
      </div>
      <div class="ad-field">
        <label class="ad-label" for="cp-confirm">Confirmar senha</label>
        <div class="with-icon">
          <Lock :size="16" />
          <input id="cp-confirm" v-model="confirmPassword" class="ad-control" :type="showPassword ? 'text' : 'password'" autocomplete="new-password" placeholder="Repita a nova senha"
            :aria-invalid="!!confirmPassword && !passwordsMatch" />
        </div>
      </div>

      <ul class="rules" aria-live="polite">
        <li v-for="rule in rules" :key="rule.text" :class="{ ok: rule.ok }">
          <Check v-if="rule.ok" :size="14" /><Circle v-else :size="14" />{{ rule.text }}
        </li>
      </ul>

      <button type="submit" class="ad-btn pri submit" :disabled="!isFormValid || loading" :aria-busy="loading">
        <Loader2 v-if="loading" class="spin" :size="16" />
        {{ loading ? 'Salvando…' : firstAccess ? 'Definir senha e entrar' : 'Salvar nova senha' }}
      </button>
    </form>
  </div>
</template>

<style scoped>
.cp { min-height: 100vh; display: grid; place-items: center; padding: 2rem 1rem; background: var(--slate-50); }
.cp-card { width: 100%; max-width: 440px; display: flex; flex-direction: column; gap: 1.25rem; padding: 2rem; background: #fff; border: 1px solid var(--borda-superficie); border-radius: var(--radius-lg); box-shadow: var(--shadow-card); }
.logo { height: 32px; align-self: flex-start; }
.back { align-self: flex-start; margin-left: -0.5rem; }
.ad-ico.big { width: 44px; height: 44px; }
h1 { margin: 0; font-size: 22px; font-weight: 650; color: var(--slate-900); letter-spacing: -0.01em; }
.lead { margin: 0.375rem 0 0; font-size: 14px; color: var(--slate-500); }
.with-icon { position: relative; }
.with-icon > svg { position: absolute; left: 0.875rem; top: 50%; transform: translateY(-50%); color: var(--slate-400); pointer-events: none; }
.with-icon .ad-control { width: 100%; padding-left: 2.375rem; }
.eye { position: absolute; right: 6px; top: 50%; transform: translateY(-50%); display: grid; place-items: center; width: 32px; height: 32px; border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--slate-500); cursor: pointer; }
.eye:hover { background: var(--slate-100); color: var(--slate-900); }
.rules { list-style: none; margin: 0; padding: 0.875rem 1rem; display: flex; flex-direction: column; gap: 0.5rem; border: 1px solid var(--borda-superficie); border-radius: var(--radius-md); background: var(--slate-50); }
.rules li { display: flex; align-items: center; gap: 0.5rem; font-size: 0.8125rem; color: var(--slate-500); }
.rules li.ok { color: var(--sucesso-texto); font-weight: 500; }
.submit { min-height: 46px; width: 100%; }
.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (max-width: 480px) { .cp-card { padding: 1.5rem 1.25rem; border: 0; box-shadow: none; } .cp { background: #fff; place-items: start center; } }
</style>
