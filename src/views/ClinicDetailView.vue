<template>
  <div class="ad-page clinic-detail-view">
    <RouterLink to="/clinics" class="back"><ArrowLeft :size="16" />Clínicas</RouterLink>

    <template v-if="store.loadingDetail">
      <section class="ad-card head"><SkeletonLoader width="56px" height="56px" radius="14px" /><div class="head-info"><SkeletonLoader width="260px" height="22px" /><SkeletonLoader width="360px" height="14px" /></div></section>
      <div class="ad-grid ad-grid-2-1"><SkeletonLoader height="320px" radius="14px" /><SkeletonLoader height="320px" radius="14px" /></div>
    </template>

    <template v-else-if="clinic">
      <section class="ad-card head">
        <div class="avatar-lg">
          <img v-if="clinic.logoUrl && !logoFailed" :src="clinic.logoUrl" alt="" @error="logoFailed = true" />
          <template v-else>{{ initials(clinic.name) }}</template>
        </div>
        <div class="head-info">
          <div class="ad-row title-row">
            <h1>{{ clinic.name }}</h1>
            <StatusBadge :variant="statusVariants[displaySubscriptionStatus] || 'neutral'" :label="statusLabels[displaySubscriptionStatus] || 'Sem assinatura'" />
            <StatusBadge v-if="clinic.overdue" variant="warning" :label="overdueLabel(clinic.overdue)" />
            <span class="ad-tag">{{ planLabel(clinic.plan) }}</span>
            <StatusBadge v-if="whatsappBadge" :variant="whatsappBadge.variant" :label="whatsappBadge.label" />
          </div>
          <span class="meta">
            <template v-if="clinic.acquisition?.registeredAt || clinic.createdAt">Cadastro em {{ dateBR(clinic.acquisition?.registeredAt || clinic.createdAt) }} · </template>
            <template v-if="clinic.acquisition?.campaign">via campanha <RouterLink :to="`/campaigns`">{{ campaignLabel(clinic.acquisition.campaign, clinic.acquisition.label) }}</RouterLink> · </template>
            ID <span class="ad-mono">{{ clinic._id }}</span>
          </span>
        </div>
      </section>

      <nav class="ad-tabs" aria-label="Navegação da clínica">
        <button v-for="t in tabs" :key="t.key" type="button" :class="{ 'is-active': activeTab === t.key }" :aria-current="activeTab === t.key ? 'page' : undefined" @click="activeTab = t.key"><component :is="t.icon" :size="16" />{{ t.label }}</button>
      </nav>

      <div v-if="activeTab === 'details'" class="ad-grid ad-grid-2-1">
        <div class="col">
          <article class="ad-card">
            <div class="ad-card-head"><h3>Informações principais</h3></div>
            <div class="ad-card-body">
              <dl class="ad-kv">
                <div><dt>Nome de marketing</dt><dd>{{ clinic.name || '—' }}</dd></div>
                <div><dt>Responsável</dt><dd>{{ clinic.responsibleName || 'Não informado' }}</dd></div>
                <div><dt>CNPJ</dt><dd class="ad-num">{{ clinic.cnpj || 'Não informado' }}</dd></div>
                <div><dt>Telefone</dt><dd class="ad-num">{{ clinic.owner?.phone || 'Não informado' }}</dd></div>
                <div><dt>Endereço</dt><dd>{{ addressLine || 'Não informado' }}</dd></div>
                <div><dt>Cidade / Estado</dt><dd>{{ cityLine || 'Não informado' }}</dd></div>
                <div><dt>Proprietário(a)</dt><dd>{{ [clinic.owner?.name, clinic.owner?.email].filter(Boolean).join(' · ') || 'Não informado' }}</dd></div>
              </dl>
            </div>
          </article>

          <article class="ad-card">
            <div class="ad-card-head"><div><h3>Equipe</h3><p>{{ clinic.staff?.length ? `${clinic.staff.length} ${clinic.staff.length === 1 ? 'pessoa' : 'pessoas'} na equipe` : 'Sem equipe cadastrada' }}</p></div></div>
            <ul v-if="clinic.staff?.length" class="ad-list">
              <li v-for="member in clinic.staff" :key="member._id">
                <span class="avatar-sm">{{ initials(member.name) }}</span>
                <div class="grow"><span class="t">{{ member.name }}</span><span class="s">{{ [member.role, member.email].filter(Boolean).join(' · ') }}</span></div>
              </li>
            </ul>
            <p v-else class="ad-card-body ad-muted">Nenhum funcionário cadastrado.</p>
          </article>
        </div>

        <div class="col">
          <article class="ad-card">
            <div class="ad-card-head"><div><h3>Assinatura</h3><p>Plano, pagamento e teste</p></div><AppButton size="sm" @click="activeTab = 'subscription'">Gerenciar</AppButton></div>
            <div class="ad-card-body">
              <dl class="ad-kv">
                <div><dt>Plano</dt><dd>{{ planLabel(clinic.plan) }}</dd></div>
                <div><dt>Status</dt><dd>{{ statusLabels[displaySubscriptionStatus] || 'Sem assinatura' }}</dd></div>
                <div><dt>Fim do teste</dt><dd class="ad-num">{{ clinic.trialEndsAt ? formatTrialEnd(clinic.trialEndsAt) : '—' }}</dd></div>
                <div><dt>Taxa de instalação</dt><dd>{{ feeWaived ? 'Dispensada' : clinic.installationFeeCharged ? 'Paga' : 'Pendente' }}</dd></div>
              </dl>
            </div>
          </article>
          <article class="ad-card">
            <div class="ad-card-head"><div><h3>WhatsApp</h3><p>Conexão do número da clínica</p></div><AppButton size="sm" @click="activeTab = 'whatsapp'">Ver detalhes</AppButton></div>
            <div class="ad-card-body">
              <SkeletonLoader v-if="whatsapp.loading.value" width="100%" height="72px" radius="10px" />
              <p v-else-if="whatsapp.error.value" class="ad-muted">{{ whatsapp.error.value }}</p>
              <p v-else-if="!whatsapp.data.value?.configured" class="ad-muted">A clínica ainda não conectou um número de WhatsApp.</p>
              <dl v-else class="ad-kv">
                <div><dt>Status</dt><dd><StatusBadge :variant="statusBadge(whatsappConnection.status).variant" :label="statusBadge(whatsappConnection.status).label" /></dd></div>
                <div><dt>Número</dt><dd class="ad-num">{{ formatPhone(whatsappConnection.phoneNumber) }}</dd></div>
                <div><dt>Conta</dt><dd>{{ whatsappConnection.accountName || 'Não informado' }}</dd></div>
                <div><dt>{{ whatsappConnection.status === 'ACTIVE' ? 'Conectado desde' : 'Última conexão' }}</dt><dd class="ad-num">{{ formatWhen(whatsappConnection.connectedAt) }}</dd></div>
                <div><dt>Última desconexão</dt><dd class="ad-num">{{ formatWhen(whatsappConnection.lastDisconnectedAt) }}</dd></div>
                <div><dt>Falhas (7 dias)</dt><dd class="ad-num">{{ whatsapp.data.value.messages.failed }}</dd></div>
              </dl>
            </div>
          </article>
          <article class="ad-card">
            <div class="ad-card-head"><div><h3>Horário de funcionamento</h3></div><Clock :size="16" class="ad-muted" /></div>
            <ul v-if="clinic.workingHours?.length" class="ad-list hours">
              <li v-for="day in clinic.workingHours" :key="day.day"><span class="grow t">{{ day.day }}</span><span v-if="day.isOpen" class="ad-num">{{ day.startTime }} – {{ day.endTime }}</span><span v-else class="ad-muted">Fechado</span></li>
            </ul>
            <p v-else class="ad-card-body ad-muted">Horário não configurado.</p>
          </article>
        </div>
      </div>

      <WhatsappClinicDetail v-else-if="activeTab === 'whatsapp'" :data="whatsapp.data.value" :loading="whatsapp.loading.value" :error="whatsapp.error.value" :show-clinic-link="false" @retry="whatsapp.load" />
      <StoragePanel v-else-if="activeTab === 'storage'" :clinic-id="String(clinic._id)" />
      <ClinicLiaPanel v-else-if="activeTab === 'lia' && canSeeAdminTabs" :clinic-id="String(clinic._id)" />
      <ClinicRetrospectivePanel v-else-if="activeTab === 'retrospective'" :clinic-id="String(clinic._id)" />

      <div v-else-if="activeTab === 'subscription'" class="ad-grid ad-grid-2">
        <article class="ad-card">
          <div class="ad-card-head"><div><h3>Plano e pagamento</h3><p>Plano da clínica e status administrativo</p></div></div>
          <div class="ad-card-body form">
            <div class="ad-field">
              <span class="ad-label">Plano da clínica</span>
              <div class="inline"><AppSelect v-model="selectedPlan" :options="planOptions" :disabled="loadingAction" class="sel" /><AppButton variant="primary" :disabled="loadingAction || selectedPlan === clinic.plan" :loading="loadingAction && selectedPlan !== clinic.plan" @click="handleSavePlan">Salvar plano</AppButton></div>
            </div>
            <div class="ad-field">
              <span class="ad-label">Status do pagamento</span>
              <div class="inline"><AppSelect v-model="selectedSubscriptionStatus" :options="subscriptionStatusOptions" :disabled="loadingAction" class="sel" /><AppButton variant="primary" :disabled="loadingAction || !hasSubscriptionStatusChange" @click="handleUpdateSubscriptionStatus">Salvar status</AppButton></div>
              <span class="ad-hint">Altera só o status administrativo; o Stripe não é cobrado.</span>
            </div>
            <div class="sep"></div>
            <div class="ad-between">
              <div><span class="ad-label">Taxa de instalação</span><p class="ad-hint">{{ feeWaived ? 'Taxa dispensada para esta clínica.' : clinic.installationFeeCharged ? 'Taxa já paga ou satisfeita.' : 'Taxa pendente para esta clínica.' }}</p></div>
              <input v-if="authStore.user?.role === 'super admin'" type="checkbox" role="switch" class="ad-switch" :checked="feeWaived" :aria-label="feeWaived ? 'Colocar taxa de instalação novamente' : 'Dispensar taxa de instalação'" :disabled="loadingAction || (clinic.installationFeeCharged && !feeWaived)" @change="(e) => { e.target.checked = feeWaived; handleInstallationFeeToggle() }" />
            </div>
            <p v-if="authStore.user?.role === 'super admin'" class="ad-hint">{{ feeWaived ? 'Desligue para cobrar a taxa no próximo checkout.' : clinic.installationFeeCharged ? 'A taxa paga não pode ser recolocada.' : 'Ligue para dispensar a taxa.' }}</p>
            <div class="sep"></div>
            <AppButton @click="openPlanModal"><Settings2 :size="16" />Configurações avançadas do plano</AppButton>
          </div>
        </article>

        <article class="ad-card">
          <div class="ad-card-head"><div><h3>Período de teste</h3><p>Até quando a clínica pode testar</p></div></div>
          <div class="ad-card-body form">
            <p class="ad-muted current">{{ clinic.trialEndsAt ? `Término atual: ${formatTrialEnd(clinic.trialEndsAt)}` : 'Nenhum término de teste definido.' }}</p>
            <template v-if="authStore.user?.role === 'super admin'">
              <div class="ad-row presets"><button v-for="days in [7, 14, 30]" :key="days" type="button" class="ad-chip" :disabled="loadingAction || !canEditTrial" @click="setTrialPreset(days)">+{{ days }} dias</button></div>
              <div class="ad-field">
                <label for="trial-end" class="ad-label">Fim do teste</label>
                <div class="inline"><input id="trial-end" v-model="selectedTrialEnd" class="ad-control" type="datetime-local" :disabled="loadingAction || !canEditTrial" :min="minimumTrialEnd" /><AppButton variant="primary" :disabled="loadingAction || !canEditTrial || !selectedTrialEnd || new Date(selectedTrialEnd).getTime() <= Date.now()" @click="handleSaveTrialEnd">Salvar teste</AppButton></div>
                <span class="ad-hint">A clínica pode usar o teste até este horário.</span>
              </div>
            </template>
            <div v-if="!canEditTrial" class="info-note"><Info :size="16" />Uma assinatura Stripe ativa ou vitalícia não pode voltar a ser teste.</div>
            <div v-else-if="authStore.user?.role !== 'super admin'" class="info-note"><Info :size="16" />Só super admins alteram o período de teste.</div>
          </div>
        </article>
      </div>
    </template>

    <section v-else class="ad-card">
      <AppEmptyState tone="error" :icon="AlertTriangle" title="Clínica não encontrada" text="Ela pode ter sido removida ou o link está incorreto.">
        <template #actions><AppButton to="/clinics">Voltar para clínicas</AppButton></template>
      </AppEmptyState>
    </section>

    <SideDrawer v-if="showPlanModal" size="md" title="Configurações do plano" subtitle="Personalize o plano e os limites desta clínica." @close="closePlanModal">
      <section class="drawer-section">
        <h4>Plano base</h4>
        <AppSelect v-model="selectedPlan" label="Plano" :options="planOptions" :disabled="loadingAction" />
      </section>
      <section class="drawer-section">
        <h4>Funcionalidades adicionais</h4>
        <p class="ad-hint">Ajustes desta clínica além do plano base.</p>
        <label v-for="(enabled, key) in overrides.modules" :key="key" class="override">
          <span><strong>{{ moduleLabels[key] || key }}</strong><small>Disponível para esta clínica</small></span>
          <input v-model="overrides.modules[key]" type="checkbox" role="switch" class="ad-switch" :disabled="loadingAction" />
        </label>
      </section>
      <section class="drawer-section">
        <h4>Limites adicionais</h4>
        <div class="ad-field">
          <label for="extra-doctors" class="ad-label">Profissionais extras</label>
          <input id="extra-doctors" v-model.number="overrides.limits.doctors" type="number" min="0" step="1" class="ad-control" :disabled="loadingAction" />
          <span class="ad-hint">Use zero para manter o limite padrão do plano.</span>
        </div>
      </section>
      <template #footer>
        <div class="drawer-foot">
          <AppButton @click="closePlanModal">Cancelar</AppButton>
          <AppButton variant="primary" :loading="loadingAction" @click="handleUpdatePlan">Salvar alterações</AppButton>
        </div>
      </template>
    </SideDrawer>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, computed, ref, watch } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { useClinicsStore } from '../stores/clinics.js'
