<template>
  <div class="broadcasts-view">
    <AppPageHeader title="Comunicados por e-mail" subtitle="Criação, prévia, disparo e acompanhamento dos comunicados oficiais." :icon="Megaphone" />

    <section class="panel" v-if="canOperate">
      <header class="panel-head">
        <h2 class="panel-title">Novo comunicado</h2>
        <p class="panel-subtitle">O comunicado sai no template oficial da plataforma, com o assunto "Título — Agenda Doutor".</p>
      </header>

      <form class="form-grid" @submit.prevent="handlePreview('review')">
        <div class="field">
          <label class="field-label" for="notice-nature">Natureza</label>
          <AppSelect v-model="form.nature" :options="natureOptions" />
          <p v-if="form.nature === 'promotional'" class="field-hint">
            Promocional alcança só quem aceitou receber novidades por e-mail. Operacional respeita a preferência "Comunicados da plataforma".
          </p>
        </div>

        <div class="field">
          <label class="field-label" for="notice-title">Título do comunicado</label>
          <FormInput v-model="form.title" name="notice-title" placeholder="Ex.: Novidades no Agenda Doutor: unidades de atendimento" :error="errors.title" />
        </div>

        <div class="field">
          <label class="field-label" for="notice-content">Conteúdo</label>
          <textarea
            id="notice-content"
            v-model="form.content"
            class="field-textarea"
            :class="{ 'has-error': !!errors.content }"
            rows="6"
            :maxlength="contentMax"
            placeholder="Escreva os parágrafos separados por linha em branco. Texto simples: links ficam no botão de ação."
          ></textarea>
          <p v-if="errors.content" class="field-error" role="alert">{{ errors.content }}</p>
          <p v-else class="field-hint">{{ remainingContent }} caracteres restantes.</p>
        </div>

        <fieldset class="field">
          <legend class="field-label">Botão de ação (opcional)</legend>
          <div class="cta-row">
            <FormInput v-model="form.ctaLabel" name="notice-cta-label" placeholder="Ex.: Ver novidades" :error="errors['cta.label']" />
            <FormInput v-model="form.ctaUrl" name="notice-cta-url" placeholder="https://app.agendadoutor.com/ajuda" :error="errors['cta.url']" />
          </div>
        </fieldset>

        <fieldset class="field">
          <legend class="field-label">Para quem</legend>
          <AppSelect v-model="form.audienceKind" :options="audienceOptions" />
          <p v-if="errors.audience" class="field-error" role="alert">{{ errors.audience }}</p>

          <div v-if="form.audienceKind === 'clinics'" class="selector-list">
            <div class="selector-toolbar">
              <SearchInput v-model="clinicFilter" placeholder="Buscar clínica" />
              <AppButton size="sm" variant="ghost" @click="selectAllClinics">Selecionar todas</AppButton>
              <AppButton size="sm" variant="ghost" @click="form.clinicIds = []">Limpar</AppButton>
            </div>
            <ul class="selector-options">
              <li v-for="clinic in filteredClinics" :key="clinic.id">
                <label class="selector-option">
                  <input type="checkbox" :value="clinic.id" v-model="form.clinicIds" />
                  <span class="selector-name">{{ clinic.name }}</span>
                  <span class="selector-meta">{{ clinic.users }} contas</span>
                </label>
              </li>
              <li v-if="!filteredClinics.length" class="selector-empty">Nenhuma clínica encontrada.</li>
            </ul>
          </div>

          <div v-if="form.audienceKind === 'roles'" class="role-chips">
            <label v-for="role in roleOptions" :key="role.value" class="role-chip" :class="{ 'is-on': form.roles.includes(role.value) }">
              <input type="checkbox" :value="role.value" v-model="form.roles" />
              {{ role.label }} <span class="role-count">({{ role.users }})</span>
            </label>
          </div>

          <div v-if="form.audienceKind === 'specific'" class="field">
            <label class="field-label" for="notice-emails">E-mails dos destinatários (um por linha)</label>
            <textarea
              id="notice-emails"
              v-model="form.emails"
              class="field-textarea"
              :class="{ 'has-error': !!errors['audience.emails'] }"
              rows="4"
              placeholder="nome@clinica.com.br"
            ></textarea>
            <p v-if="errors['audience.emails']" class="field-error" role="alert">{{ errors['audience.emails'] }}</p>
            <p v-else class="field-hint">Só contas existentes do Agenda Doutor recebem; endereços fora da base ficam de fora.</p>
          </div>
        </fieldset>

        <div class="form-actions">
          <AppButton variant="secondary" :loading="store.previewLoading" @click="handlePreview('preview')">
            <Eye :size="15" /> Prévia e contagem
          </AppButton>
          <AppButton variant="primary" type="submit" :disabled="!form.title || !form.content">
            <Send :size="15" /> Revisar envio
          </AppButton>
        </div>
      </form>
    </section>

    <section class="panel">
      <header class="panel-head">
        <h2 class="panel-title">Histórico</h2>
      </header>
      <AppDataTable
        :columns="historyColumns"
        :rows="store.broadcasts"
        row-key="id"
        :loading="store.loading"
        :pagination="store.pagination"
        clickable
        height="calc(100vh - 24rem)"
        empty-icon="Megaphone"
        empty-title="Nenhum comunicado enviado ainda"
        empty-text="Os disparos aparecem aqui com progresso, sucessos e falhas."
        @page-change="store.fetchBroadcasts($event)"
        @row-click="openDetail"
      >
        <template #cell-title="{ row: broadcast }">
          <div class="history-title">
            <span class="type-name">{{ broadcast.title }}</span>
            <span class="history-meta">{{ broadcast.audienceLabel }}</span>
          </div>
        </template>
        <template #cell-nature="{ row: broadcast }">
          <StatusBadge :variant="broadcast.nature === 'promotional' ? 'warning' : 'neutral'" :label="broadcast.natureLabel" />
        </template>
        <template #cell-status="{ row: broadcast }">
          <StatusBadge :variant="statusVariant(broadcast.status)" :label="statusLabel(broadcast.status)" />
        </template>
        <template #cell-progress="{ row: broadcast }">
          <div class="progress-cell">
            <div class="progress-bar" role="progressbar" :aria-valuenow="progressOf(broadcast)" aria-valuemin="0" aria-valuemax="100">
              <div class="progress-fill" :style="{ width: `${progressOf(broadcast)}%` }"></div>
            </div>
            <span class="progress-text">{{ broadcast.counts.sent }} enviados · {{ broadcast.counts.failed }} falhas · {{ broadcast.counts.skipped }} sem envio</span>
          </div>
        </template>
        <template #cell-createdBy="{ row: broadcast }">
          <span class="history-meta">{{ broadcast.createdBy?.name || '—' }}</span>
        </template>
        <template #cell-created="{ row: broadcast }">
          <span class="history-meta">{{ formatDate(broadcast.createdAt) }}</span>
        </template>
      </AppDataTable>
    </section>

    <AppModal :show="!!previewOpen" width="880px" @close="previewOpen = false">
      <template #title>Prévia do comunicado</template>
      <div v-if="store.previewLoading" class="preview-loading">Gerando prévia e contando destinatários...</div>
      <div v-else-if="store.preview" class="preview-body">
        <div class="audience-summary">
          <strong>{{ store.preview.audience.eligible }}</strong> destinatários elegíveis
          <span v-if="exclusionSummary" class="audience-exclusions">· {{ exclusionSummary }}</span>
        </div>
        <p class="preview-subject"><strong>Assunto:</strong> {{ store.preview.sample.subject }}</p>
        <iframe class="preview-frame" :srcdoc="store.preview.sample.html" title="Prévia do comunicado" sandbox="allow-same-origin"></iframe>
      </div>
      <template #footer>
        <AppButton variant="default" @click="previewOpen = false">Fechar</AppButton>
      </template>
    </AppModal>

    <AppModal :show="!!confirmOpen" width="520px" @close="confirmOpen = false">
      <template #title>Confirmar o disparo</template>
      <div class="confirm-body">
        <p>
          O comunicado <strong>{{ form.title }}</strong> será enviado por e-mail para
          <strong>{{ eligibleCount }} destinatários</strong> ({{ audienceKindLabel }}), de forma gradual e registrada.
        </p>
        <p v-if="exclusionSummary" class="confirm-exclusions">Ficam de fora por regra: {{ exclusionSummary }}.</p>
        <p class="confirm-warning">Depois de confirmado, o envio só pode ser pausado ou cancelado.</p>
        <p v-if="submitError" class="field-error" role="alert">{{ submitError }}</p>
      </div>
      <template #footer>
        <AppButton variant="default" @click="confirmOpen = false">Voltar</AppButton>
        <AppButton variant="primary" :loading="store.submitting" @click="handleConfirm">
            <Send :size="15" /> Confirmar e enviar
        </AppButton>
      </template>
    </AppModal>

    <AppModal :show="!!detailOpen" width="920px" @close="detailOpen = false">
      <template #title>{{ store.detail?.title || 'Comunicado' }}</template>
      <div v-if="store.detail" class="detail-body">
        <div class="detail-summary">
          <StatusBadge :variant="statusVariant(store.detail.status)" :label="statusLabel(store.detail.status)" />
          <StatusBadge :variant="store.detail.nature === 'promotional' ? 'warning' : 'neutral'" :label="store.detail.natureLabel" />
          <span class="history-meta">{{ store.detail.audienceLabel }}</span>
          <span class="history-meta">Iniciado {{ formatDate(store.detail.startedAt) }}</span>
        </div>
        <div class="detail-counts">
          <div class="count-card"><strong>{{ store.detail.counts.total }}</strong><span>Destinatários</span></div>
          <div class="count-card"><strong>{{ store.detail.counts.sent }}</strong><span>Enviados</span></div>
          <div class="count-card"><strong>{{ store.detail.counts.skipped }}</strong><span>Sem envio</span></div>
          <div class="count-card"><strong>{{ store.detail.counts.failed }}</strong><span>Falhas</span></div>
          <div v-if="store.detail.counts.canceled" class="count-card"><strong>{{ store.detail.counts.canceled }}</strong><span>Cancelados</span></div>
        </div>
        <div v-if="store.detail.exclusions && Object.keys(store.detail.exclusions).length" class="detail-exclusions">
          <span v-for="(count, reason) in store.detail.exclusions" :key="reason">{{ exclusionLabel(reason) }}: {{ count }}</span>
        </div>
        <div class="detail-filters">
          <AppSelect v-model="recipientStatus" :options="statusOptions" />
          <AppButton size="sm" variant="ghost" @click="refreshDetail">
            <RotateCw :size="14" /> Atualizar
          </AppButton>
        </div>
        <table class="recipients-table">
          <thead>
            <tr><th>Destinatário</th><th>Situação</th><th>Tentativas</th><th>Detalhe</th></tr>
          </thead>
          <tbody>
            <tr v-for="recipient in store.recipients?.items || []" :key="recipient._id">
              <td>{{ recipient.email }}</td>
              <td><StatusBadge :variant="recipientVariant(recipient.status)" :label="recipientLabel(recipient.status)" /></td>
              <td>{{ recipient.attempts }}</td>
              <td>{{ recipient.errorMessage || '—' }}</td>
            </tr>
            <tr v-if="!store.recipients?.items?.length && !store.recipientsLoading">
              <td colspan="4" class="recipients-empty">Nenhum destinatário neste filtro.</td>
            </tr>
          </tbody>
        </table>
        <div v-if="store.recipients?.pagination?.pages > 1" class="recipients-pagination">
          <AppButton size="sm" variant="ghost" :disabled="recipientPage <= 1" @click="changeRecipientPage(recipientPage - 1)">Anterior</AppButton>
          <span class="history-meta">Página {{ recipientPage }} de {{ store.recipients.pagination.pages }}</span>
          <AppButton size="sm" variant="ghost" :disabled="recipientPage >= store.recipients.pagination.pages" @click="changeRecipientPage(recipientPage + 1)">Próxima</AppButton>
        </div>
      </div>
      <template #footer>
        <div class="detail-actions">
          <AppButton v-if="store.detail?.status === 'running'" variant="warning" @click="handleControl('pause')">
            <Pause :size="15" /> Pausar
          </AppButton>
          <AppButton v-if="store.detail?.status === 'paused'" variant="primary" @click="handleControl('resume')">
            <Play :size="15" /> Retomar
          </AppButton>
          <AppButton v-if="['running', 'paused'].includes(store.detail?.status)" variant="dangerous" @click="handleControl('cancel')">
            <Square :size="15" /> Cancelar
          </AppButton>
        </div>
        <AppButton variant="default" @click="detailOpen = false">Fechar</AppButton>
      </template>
    </AppModal>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { Eye, Megaphone, Pause, Play, RotateCw, Send, Square } from 'lucide-vue-next'
