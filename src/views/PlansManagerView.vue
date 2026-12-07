<template>
  <div class="ad-page plans-manager-view">
    <AppPageHeader title="Planos" subtitle="Crie e edite os planos disponíveis para as clínicas.">
      <template #actions>
        <AppButton variant="primary" @click="openModal()"><Plus :size="16" />Novo plano</AppButton>
      </template>
    </AppPageHeader>

    <section v-if="loading" class="plans-grid" aria-busy="true">
      <div v-for="n in 4" :key="n" class="ad-card plan"><div class="plan-body"><SkeletonLoader width="50%" height="18px" /><SkeletonLoader width="40%" height="28px" /><SkeletonLoader height="12px" /><SkeletonLoader height="60px" /></div></div>
    </section>

    <section v-else-if="error" class="ad-card">
      <AppEmptyState tone="error" :icon="ServerCrash" title="Não foi possível carregar os planos" text="Verifique sua conexão e tente de novo.">
        <template #actions><AppButton variant="primary" @click="fetchPlans"><RefreshCw :size="16" />Tentar de novo</AppButton></template>
      </AppEmptyState>
    </section>

    <section v-else-if="!plans.length" class="ad-card">
      <AppEmptyState :icon="LayoutGrid" title="Nenhum plano cadastrado" text="Crie o primeiro plano para oferecer às clínicas.">
        <template #actions><AppButton variant="primary" @click="openModal()"><Plus :size="16" />Novo plano</AppButton></template>
      </AppEmptyState>
    </section>

    <section v-else class="plans-grid" aria-label="Planos">
      <article v-for="plan in plans" :key="plan._id" class="ad-card plan" :class="{ top: topPlanId === plan._id }">
        <div class="plan-body">
          <div class="ad-between">
            <h3>{{ plan.name }}</h3>
            <StatusBadge v-if="!plan.priceId" variant="warning" label="Sem Price ID" />
            <StatusBadge v-else-if="topPlanId === plan._id" variant="info" label="Mais usado" />
            <span v-else class="ad-mono ad-muted">{{ plan.slug }}</span>
          </div>
          <div><span class="price ad-num">{{ priceInt(plan.value) }}</span><span class="ad-muted cents">,{{ priceCents(plan.value) }}/mês</span></div>
          <div v-if="clinicsOf(plan) != null" class="usage"><Building2 :size="16" /><b class="ad-num">{{ fmtInt(clinicsOf(plan)) }}</b> {{ clinicsOf(plan) === 1 ? 'clínica' : 'clínicas' }}<template v-if="clinicsOf(plan)"> · {{ brl((clinicsOf(plan) * plan.value) / 100) }}/mês</template></div>
          <div class="sep"></div>
          <dl class="ad-kv tight">
            <div><dt>Médicos</dt><dd class="ad-num">{{ fmtInt(plan.limits?.doctors) }}</dd></div>
            <div><dt>Fotos</dt><dd class="ad-num">{{ fmtInt(plan.limits?.photos) }}</dd></div>
            <div><dt>Upload</dt><dd class="ad-num">{{ fmtInt(plan.limits?.uploadSizeMB) }} MB</dd></div>
          </dl>
          <div class="mods">
            <StatusBadge v-for="m in MODULES" :key="m.key" :variant="plan.modules?.[m.key] ? 'success' : 'neutral'" :label="m.label" />
          </div>
        </div>
        <footer class="plan-foot">
          <span v-if="plan.priceId" class="ad-mono ad-muted" :title="plan.priceId">{{ shortId(plan.priceId) }}</span>
          <span v-else class="warn-text">Configure o Price ID para cobrar</span>
          <AppButton size="sm" @click="openModal(plan)"><Pencil :size="14" />Editar</AppButton>
        </footer>
      </article>
    </section>

    <AppModal :show="showModal" width="640px" :icon="LayoutGrid" :title="editingPlan ? `Editar plano ${editingPlan.name}` : 'Novo plano'" :subtitle="editingPlan && clinicsOf(editingPlan) ? `Alterações valem para novas assinaturas e para as ${clinicsOf(editingPlan)} clínicas no plano.` : 'O plano fica disponível para as clínicas assim que for salvo.'" @close="closeModal">
      <form id="plan-form" class="form" novalidate @submit.prevent="savePlan">
        <div class="ad-grid ad-grid-2 g12">
          <div class="ad-field">
            <label for="pn" class="ad-label">Nome</label>
            <input id="pn" v-model.trim="form.name" class="ad-control" :aria-invalid="!!errors.name" placeholder="Ex.: Premium" @input="onNameInput" />
            <p v-if="errors.name" class="ad-field-error"><CircleAlert :size="14" />{{ errors.name }}</p>
          </div>
          <div class="ad-field">
            <label for="ps" class="ad-label">Identificador (slug)</label>
            <input id="ps" v-model.trim="form.slug" class="ad-control ad-mono" :disabled="!!editingPlan" :aria-invalid="!!errors.slug" placeholder="premium" />
            <p v-if="errors.slug" class="ad-field-error"><CircleAlert :size="14" />{{ errors.slug }}</p>
            <span v-else class="ad-hint">{{ editingPlan ? 'Não pode ser alterado depois de criado.' : 'Letras minúsculas, números e hífen.' }}</span>
          </div>
          <div class="ad-field">
            <label for="pp" class="ad-label">Preço mensal (R$)</label>
            <input id="pp" v-model="priceInput" class="ad-control ad-num" inputmode="decimal" :aria-invalid="!!errors.value" placeholder="159,00" />
            <p v-if="errors.value" class="ad-field-error"><CircleAlert :size="14" />{{ errors.value }}</p>
          </div>
          <div class="ad-field">
            <label for="pi" class="ad-label">Price ID (Stripe)</label>
            <input id="pi" v-model.trim="form.priceId" class="ad-control ad-mono" :aria-invalid="!!errors.priceId" placeholder="price_..." />
            <p v-if="errors.priceId" class="ad-field-error"><CircleAlert :size="14" />{{ errors.priceId }}</p>
          </div>
        </div>
        <div class="sep"></div>
        <span class="ad-label">Limites</span>
        <div class="ad-grid ad-grid-3 g12">
          <div class="ad-field"><label for="l1" class="sub-label">Médicos</label><input id="l1" v-model.number="form.limits.doctors" class="ad-control ad-num" type="number" min="0" /></div>
          <div class="ad-field"><label for="l2" class="sub-label">Fotos</label><input id="l2" v-model.number="form.limits.photos" class="ad-control ad-num" type="number" min="0" /></div>
          <div class="ad-field"><label for="l3" class="sub-label">Upload (MB)</label><input id="l3" v-model.number="form.limits.uploadSizeMB" class="ad-control ad-num" type="number" min="0" /></div>
        </div>
        <span class="ad-label">Módulos ativos</span>
        <div class="ad-grid ad-grid-2 g8">
          <label v-for="m in MODULES" :key="m.key" class="mod-row">{{ m.label }}<input v-model="form.modules[m.key]" type="checkbox" role="switch" class="ad-switch" /></label>
        </div>
      </form>
      <template #footer>
        <AppButton v-if="editingPlan" variant="ghost" class="del" :loading="deleting" @click="deletePlan(editingPlan)"><Trash2 :size="16" />Excluir plano</AppButton>
        <span class="spacer"></span>
        <AppButton @click="closeModal">Cancelar</AppButton>
        <AppButton variant="primary" type="submit" form="plan-form" :loading="saving">Salvar plano</AppButton>
      </template>
    </AppModal>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import axios from 'axios'
