import { defineStore } from 'pinia'
import { ref } from 'vue'
import api from '../utils/api'
import { useToast } from 'vue-toastification'


export const useWhatsappStore = defineStore('whatsapp-admin', () => {
  // ---------------------------------
  // State 📦
  // ---------------------------------
  const loading = ref(true) // Carregamento inicial da página
  const status = ref('disconnected') // 'connected', 'qrcode', 'creating_qr', 'disconnected'
  const qrCodeData = ref(null) // O 'data:image/png;base64,...'
  const sending = ref(false) // Carregamento do form de envio unitário

  const pollingInterval = ref(null) // ID do nosso setInterval
  const toast = useToast()

  // ---------------------------------
  // Actions ⚡
  // ---------------------------------

  /**
   * 🛑 Para o polling (verificação automática)
   */
  function stopPolling() {
    if (pollingInterval.value) {
      clearInterval(pollingInterval.value)
      pollingInterval.value = null
    }
  }

  /**
   * 🔄 Verifica o status (GET /qrcode) e age de acordo
   */
  async function checkConnection() {
    try {
      const response = await api.get(`/whatsapp/qrcode`)

      const data = response.data
      const normalizedStatus = data.status?.toLowerCase() || 'disconnected'
      status.value = normalizedStatus

      if (normalizedStatus === 'connected') {
        qrCodeData.value = null
        stopPolling()
      }
      else if (normalizedStatus === 'qrcode') {
        qrCodeData.value = data.qrCode
        startPollingStatus()
      }
      else if (normalizedStatus === 'creating_qr') {
        qrCodeData.value = null
        setTimeout(() => checkConnection(), 5000)
      }
      else {
        qrCodeData.value = null
        stopPolling()
      }

    } catch (err) {
      console.error('Erro ao buscar QR Code:', err)
      toast.error('Não foi possível verificar o status do WhatsApp.')
      status.value = 'disconnected'
    } finally {
      loading.value = false
    }
  }

  /**
   * polling (GET /status)
   * Usado APENAS quando um QR code está sendo exibido.
   */
  async function pollStatusOnly() {
    try {
      const response = await api.get(`/whatsapp/status`)
      if (response.data.status === 'connected') {
        toast.success('WhatsApp Conectado!')
        status.value = 'connected'
        qrCodeData.value = null
        stopPolling()
      }
    } catch (err) {
      // Ignora erros de polling, o checkConnection vai pegar
    }
  }

  /**
   * 🏁 Inicia o polling de status (a cada 5s)
   */
  function startPollingStatus() {
    if (pollingInterval.value) return

    pollingInterval.value = setInterval(() => {
      pollStatusOnly()
    }, 5000)
  }

  /**
   * 📤 Envia uma mensagem de teste para um número específico
   */
  async function sendMessage(to, message) {
    if (!to || !message) {
      toast.error('Número e mensagem são obrigatórios.')
      return false
    }

    sending.value = true
    try {
      await api.post(`/whatsapp/send`,
        { to, message }
      )
      toast.success(`Mensagem enviada para ${to}!`)
      return true

    } catch (err) {
      console.error('Erro ao enviar mensagem:', err)
      const errorMsg = err.response?.data?.message || 'Erro ao enviar mensagem.'
      toast.error(errorMsg)
      return false
    } finally {
      sending.value = false
    }
  }

  /**
   * 🚪 Desconecta a sessão
   */
  async function logout() {
    stopPolling()
    loading.value = true
    try {
      await api.post(`/whatsapp/logout`, {})
      toast.info('WhatsApp desconectado.')
      status.value = 'disconnected'
      await checkConnection()

    } catch (err) {
      console.error('Erro ao desconectar:', err)
      toast.error('Não foi possível desconectar.')
    } finally {
      loading.value = false
    }
  }

  // ---------------------------------
  // Exportar 📤
  // ---------------------------------
  return {
    loading,
    status,
    qrCodeData,
    sending,

    checkConnection,
    stopPolling,
    sendMessage,
    logout
  }
})