import AppPageHeader from '../components/global/AppPageHeader.vue'
import AppDataTable from '../components/global/AppDataTable.vue'
import AppButton from '../components/global/AppButton.vue'
import AppModal from '../components/global/AppModal.vue'
import AppSelect from '../components/global/AppSelect.vue'
import SearchInput from '../components/global/SearchInput.vue'
import StatusBadge from '../components/global/StatusBadge.vue'
import FormInput from '../components/global/FormInput.vue'
import { useEmailBroadcastsStore } from '../stores/emailBroadcasts.js'
import { useAuthStore } from '../stores/auth.js'

const historyColumns = [
  { key: 'title', label: 'Comunicado', width: '260px' },
  { key: 'nature', label: 'Natureza', width: '120px' },
  { key: 'status', label: 'Situação', width: '130px' },
  { key: 'progress', label: 'Progresso' },
  { key: 'createdBy', label: 'Criado por', width: '150px' },
  { key: 'created', label: 'Quando', width: '140px' },
]

const store = useEmailBroadcastsStore()
const authStore = useAuthStore()
const toast = useToast()
const canOperate = computed(() => ['super admin', 'admin'].includes(authStore.user?.role))

const form = ref({ nature: 'operational', title: '', content: '', ctaLabel: '', ctaUrl: '', audienceKind: 'all', clinicIds: [], roles: [], emails: '' })
const errors = ref({})
const clinicFilter = ref('')
const previewOpen = ref(false)
const confirmOpen = ref(false)
const submitError = ref('')
const detailOpen = ref(false)
const recipientStatus = ref('')
const recipientPage = ref(1)