import { useToast } from 'vue-toastification'
import { Building2, CircleAlert, LayoutGrid, Pencil, Plus, RefreshCw, ServerCrash, Trash2 } from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth'
import AppPageHeader from '@/components/global/AppPageHeader.vue'
import AppButton from '@/components/global/AppButton.vue'
import AppModal from '@/components/global/AppModal.vue'
import AppEmptyState from '@/components/global/AppEmptyState.vue'
import StatusBadge from '@/components/global/StatusBadge.vue'
import SkeletonLoader from '@/components/global/SkeletonLoader.vue'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
const authStore = useAuthStore()
const toast = useToast()
const MODULES = [
  { key: 'finance', label: 'Financeiro' },
  { key: 'ai_reports', label: 'Relatórios IA' },
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'workflows', label: 'Workflows' },
]

const plans = ref([])
const loading = ref(true)
const error = ref(null)
const showModal = ref(false)
const saving = ref(false)
const deleting = ref(false)
const editingPlan = ref(null)
const errors = reactive({})
const priceInput = ref('')
const blankForm = () => ({ name: '', slug: '', value: 0, priceId: '', limits: { doctors: 1, photos: 20, uploadSizeMB: 10 }, modules: { workflows: false, finance: false, whatsapp: false, ai_reports: false } })
const form = reactive(blankForm())

