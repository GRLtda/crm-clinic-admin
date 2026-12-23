import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'
import { API_BASE_URL, COOKIE_REQUEST } from '../utils/apiResponse'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'


/** Tokens que versões antigas do painel guardavam no navegador. */
function dropOldTokens() {
  localStorage.removeItem('admin_token')
  localStorage.removeItem('admin_refresh_token')
}

export const useAuthStore = defineStore('auth-admin', () => {
  // ---------------------------------
  // State 📦
  // ---------------------------------

  // A sessão fica em cookies que o JavaScript não lê (docs/SEGURANCA_CONTA.md). Aqui só o perfil para a tela.
  const user = ref(JSON.parse(localStorage.getItem('admin_user')) || null)
  const mustChangePassword = ref(JSON.parse(localStorage.getItem('must_change_password')) || false)

  const loading = ref(false)
  const error = ref(null)

  const router = useRouter()
  const toast = useToast()

  // ---------------------------------
  // Getters  COMPUTED 💻
  // ---------------------------------

  const isAuthenticated = computed(() => !!user.value)

  // ---------------------------------
  // Actions ⚡
  // ---------------------------------

  // Desafio da segunda etapa: existe entre a senha certa e o código. Fica só na memória.
  const challengeToken = ref('')

  function openSession(data) {
    challengeToken.value = ''
    mustChangePassword.value = data.mustChangePassword

    user.value = {
      _id: data._id,
      name: data.name,
      email: data.email,
      role: data.role
    }

    dropOldTokens()
    localStorage.setItem('admin_user', JSON.stringify(user.value))
    localStorage.setItem('must_change_password', JSON.stringify(data.mustChangePassword))

    if (data.mustChangePassword) {
      router.push('/change-password')
      toast.warning('Você precisa alterar sua senha no primeiro acesso.')
    } else {
      router.push('/')
      toast.success('Login realizado com sucesso!')
    }
  }

  async function enter(path, body) {
    loading.value = true
    error.value = null
    try {
      const { data } = await axios.post(`${API_BASE_URL}${path}`, body, COOKIE_REQUEST)
      if (data.twoFactorRequired) {
        challengeToken.value = data.challengeToken
        return false
      }
      openSession(data)
      return true
    } catch (err) {
      const body = err.response?.data
      if (body?.code === 'CHALLENGE_EXPIRED') challengeToken.value = ''
      error.value = (err.response?.status && err.response.status !== 500 && body?.message)
        || 'Não foi possível entrar porque o sistema não respondeu. Confira sua conexão e tente de novo.'
      return false
    } finally {
      loading.value = false
    }
  }

  const login = (username, password) => enter('/auth/login', { username, password })
  const loginTwoFactor = (code) => enter('/auth/login/2fa', { challengeToken: challengeToken.value, code })
  function cancelTwoFactor() {
    challengeToken.value = ''
    error.value = null
  }

  let refreshing = null

  async function requestRefresh() {
    // Quem entrou antes do cookie troca o token antigo por ele, sem precisar entrar de novo.
    const refreshToken = localStorage.getItem('admin_refresh_token')
    try {
      await axios.post(`${API_BASE_URL}/auth/refresh-token`, refreshToken ? { refreshToken } : {}, COOKIE_REQUEST)
      dropOldTokens()
      return 'ok'
    } catch (err) {
      return err.response?.status === 401 ? 'expired' : 'failed'
    }
  }

  /** Renova a sessão: 'ok', 'expired' (entrar de novo) ou 'failed' (sistema fora; a sessão continua). */
  function refreshTokenAction() {
    refreshing ??= requestRefresh().finally(() => { refreshing = null })
    return refreshing
  }

  function clearSession() {
    user.value = null
    mustChangePassword.value = false
    dropOldTokens()
    localStorage.removeItem('admin_user')
    localStorage.removeItem('must_change_password')
  }

  /** A sessão acabou no servidor. */
  function expire() {
    if (!user.value) return
    clearSession()
    router.push('/login')
    toast.info('Sua sessão terminou. Entre de novo.')
  }

  /** Sair só vale depois que o servidor encerra a sessão: o cookie não pode ser apagado por aqui. */
  async function logout() {
    try {
      await axios.post(`${API_BASE_URL}/auth/logout`, {}, COOKIE_REQUEST)
    } catch {
      toast.error('Não foi possível sair porque o sistema não respondeu. Confira sua conexão e tente de novo.')
      return
    }
    clearSession()
    router.push('/login')
    toast.info('Você saiu da sua conta.')
  }

  return {
    user,
    mustChangePassword,
    loading,
    error,
    isAuthenticated,
    login,
    challengeToken,
    loginTwoFactor,
    cancelTwoFactor,
    refreshTokenAction,
    expire,
    logout
  }
})