const contentMax = computed(() => store.config?.limits?.contentMaxLength || 4000)
const remainingContent = computed(() => contentMax.value - form.value.content.length)

const natureOptions = computed(() => (store.config.natures?.length ? store.config.natures : [{ value: 'operational', label: 'Operacional' }, { value: 'promotional', label: 'Promocional' }]))
const audienceOptions = computed(() => (store.config.audienceKinds?.length ? store.config.audienceKinds : [
  { value: 'all', label: 'Todos os usuários elegíveis' },
  { value: 'clinics', label: 'Clínicas selecionadas' },
  { value: 'roles', label: 'Grupos de usuários' },
  { value: 'specific', label: 'Destinatários específicos' },
]))
const roleOptions = computed(() => (store.config.roles || []).map(role => ({
  value: role,
  label: ({ owner: 'Donos', gerente: 'Gerentes', medico: 'Médicos', recepcionista: 'Recepção' })[role] || role,
  users: store.audience.roles?.find(entry => entry.role === role)?.users ?? 0,
})))
const filteredClinics = computed(() => {
  const list = store.audience.clinics || []
  const term = clinicFilter.value.trim().toLowerCase()
  return term ? list.filter(clinic => clinic.name.toLowerCase().includes(term)) : list
})
const audienceKindLabel = computed(() => audienceOptions.value.find(option => option.value === form.value.audienceKind)?.label || form.value.audienceKind)