import { useAuthStore } from '../stores/auth.js'
import SideDrawer from '../components/global/SideDrawer.vue'
import AppSelect from '../components/global/AppSelect.vue'
import StoragePanel from '../components/pages/storage/StoragePanel.vue'
import ClinicLiaPanel from '../components/pages/clinics/ClinicLiaPanel.vue'
import ClinicRetrospectivePanel from '../components/pages/clinics/ClinicRetrospectivePanel.vue'
import WhatsappClinicDetail from '../components/pages/whatsapp/WhatsappClinicDetail.vue'
import { useWhatsappClinic } from '../composables/useWhatsappClinic.js'
import { statusBadge, formatWhen, formatPhone } from '../utils/whatsappClinics.js'
import { campaignLabel } from '../utils/signupCampaigns.js'
import { overdueLabel } from '../utils/overdue.js'
import { ArrowLeft, Building2, AlertTriangle, CreditCard, Settings2, HardDrive, Sparkles, Gift, Info, Clock, Smartphone } from 'lucide-vue-next'
import StatusBadge from '../components/global/StatusBadge.vue'
import AppButton from '../components/global/AppButton.vue'
import AppEmptyState from '../components/global/AppEmptyState.vue'
import SkeletonLoader from '../components/global/SkeletonLoader.vue'