const fmtInt = (n) => new Intl.NumberFormat('pt-BR').format(n || 0)
const brl = (n) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n || 0)
const priceInt = (cents) => `R$ ${fmtInt(Math.floor((cents || 0) / 100))}`
const priceCents = (cents) => String((cents || 0) % 100).padStart(2, '0')
const shortId = (id) => (id.length > 14 ? `${id.slice(0, 8)}…${id.slice(-3)}` : id)
const slugify = (v) => v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// Clínicas por plano vêm do resumo do dashboard (mesma contagem de "Clínicas por plano").
const byPlan = ref(null)
const norm = (v) => slugify(String(v || ''))
const clinicsOf = (plan) => {
  if (!byPlan.value) return null
  const row = byPlan.value.find((r) => [norm(plan.name), norm(plan.slug)].includes(norm(r.label)))
  return row ? row.count : 0
}
const topPlanId = computed(() => {
  if (!byPlan.value || !plans.value.length) return null
  const best = [...plans.value].sort((a, b) => (clinicsOf(b) || 0) - (clinicsOf(a) || 0))[0]
  return clinicsOf(best) ? best._id : null
})

async function fetchPlans() {
  loading.value = true
  error.value = null
  try {
    const { data } = await axios.get(`${API_BASE_URL}/plans`, { headers: authStore.authHeaders })
    plans.value = Array.isArray(data) ? data : []
  } catch (err) {
    error.value = 'Erro ao carregar planos.'
    console.error(err)
  } finally {
    loading.value = false
  }
}
async function fetchUsage() {
  try {
    const { data } = await axios.get(`${API_BASE_URL}/summary`, { params: { period: '1m' }, headers: authStore.authHeaders })
    byPlan.value = data?.base?.byPlan || null
  } catch { byPlan.value = null }
}

function openModal(plan = null) {
  editingPlan.value = plan
  Object.keys(errors).forEach((k) => delete errors[k])
  const base = plan ? { name: plan.name, slug: plan.slug, value: plan.value, priceId: plan.priceId || '', limits: { ...blankForm().limits, ...plan.limits }, modules: { ...blankForm().modules, ...plan.modules } } : blankForm()
  Object.assign(form, base)
  priceInput.value = base.value ? (base.value / 100).toFixed(2).replace('.', ',') : ''
  showModal.value = true
}
const closeModal = () => { showModal.value = false }
function onNameInput() { if (!editingPlan.value) form.slug = slugify(form.name) }
watch(priceInput, () => { delete errors.value })