const exclusionSummary = computed(() => {
  const entries = Object.entries(store.preview?.audience?.exclusions || {})
  if (!entries.length) return ''
  const labels = store.preview?.audience?.exclusionLabels || {}
  return entries.map(([reason, count]) => `${labels[reason] || reason} (${count})`).join(', ')
})
const eligibleCount = computed(() => store.preview?.audience?.eligible ?? 0)

const statusOptions = [
  { value: '', label: 'Todas as situações' },
  { value: 'pending', label: 'Pendentes' },
  { value: 'sent', label: 'Enviados' },
  { value: 'skipped', label: 'Sem envio' },
  { value: 'failed', label: 'Falhas' },
  { value: 'canceled', label: 'Cancelados' },
]

watch(recipientStatus, () => {
  recipientPage.value = 1
  if (detailOpen.value && store.detail) store.fetchRecipients(store.detail.id, recipientStatus.value, 1)
})

onMounted(async () => {
  await Promise.all([store.fetchConfig(), store.fetchAudience(), store.fetchBroadcasts(1)])
})

async function buildPayload() {
  const emails = form.value.emails.split(/\r?\n/).map(email => email.trim()).filter(Boolean)
  const payload = {
    nature: form.value.nature,
    title: form.value.title,
    content: form.value.content,
    audience: (() => {
      if (form.value.audienceKind === 'clinics') return { kind: 'clinics', clinicIds: form.value.clinicIds }
      if (form.value.audienceKind === 'roles') return { kind: 'roles', roles: form.value.roles }
      if (form.value.audienceKind === 'specific') return { kind: 'specific', emails }
      return { kind: 'all' }
    })(),
  }
  if (form.value.ctaLabel.trim() && form.value.ctaUrl.trim()) payload.cta = { label: form.value.ctaLabel.trim(), url: form.value.ctaUrl.trim() }
  return payload
}