const store = useClinicsStore()
const authStore = useAuthStore()
const route = useRoute()

const clinic = computed(() => store.selectedClinic)
const displaySubscriptionStatus = computed(() => clinic.value?.isTrialAccount && new Date(clinic.value.trialEndsAt).getTime() > Date.now() ? 'trialing' : clinic.value?.subscriptionStatus)
const feeWaived = computed(() => Boolean(clinic.value?.installationFeeWaived || clinic.value?.installationFeeCanRestore))
const loadingAction = ref(false)
const canSeeAdminTabs = computed(() => ['super admin', 'admin'].includes(authStore.user?.role))
const activeTab = ref(['retrospective', 'whatsapp'].includes(route.query.tab) ? route.query.tab : ['storage', 'lia'].includes(route.query.tab) && canSeeAdminTabs.value ? route.query.tab : 'details')
const logoFailed = ref(false)
// WhatsApp da clínica: uma busca só alimenta o selo do topo, o cartão da visão geral e a aba.
const whatsapp = useWhatsappClinic(() => route.params.id)
const whatsappConnection = computed(() => whatsapp.data.value?.connection || {})
const whatsappBadge = computed(() => {
  if (whatsapp.loading.value || whatsapp.error.value || !whatsapp.data.value) return null
  const badge = statusBadge(whatsapp.data.value.configured ? whatsappConnection.value.status : null)
  return { variant: badge.variant, label: `WhatsApp · ${badge.label}` }
})
const selectedSubscriptionStatus = ref('')
const selectedTrialEnd = ref('')
const minimumTrialEnd = computed(() => toLocalDateTime(new Date()))
const canEditTrial = computed(() => Boolean(clinic.value && (!clinic.value.hasStripeSubscription || !['active', 'lifetime'].includes(clinic.value.subscriptionStatus))))