function validate() {
  Object.keys(errors).forEach((k) => delete errors[k])
  if (!form.name) errors.name = 'Informe o nome do plano.'
  if (!form.slug) errors.slug = 'Informe o identificador.'
  else if (!/^[a-z0-9_-]+$/.test(form.slug)) errors.slug = 'Use só letras minúsculas, números e hífen.'
  const cents = Math.round(Number(String(priceInput.value).replace(/\./g, '').replace(',', '.')) * 100)
  if (!priceInput.value || !Number.isFinite(cents) || cents < 0) errors.value = 'Informe o preço em reais, ex.: 159,00.'
  else form.value = cents
  if (!form.priceId) errors.priceId = 'Informe o Price ID do Stripe.'
  else if (!form.priceId.startsWith('price_')) errors.priceId = 'O Price ID começa com price_.'
  return !Object.keys(errors).length
}

async function savePlan() {
  if (!validate()) return
  saving.value = true
  try {
    if (editingPlan.value) await axios.put(`${API_BASE_URL}/plans/${editingPlan.value._id}`, form, { headers: authStore.authHeaders })
    else await axios.post(`${API_BASE_URL}/plans`, form, { headers: authStore.authHeaders })
    toast.success(editingPlan.value ? 'Plano salvo.' : 'Plano criado.')
    closeModal()
    await fetchPlans()
  } catch (err) {
    toast.error(`Não foi possível salvar o plano. ${err.response?.data?.message || 'Tente de novo.'}`)
  } finally {
    saving.value = false
  }
}

async function deletePlan(plan) {
  const used = clinicsOf(plan)
  if (!confirm(used ? `${used} clínicas usam o plano ${plan.name}. Excluir mesmo assim?` : `Excluir o plano ${plan.name}?`)) return
  deleting.value = true
  try {
    await axios.delete(`${API_BASE_URL}/plans/${plan._id}`, { headers: authStore.authHeaders })
    toast.success('Plano excluído.')
    closeModal()
    await fetchPlans()
  } catch (err) {
    toast.error(`Não foi possível excluir o plano. ${err.response?.data?.message || ''}`)
  } finally {
    deleting.value = false
  }
}

onMounted(() => { fetchPlans(); fetchUsage() })
</script>

<style scoped>
.plans-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 1rem; }
.plan { display: flex; flex-direction: column; }
.plan.top { border-color: var(--azul-principal); }
.plan-body { padding: 1.25rem; display: flex; flex-direction: column; gap: 0.875rem; flex: 1; }
.plan h3 { font-size: 1.0625rem; font-weight: 650; color: var(--slate-900); }
.price { font-size: 1.75rem; font-weight: 600; color: var(--gray-900); letter-spacing: -0.02em; }
.cents { font-size: 0.8125rem; }
.usage { display: flex; align-items: center; gap: 0.375rem; font-size: 0.8125rem; color: var(--slate-600); }
.usage svg { color: var(--azul-principal); }
.usage b { font-weight: 600; }
.sep { height: 1px; background: var(--borda-separacao); }
.tight { gap: 0.625rem; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.mods { display: flex; flex-wrap: wrap; gap: 0.375rem; }
.plan-foot { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding: 0.75rem 1.25rem; border-top: 1px solid var(--borda-separacao); background: #fbfcfd; border-radius: 0 0 var(--radius-card) var(--radius-card); }
.warn-text { font-size: 0.75rem; color: var(--atencao-texto); font-weight: 500; }
.form { display: flex; flex-direction: column; gap: 1rem; }
.g12 { gap: 0.75rem; }
.g8 { gap: 0.5rem; }
.sub-label { font-size: 0.8125rem; font-weight: 500; color: var(--slate-500); }
.mod-row { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding: 0.625rem 0.75rem; border: 1px solid var(--borda-controle); border-radius: var(--radius-ui); font-size: 0.875rem; color: var(--slate-700); cursor: pointer; }
.del { color: var(--erro-texto); }
.spacer { flex: 1; }
@media (max-width: 720px) { .spacer { display: none; } .ad-grid-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
</style>
