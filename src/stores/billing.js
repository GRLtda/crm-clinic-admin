import { defineStore } from 'pinia'
import { ref, reactive } from 'vue'
import { useToast } from 'vue-toastification'
import api from '@/utils/api'
import { actionFeedback } from '@/utils/billing'

// Back-office de assinaturas V2. Rotas em /subscriptions/* (também em /billing/*).
const emptyPage = () => ({ page: 1, pages: 1, total: 0, limit: 20 })
const pageOf = (data) => ({ page: data.page, pages: data.pages, total: data.total, limit: data.limit || 20 })

export const useBillingStore = defineStore('billing-admin', () => {
  const toast = useToast()

  const overview = ref(null)
  const overviewLoading = ref(false)
  const overviewError = ref('')

  /** Carrega uma lista paginada em { rows, page, loading, error }. */
  const makeList = (path, defaults = {}) => {
    const state = reactive({ rows: [], page: emptyPage(), loading: false, error: '', filters: { ...defaults } })
    state.fetch = async (page = 1) => {
      state.loading = true
      state.error = ''
      try {
        const params = { page, ...Object.fromEntries(Object.entries(state.filters).filter(([, v]) => v !== '' && v != null)) }
        const { data } = await api.get(path, { params })
        state.rows = data.items || []
        state.page = pageOf(data.pagination || {})
      } catch (err) {
        state.error = err?.response?.data?.message || 'Não foi possível carregar.'
      } finally {
        state.loading = false
      }
    }
    return state
  }

  const delinquency = makeList('/subscriptions/delinquency')
  const refunds = makeList('/subscriptions/refunds')
  const disputes = makeList('/subscriptions/disputes')
  const webhooks = makeList('/subscriptions/webhooks', { status: '' })
  const operations = makeList('/subscriptions/operations', { status: '' })
  const reconciliations = reactive({ rows: [], loading: false, error: '' })
  reconciliations.fetch = async () => {
    reconciliations.loading = true
    reconciliations.error = ''
    try {
      reconciliations.rows = (await api.get('/subscriptions/reconciliations')).data || []
    } catch (err) {
      reconciliations.error = err?.response?.data?.message || 'Não foi possível carregar.'
    } finally {
      reconciliations.loading = false
    }
  }

  async function fetchOverview() {
    overviewLoading.value = true
    overviewError.value = ''
    try {
      overview.value = (await api.get('/subscriptions/overview')).data
    } catch (err) {
      overviewError.value = err?.response?.data?.message || 'Não foi possível carregar o resumo.'
    } finally {
      overviewLoading.value = false
    }
  }

  /** Executa uma ação e mostra o resultado certo: pendente NÃO é sucesso. */
  async function act(request, { onDone } = {}) {
    try {
      const response = await request()
      const { pending, message } = actionFeedback(response)
      if (pending) toast.warning(message)
      else toast.success(message)
      if (onDone) await onDone(response)
      return { ok: true, pending, data: response.data }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Não foi possível concluir a ação.')
      return { ok: false, pending: false, data: err?.response?.data }
    }
  }

  const requeueWebhook = (eventId) => act(() => api.post(`/subscriptions/webhooks/${encodeURIComponent(eventId)}/requeue`), { onDone: () => webhooks.fetch(webhooks.page.page) })
  const dismissWebhook = (eventId, note) => act(() => api.post(`/subscriptions/webhooks/${encodeURIComponent(eventId)}/dismiss`, { note }), { onDone: () => webhooks.fetch(webhooks.page.page) })
  const retryOperations = () => act(() => api.post('/subscriptions/operations/retry'), { onDone: () => operations.fetch(1) })
  const retryOperation = (id) => act(() => api.post(`/subscriptions/operations/${id}/retry`), { onDone: () => operations.fetch(operations.page.page) })
  const runReconciliation = (mode) => act(() => api.post('/subscriptions/reconciliations', { mode }), { onDone: () => reconciliations.fetch(1) })

  // Planos
  const plans = ref([])
  const plansLoading = ref(false)
  const plansError = ref('')
  async function fetchPlans() {
    plansLoading.value = true
    plansError.value = ''
    try {
      plans.value = (await api.get('/subscriptions/plans')).data.plans || []
    } catch (err) {
      plansError.value = err?.response?.data?.message || 'Não foi possível carregar os planos.'
    } finally {
      plansLoading.value = false
    }
  }
  const updatePlan = (key, patch) => act(() => api.patch(`/subscriptions/plans/${key}`, patch), { onDone: fetchPlans })
  const resyncPlan = (key) => act(() => api.post(`/subscriptions/plans/${key}/resync`), { onDone: fetchPlans })

  // Histórico por clínica (simples ou técnico)
  async function fetchTimeline(clinicId, { level = 'simple', page = 1 } = {}) {
    const { data } = await api.get(`/subscriptions/${clinicId}/timeline`, { params: { level, page } })
    return data
  }

  return {
    overview, overviewLoading, overviewError, fetchOverview,
    delinquency, refunds, disputes, webhooks, operations, reconciliations,
    requeueWebhook, dismissWebhook, retryOperations, retryOperation, runReconciliation,
    plans, plansLoading, plansError, fetchPlans, updatePlan, resyncPlan,
    fetchTimeline, act,
  }
})