function toLocalDateTime(date) {
  const value = new Date(date)
  const offset = value.getTimezoneOffset() * 60000
  return new Date(value.getTime() - offset).toISOString().slice(0, 16)
}
function formatTrialEnd(date) {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(date))
}
function setTrialPreset(days) {
  const base = clinic.value?.trialEndsAt && new Date(clinic.value.trialEndsAt) > new Date() ? new Date(clinic.value.trialEndsAt) : new Date()
  base.setDate(base.getDate() + days)
  selectedTrialEnd.value = toLocalDateTime(base)
}
async function handleSaveTrialEnd() {
  const date = new Date(selectedTrialEnd.value)
  if (!canEditTrial.value || Number.isNaN(date.getTime()) || date <= new Date()) return
  if (!confirm(`Definir o fim do teste para ${formatTrialEnd(date)}?`)) return
  loadingAction.value = true
  try { await store.setTrialEnd(clinic.value._id, date.toISOString()) }
  finally { loadingAction.value = false }
}

// Estado do Modal de Edição de Plano
const showPlanModal = ref(false)
const selectedPlan = ref('')
const overrides = ref({
  modules: { workflows: false, finance: false, whatsapp: false, ai_reports: false },
  limits: { doctors: 0 }
})
const moduleLabels = { workflows: 'Fluxos de trabalho', finance: 'Financeiro', whatsapp: 'WhatsApp', ai_reports: 'Relatórios com IA' }