function applyFieldErrors(fields) {
  errors.value = { ...(fields || {}) }
  if (fields?.audience) errors.value.audience = fields.audience
}

async function handlePreview(mode) {
  errors.value = {}
  const payload = await buildPayload()
  const result = await store.previewBroadcast(payload)
  if (!result.ok) {
    applyFieldErrors(result.fields)
    if (!result.fields) toast.error(result.message)
    return
  }
  if (mode === 'preview') {
    previewOpen.value = true
    return
  }
  submitError.value = ''
  confirmOpen.value = true
}

async function handleConfirm() {
  submitError.value = ''
  const payload = await buildPayload()
  const result = await store.createBroadcast(payload)
  if (!result.ok) {
    submitError.value = result.message
    applyFieldErrors(result.fields)
    if (!result.fields) return
  }
  confirmOpen.value = false
  previewOpen.value = false
  resetForm()
  await store.fetchBroadcasts(1)
}

function resetForm() {
  form.value = { nature: 'operational', title: '', content: '', ctaLabel: '', ctaUrl: '', audienceKind: 'all', clinicIds: [], roles: [], emails: '' }
  errors.value = {}
}

function selectAllClinics() {
  form.value.clinicIds = filteredClinics.value.map(clinic => clinic.id)
}

async function openDetail(broadcast) {
  detailOpen.value = true
  recipientPage.value = 1
  await store.fetchDetail(broadcast.id)
  await store.fetchRecipients(broadcast.id, recipientStatus.value, 1)
}

function refreshDetail() {
  if (!store.detail) return
  store.fetchDetail(store.detail.id)
  store.fetchRecipients(store.detail.id, recipientStatus.value, recipientPage.value)
}

async function changeRecipientPage(page) {
  recipientPage.value = page
  await store.fetchRecipients(store.detail.id, recipientStatus.value, page)
}

async function handleControl(action) {
  if (!store.detail) return
  const result = await store.control(store.detail.id, action)
  if (result.ok) {
    await store.fetchRecipients(store.detail.id, recipientStatus.value, recipientPage.value)
    await store.fetchBroadcasts(store.pagination.page)
  }
}

function progressOf(broadcast) {
  const done = broadcast.counts.sent + broadcast.counts.failed + broadcast.counts.skipped + (broadcast.counts.canceled || 0)
  if (!broadcast.counts.total) return 100
  return Math.min(100, Math.round((done / broadcast.counts.total) * 100))
}

function statusVariant(status) {
  return { running: 'success', paused: 'warning', completed: 'neutral', canceled: 'danger' }[status] || 'neutral'
}
function statusLabel(status) {
  return { running: 'Em envio', paused: 'Pausado', completed: 'Concluído', canceled: 'Cancelado' }[status] || status
}
function recipientVariant(status) {
  return { sent: 'success', failed: 'danger', skipped: 'warning', canceled: 'neutral', pending: 'neutral', sending: 'success' }[status] || 'neutral'
}
function recipientLabel(status) {
  return { sent: 'Enviado', failed: 'Falhou', skipped: 'Sem envio', canceled: 'Cancelado', pending: 'Pendente', sending: 'Enviando' }[status] || status
}
function exclusionLabel(reason) {
  return store.preview?.audience?.exclusionLabels?.[reason] || reason
}
function formatDate(value) {
  try {
    return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value))
  } catch {
    return '—'
  }
}
</script>

