import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useToast } from 'vue-toastification'
import api from '../utils/api.js'
import { useAuthStore } from './auth.js'

export const CATEGORY_LABELS = {
  security: 'Segurança e acesso',
  account: 'Ações da conta',
  operational: 'Operacionais',
  announcement: 'Comunicados',
}

/**
 * Gestão centralizada de e-mails (docs/EMAIL.md, seção administrativa):
 * catálogo de tipos com descrição e finalidade, estado global, prévia e disparo
 * de teste para endereço autorizado.
 */
export const useEmailsStore = defineStore('emails-admin', () => {
  const loading = ref(true)
  const catalog = ref([])
  const preview = ref(null)
  const previewLoading = ref(false)
  const testSending = ref(false)
  const toggling = ref(null)

  const authStore = useAuthStore()
  const toast = useToast()

  const canOperate = computed(() => ['super admin', 'admin'].includes(authStore.user?.role))

  function friendlyError(error) {
    const data = error?.response?.data
    return data?.message || data?.error?.message || 'Não foi possível concluir agora. Tente novamente em instantes.'
  }

  async function fetchCatalog() {
    loading.value = true
    try {
      const { data } = await api.get('/admin/emails/catalog')
      catalog.value = data
    } catch (error) {
      toast.error(friendlyError(error))
    } finally {
      loading.value = false
    }
  }

  async function toggleType(type, enabled) {
    toggling.value = type
    try {
      const { data } = await api.put(`/admin/emails/catalog/${type}`, { enabled })
      const index = catalog.value.findIndex(entry => entry.type === type)
      if (index >= 0) catalog.value[index] = { ...catalog.value[index], ...data, overridden: true }
      toast.success(data.enabled ? 'Tipo de e-mail ativado.' : 'Tipo de e-mail desativado.')
      return true
    } catch (error) {
      toast.error(friendlyError(error))
      return false
    } finally {
      toggling.value = null
    }
  }

  async function fetchPreview(type) {
    previewLoading.value = true
    preview.value = null
    try {
      const { data } = await api.get(`/admin/emails/preview/${type}`)
      preview.value = data
      return data
    } catch (error) {
      toast.error(friendlyError(error))
      return null
    } finally {
      previewLoading.value = false
    }
  }

  async function sendTest(type, to) {
    testSending.value = true
    try {
      const { data } = await api.post(`/admin/emails/test-send/${type}`, { to })
      toast.success('Disparo de teste enviado. Confira a caixa do endereço informado.')
      return { ok: true, data }
    } catch (error) {
      const data = error?.response?.data
      if (data?.fields?.to) return { ok: false, fieldError: data.fields.to }
      toast.error(friendlyError(error))
      return { ok: false }
    } finally {
      testSending.value = false
    }
  }

  return {
    loading, catalog, preview, previewLoading, testSending, toggling, canOperate,
    fetchCatalog, toggleType, fetchPreview, sendTest,
  }
})