const planOptions = [
  { value: 'basic', label: 'Básico' },
  { value: 'premium', label: 'Premium' },
  { value: 'enterprise', label: 'Enterprise' },
  { value: 'enterprise_plus', label: 'Enterprise Plus' }
]

const statusLabels = {
  active: 'Ativo',
  past_due: 'Atrasado',
  canceled: 'Cancelado',
  incomplete: 'Incompleto',
  incomplete_expired: 'Expirado',
  trialing: 'Em Teste',
  unpaid: 'Não Pago',
  lifetime: 'Vitalício'
}

const subscriptionStatusOptions = [
  { value: 'active', label: 'Ativo / Pago' },
  { value: 'past_due', label: 'Atrasado' },
  { value: 'canceled', label: 'Cancelado' },
  { value: 'incomplete', label: 'Incompleto' },
  { value: 'incomplete_expired', label: 'Expirado' },
  { value: 'trialing', label: 'Em Teste' },
  { value: 'unpaid', label: 'Não Pago' },
  { value: 'lifetime', label: 'Vitalício' }
]

const statusVariants = { active: 'success', lifetime: 'success', past_due: 'warning', canceled: 'danger', unpaid: 'danger', trialing: 'violet', incomplete: 'neutral', incomplete_expired: 'neutral' }
const planLabel = (value) => planOptions.find((o) => o.value === value)?.label || value || 'Sem plano'
const initials = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?'
const dateBR = (v) => (v ? new Date(v).toLocaleDateString('pt-BR') : '')
const tabs = computed(() => [
  { key: 'details', label: 'Visão geral', icon: Building2 },
  { key: 'subscription', label: 'Assinatura', icon: CreditCard },
  { key: 'whatsapp', label: 'WhatsApp', icon: Smartphone },
  canSeeAdminTabs.value && { key: 'storage', label: 'Armazenamento', icon: HardDrive },
  canSeeAdminTabs.value && { key: 'lia', label: 'Lia', icon: Sparkles },
  { key: 'retrospective', label: 'Retrospectiva', icon: Gift },
].filter(Boolean))
const addressLine = computed(() => {
  const a = clinic.value?.address || {}
  return [a.street && `${a.street}, ${a.number || 'S/N'}`, a.district].filter(Boolean).join(' · ')
})
const cityLine = computed(() => {
  const a = clinic.value?.address || {}
  return [a.city && `${a.city}${a.state ? `, ${a.state}` : ''}`, a.cep].filter(Boolean).join(' · ')
})

