import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useToast } from 'vue-toastification'
import api from '../utils/api.js'
import { useAuthStore } from './auth.js'

/**
 * Comunicados oficiais por e-mail (docs/EMAIL_COMUNICADOS.md): criação com
 * prévia e contagem de destinatários, confirmação, histórico com progresso e
 * controle (pausar, retomar, cancelar).
 */
export const useEmailBroadcastsStore = defineStore('email-broadcasts-admin', () => {
  const loading = ref(true)
  const broadcasts = ref([])
  const pagination = ref({ total: 0, page: 1, pages: 1, limit: 20 })
  const config = ref({ limits: { contentMaxLength: 4000, maxSpecificEmails: 200 }, audienceKinds: [], natures: [], roles: [] })
  const audience = ref({ all: 0, roles: [], clinics: [] })
  const audienceLoading = ref(false)
  const preview = ref(null)
  const previewLoading = ref(false)
  const submitting = ref(false)
  const detail = ref(null)
  const recipients = ref(null)
  const recipientsLoading = ref(false)

  const authStore = useAuthStore()
  const toast = useToast()

  const canOperate = computed(() => ['super admin', 'admin'].includes(authStore.user?.role))

  function friendlyError(error) {
    const data = error?.response?.data
    return data?.message || data?.error?.message || 'Não foi possível concluir agora. Tente novamente em instantes.'
  }

  function fieldErrors(error) {
    return error?.response?.data?.fields || null
  }

  async function fetchConfig() {
    try {
      const { data } = await api.get('/admin/email-broadcasts/config')
      config.value = data
    } catch (error) {
      toast.error(friendlyError(error))
    }
  }

  async function fetchAudience() {
    audienceLoading.value = true
    try {
      const { data } = await api.get('/admin/email-broadcasts/audience')
      audience.value = data
    } catch (error) {
      toast.error(friendlyError(error))
    } finally {
      audienceLoading.value = false
    }
  }

  async function fetchBroadcasts(page = 1) {
    loading.value = true
    try {
      const { data } = await api.get('/admin/email-broadcasts', { params: { page, limit: pagination.value.limit } })
      broadcasts.value = data.data
      pagination.value = { ...pagination.value, page: data.page, pages: data.pages, total: data.total }
    } catch (error) {
      toast.error(friendlyError(error))
    } finally {
      loading.value = false
    }
  }

  async function previewBroadcast(payload) {
    previewLoading.value = true
    preview.value = null
    try {
      const { data } = await api.post('/admin/email-broadcasts/preview', payload)
      preview.value = data
      return { ok: true, data }
    } catch (error) {
      return { ok: false, message: friendlyError(error), fields: fieldErrors(error) }
    } finally {
      previewLoading.value = false
    }
  }

  async function createBroadcast(payload) {
    submitting.value = true
    try {
      // Chave de idempotência: reenviar a mesma requisição não cria outro disparo.
      const requestKey = crypto?.randomUUID?.() || `bc-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
      const { data } = await api.post('/admin/email-broadcasts', payload, { headers: { 'Idempotency-Key': requestKey } })
      toast.success('Comunicado em envio. Acompanhe o progresso no histórico.')
      return { ok: true, data }
    } catch (error) {
      return { ok: false, message: friendlyError(error), fields: fieldErrors(error) }
    } finally {
      submitting.value = false
    }
  }

  async function fetchDetail(id) {
    try {
      const { data } = await api.get(`/admin/email-broadcasts/${id}`)
      detail.value = data
      return data
    } catch (error) {
      toast.error(friendlyError(error))
      return null
    }
  }

  async function fetchRecipients(id, status = '', page = 1) {
    recipientsLoading.value = true
    try {
      const { data } = await api.get(`/admin/email-broadcasts/${id}/recipients`, { params: { page, limit: 50, ...(status ? { status } : {}) } })
      recipients.value = data
    } catch (error) {
      toast.error(friendlyError(error))
    } finally {
      recipientsLoading.value = false
    }
  }

  async function control(id, action) {
    const messages = { pause: 'Envio pausado.', resume: 'Envio retomado.', cancel: 'Envio cancelado.' }
    try {
      const { data } = await api.post(`/admin/email-broadcasts/${id}/${action}`)
      detail.value = data
      toast.success(messages[action])
      return { ok: true, data }
    } catch (error) {
      toast.error(friendlyError(error))
      return { ok: false }
    }
  }

  return {
    loading, broadcasts, pagination, config, audience, audienceLoading, preview, previewLoading,
    submitting, detail, recipients, recipientsLoading, canOperate,
    fetchConfig, fetchAudience, fetchBroadcasts, previewBroadcast, createBroadcast, fetchDetail, fetchRecipients, control,
  }
})