<style scoped>
.broadcasts-view {
  padding: 1.5rem 2rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.panel {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 14px;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.panel-head {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.panel-title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
  color: #111827;
}

.panel-subtitle {
  margin: 0;
  font-size: 0.82rem;
  color: #6b7280;
}

.form-grid {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  border: 0;
  margin: 0;
  padding: 0;
}

.field-label {
  font-size: 0.78rem;
  font-weight: 600;
  color: #374151;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.field-textarea {
  width: 100%;
  min-height: 120px;
  resize: vertical;
  border: 1px solid #d1d5db;
  border-radius: 10px;
  padding: 10px 12px;
  font: inherit;
  font-size: 0.88rem;
  color: #111827;
  background: #ffffff;
}

.field-textarea:focus {
  outline: 2px solid #3b82f6;
  outline-offset: -1px;
}

.field-textarea.has-error {
  border-color: #ef4444;
}

.field-hint {
  margin: 0;
  font-size: 0.75rem;
  color: #6b7280;
}

.field-error {
  margin: 0;
  font-size: 0.75rem;
  color: #dc2626;
}

.cta-row {
  display: grid;
  grid-template-columns: 200px 1fr;
  gap: 10px;
}

.selector-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 10px;
}

.selector-toolbar {
  display: flex;
  gap: 8px;
  align-items: center;
}

.selector-options {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 220px;
  overflow: auto;
  display: flex;
  flex-direction: column;
}

.selector-option {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 4px;
  font-size: 0.85rem;
  color: #111827;
  cursor: pointer;
}

.selector-option:hover {
  background: #f9fafb;
}

.selector-name {
  flex: 1;
}

.selector-meta {
  font-size: 0.72rem;
  color: #6b7280;
}

.selector-empty {
  padding: 10px 4px;
  font-size: 0.82rem;
  color: #6b7280;
}

.role-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}

.role-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid #d1d5db;
  border-radius: 999px;
  padding: 6px 14px;
  font-size: 0.82rem;
  color: #374151;
  cursor: pointer;
}

.role-chip.is-on {
  border-color: transparent;
  background: #eef2ff;
  color: #1d4ed8;
  font-weight: 600;
}

.role-chip input {
  accent-color: #3b82f6;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.history-title {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.history-meta {
  font-size: 0.75rem;
  color: #6b7280;
}

.progress-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.progress-bar {
  height: 6px;
  border-radius: 999px;
  background: #f1f5f9;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(180deg, #5b8bf7, #0057ff);
  border-radius: 999px;
}

.progress-text {
  font-size: 0.72rem;
  color: #6b7280;
}

.preview-loading {
  padding: 3rem 0;
  text-align: center;
  color: #6b7280;
}

.preview-body,
.confirm-body,
.detail-body {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.audience-summary {
  font-size: 0.9rem;
  color: #111827;
}

.audience-exclusions {
  color: #6b7280;
  font-size: 0.8rem;
}

.preview-subject {
  margin: 0;
  font-size: 0.9rem;
  color: #111827;
}

.preview-frame {
  width: 100%;
  height: 55vh;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  background: #f6f8fb;
}

.confirm-exclusions {
  margin: 0;
  font-size: 0.8rem;
  color: #6b7280;
}

.confirm-warning {
  margin: 0;
  font-size: 0.82rem;
  color: #92400e;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 10px;
  padding: 10px 12px;
}

.detail-summary {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.detail-counts {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.count-card {
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 10px 16px;
  display: flex;
  flex-direction: column;
  min-width: 110px;
}

.count-card strong {
  font-size: 1.1rem;
  color: #111827;
}

.count-card span {
  font-size: 0.72rem;
  color: #6b7280;
}

.detail-exclusions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 0.75rem;
  color: #6b7280;
}

.detail-filters {
  display: flex;
  align-items: center;
  gap: 10px;
}

.recipients-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.82rem;
}

.recipients-table th {
  text-align: left;
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #6b7280;
  border-bottom: 1px solid #e5e7eb;
  padding: 8px 6px;
}

.recipients-table td {
  border-bottom: 1px solid #f3f4f6;
  padding: 8px 6px;
  color: #111827;
}

.recipients-empty {
  text-align: center;
  color: #6b7280;
  padding: 18px 6px;
}

.recipients-pagination {
  display: flex;
  align-items: center;
  gap: 12px;
  justify-content: center;
}

.detail-actions {
  display: flex;
  gap: 8px;
}

@media (max-width: 1024px) {
  .broadcasts-view {
    padding: 1rem;
  }

  .cta-row {
    grid-template-columns: 1fr;
  }
}
</style>