const hasSubscriptionStatusChange = computed(() => {
  return Boolean(
    clinic.value
    && selectedSubscriptionStatus.value
    && selectedSubscriptionStatus.value !== clinic.value.subscriptionStatus
  )
})

watch(() => clinic.value?.subscriptionStatus, (newStatus) => {
  selectedSubscriptionStatus.value = newStatus || 'active'
}, { immediate: true })
watch(() => clinic.value?.plan, (newPlan) => { selectedPlan.value = newPlan || 'basic' }, { immediate: true })
watch(() => clinic.value?.logoUrl, () => { logoFailed.value = false })
watch(() => clinic.value?.trialEndsAt, value => { selectedTrialEnd.value = value ? toLocalDateTime(value) : '' }, { immediate: true })

async function handleSavePlan() {
  if (!clinic.value || selectedPlan.value === clinic.value.plan) return
  if (!confirm(`Alterar o plano da clínica para ${planOptions.find(option => option.value === selectedPlan.value)?.label || selectedPlan.value}?`)) return
  loadingAction.value = true
  try { await store.updateClinicPlan(clinic.value._id, selectedPlan.value) }
  finally { loadingAction.value = false }
}

async function handleInstallationFeeToggle() {
  if (!clinic.value || (clinic.value.installationFeeCharged && !feeWaived.value)) return
  const waived = !feeWaived.value
  if (!confirm(waived ? 'Retirar a taxa de instalação desta clínica?' : 'Colocar a taxa de instalação novamente para o próximo checkout?')) return
  loadingAction.value = true
  try { await store.setInstallationFeeWaived(clinic.value._id, waived) }
  finally { loadingAction.value = false }
}

async function handleUpdateSubscriptionStatus() {
  if (!hasSubscriptionStatusChange.value) return

  const statusLabel = statusLabels[selectedSubscriptionStatus.value] || selectedSubscriptionStatus.value
  if (!confirm(`Tem certeza que deseja alterar o status da assinatura para "${statusLabel}"?`)) return

  loadingAction.value = true
  await store.updateSubscriptionStatus(clinic.value._id, selectedSubscriptionStatus.value)
  loadingAction.value = false
}

async function handleSetLifetime() {
  if (!confirm('Tem certeza que deseja tornar esta assinatura vitalícia?')) return
  
  loadingAction.value = true
  await store.updateSubscriptionStatus(clinic.value._id, 'lifetime')
  loadingAction.value = false
}

async function handleRemoveLifetime() {
  if (!confirm('Tem certeza que deseja remover o status vitalício? O status voltará para "canceled".')) return
  
  loadingAction.value = true
  await store.updateSubscriptionStatus(clinic.value._id, 'canceled')
  loadingAction.value = false
}

function openPlanModal() {
  selectedPlan.value = clinic.value.plan || 'basic'
  
  // Init overrides based on clinic data or defaults
  if (clinic.value.planOverrides) {
     overrides.value.modules = { ...overrides.value.modules, ...(clinic.value.planOverrides.modules || {}) }
     overrides.value.limits = { ...overrides.value.limits, ...(clinic.value.planOverrides.limits || {}) }
  }
  
  showPlanModal.value = true
}

