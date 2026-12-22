import { defineStore } from 'pinia'
import { ref, reactive } from 'vue'
import { useToast } from 'vue-toastification'
import api from '@/utils/api'

// Central Financeira (super admin). Rotas da API em /finance; valores em centavos.
// Contrato: api-agendadoutor/docs/CENTRAL_FINANCEIRA.md.
const DAY = 86400000
export const PERIODS = [
  { value: '7d', label: '7 dias', days: 7 },
  { value: 'month', label: 'Este mês', days: 30 },
  { value: '90d', label: '90 dias', days: 90 },
]

export function periodRange(period, now = new Date()) {
  if (period === 'month') return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: now }
  const days = PERIODS.find((item) => item.value === period)?.days || 30
  return { from: new Date(now.getTime() - days * DAY), to: now }
}

const emptyPagination = () => ({ page: 1, pages: 1, total: 0, limit: 20 })

export const useFinanceStore = defineStore('finance-admin', () => {
  const toast = useToast()
  const period = ref('month')

  // ---------------------------------
  // Resumo (KPIs)
  // ---------------------------------
  const summary = ref(null)
  const summaryLoading = ref(false)

  async function fetchSummary() {
    summaryLoading.value = true
    const { from, to } = periodRange(period.value)
    try {
      const { data } = await api.get('/finance/summary', { params: { from: from.toISOString(), to: to.toISOString() } })
      summary.value = data
    } catch (err) {
      console.error('Erro ao carregar resumo financeiro:', err)
      toast.error('Não foi possível carregar os indicadores financeiros.')
    } finally {
      summaryLoading.value = false
    }
  }

  // ---------------------------------
  // Assinaturas recentes
  // ---------------------------------
  const recent = ref([])
  const recentLoading = ref(false)
  const recentPagination = ref(emptyPagination())
  const recentFilters = reactive({ search: '', status: '', plan: '', withinWithdrawal: false })

  async function fetchRecent(page = 1) {
    recentLoading.value = true
    const days = PERIODS.find((item) => item.value === period.value)?.days || 30
    const params = { days, page }
    if (recentFilters.search) params.search = recentFilters.search
    if (recentFilters.status) params.status = recentFilters.status
    if (recentFilters.plan) params.plan = recentFilters.plan
    if (recentFilters.withinWithdrawal) params.withinWithdrawal = 'true'
    try {
      const { data } = await api.get('/finance/subscriptions/recent', { params })
      recent.value = data.items
      recentPagination.value = data.pagination
    } catch (err) {
      console.error('Erro ao carregar assinaturas recentes:', err)
      toast.error('Não foi possível carregar as assinaturas recentes.')
      recent.value = []
    } finally {
      recentLoading.value = false
    }
  }

  // ---------------------------------
  // Cobranças (Stripe)
  // ---------------------------------
  const charges = ref([])
  const chargesLoading = ref(false)
  const chargesPagination = ref(emptyPagination())
  const chargesFilters = reactive({ search: '', clinicId: '' })
  const duplicates = ref(0)
  const chargesTruncated = ref(false)

  async function fetchCharges(page = 1) {
    chargesLoading.value = true
    const { from, to } = periodRange(period.value)
    const params = { from: from.toISOString(), to: to.toISOString(), page }
    if (chargesFilters.search) params.search = chargesFilters.search
    if (chargesFilters.clinicId) params.clinicId = chargesFilters.clinicId
    try {
      const { data } = await api.get('/finance/charges', { params })
      charges.value = data.items
      chargesPagination.value = data.pagination
      duplicates.value = data.duplicates || 0
      chargesTruncated.value = Boolean(data.truncated)
    } catch (err) {
      console.error('Erro ao carregar cobranças:', err)
      toast.error(err.response?.data?.message || 'Não foi possível carregar as cobranças.')
      charges.value = []
    } finally {
      chargesLoading.value = false
    }
  }

  /**
   * Reembolso. `requestId` deve ser o mesmo em repetições do mesmo envio (idempotência na Stripe).
   * Retorna a resposta da API; lança o erro para o formulário mostrar a mensagem.
   */
  async function refundCharge(chargeId, payload, requestId) {
    const { data } = await api.post(`/finance/charges/${encodeURIComponent(chargeId)}/refunds`, payload, {
      headers: { 'X-Request-Id': requestId },
    })
    return data
  }

  // ---------------------------------
  // Linha do tempo de uma clínica
  // ---------------------------------
  const timeline = ref([])
  const timelineLoading = ref(false)
  const timelineCursor = ref(null)
  const timelineTypes = ref('')

  async function fetchTimeline(clinicId, { reset = true } = {}) {
    if (!clinicId) return
    timelineLoading.value = true
    if (reset) {
      timeline.value = []
      timelineCursor.value = null
    }
    const params = { limit: 20 }
    if (timelineTypes.value) params.types = timelineTypes.value
    if (!reset && timelineCursor.value) params.before = timelineCursor.value
    try {
      const { data } = await api.get(`/finance/clinics/${clinicId}/timeline`, { params })
      timeline.value = reset ? data.data : [...timeline.value, ...data.data]
      timelineCursor.value = data.nextCursor
    } catch (err) {
      console.error('Erro ao carregar linha do tempo:', err)
      toast.error('Não foi possível carregar a linha do tempo.')
    } finally {
      timelineLoading.value = false
    }
  }

  async function refreshAll() {
    await Promise.all([fetchSummary(), fetchRecent(1), fetchCharges(1)])
  }

  return {
    period,
    summary, summaryLoading, fetchSummary,
    recent, recentLoading, recentPagination, recentFilters, fetchRecent,
    charges, chargesLoading, chargesPagination, chargesFilters, duplicates, chargesTruncated, fetchCharges,
    refundCharge,
    timeline, timelineLoading, timelineCursor, timelineTypes, fetchTimeline,
    refreshAll,
  }
})