function closePlanModal() {
  showPlanModal.value = false
}

async function handleUpdatePlan() {
  if (!confirm(`Tem certeza que deseja salvar as alterações de plano e overrides?`)) return

  loadingAction.value = true
  
  // 1. Update Plan if changed
  if (selectedPlan.value && selectedPlan.value !== clinic.value.plan) {
      await store.updateClinicPlan(clinic.value._id, selectedPlan.value)
  }

  // 2. Update Overrides (We need a new store action for this)
  await store.updateClinicOverrides(clinic.value._id, overrides.value);

  closePlanModal()
  loadingAction.value = false
}

onMounted(() => {
  store.fetchClinicById(route.params.id)
})

onUnmounted(() => {
  store.clearSelectedClinic()
})
</script>

<style scoped>
.back { display: inline-flex; align-items: center; gap: 0.375rem; font-size: 0.84rem; font-weight: 500; color: var(--slate-500); text-decoration: none; width: fit-content; }
.back:hover { color: var(--azul-principal); }
.head { padding: 1.25rem; display: flex; flex-wrap: wrap; gap: 1rem; align-items: center; }
.avatar-lg { width: 56px; height: 56px; border-radius: var(--radius-card); background: var(--azul-100); color: var(--azul-principal); display: grid; place-items: center; font-size: 1.125rem; font-weight: 600; overflow: hidden; flex: none; }
.avatar-lg img { width: 100%; height: 100%; object-fit: cover; }
.head-info { flex: 1 1 280px; min-width: 0; display: flex; flex-direction: column; gap: 0.375rem; }
.title-row { flex-wrap: wrap; }
.head-info h1 { font-size: 1.375rem; font-weight: 650; color: var(--slate-900); }
.meta { font-size: 0.84rem; color: var(--slate-500); overflow-wrap: anywhere; }
.col { display: flex; flex-direction: column; gap: 1rem; min-width: 0; }
.avatar-sm { width: 28px; height: 28px; border-radius: 999px; background: var(--azul-100); color: var(--azul-principal); display: grid; place-items: center; font-size: 0.6875rem; font-weight: 600; flex: none; }
.grow { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.t { font-weight: 500; color: var(--slate-700); }
.s { font-size: 0.78rem; color: var(--slate-500); }
.hours > li { padding: 0.625rem 1.25rem; }
.form { display: flex; flex-direction: column; gap: 1rem; }
.inline { display: flex; gap: 0.5rem; align-items: center; }
.inline .sel, .inline .ad-control { flex: 1; min-width: 0; margin: 0; }
.inline .sel :deep(.form-group) { margin: 0; }
.sep { height: 1px; background: var(--borda-separacao); }
.current { font-size: 0.875rem; }
.presets { flex-wrap: wrap; }
.ad-chip:disabled { opacity: 0.5; cursor: not-allowed; }
.info-note { display: flex; gap: 0.5rem; align-items: flex-start; padding: 0.625rem 0.75rem; border-radius: var(--radius-md); background: var(--azul-50); border: 1px solid var(--azul-100); color: #1e3a8a; font-size: 0.78rem; }
.drawer-section { display: flex; flex-direction: column; gap: 0.625rem; }
.drawer-section h4 { font-size: 0.875rem; font-weight: 600; color: var(--slate-900); }
.override { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.75rem 0.875rem; border: 1px solid var(--borda-controle); border-radius: var(--radius-md); cursor: pointer; }
.override span { display: flex; flex-direction: column; gap: 2px; }
.override strong { font-size: 0.875rem; font-weight: 500; color: var(--slate-700); }
.override small { font-size: 0.75rem; color: var(--slate-500); }
.drawer-foot { display: flex; justify-content: flex-end; gap: 0.625rem; padding: 1rem 1.5rem; }
@media (max-width: 720px) {
  .inline { flex-direction: column; align-items: stretch; }
  .head-info h1 { font-size: 1.25rem; }
  .drawer-foot { padding: 0.875rem 1rem; }
  .drawer-foot > * { flex: 1; }
}
</style>
