<template>
  <div class="emails-view">
    <AppPageHeader title="E-mails" subtitle="Tipos de e-mail da plataforma, finalidades e estado global." :icon="Mail" />

    <AppDataTable
      :columns="columns"
      :rows="emailsStore.catalog"
      row-key="type"
      :loading="emailsStore.loading"
      :skeleton-rows="5"
      height="calc(100vh - 14rem)"
      empty-icon="Mail"
      empty-title="Nenhum tipo de e-mail cadastrado"
      empty-text="Assim que a plataforma registrar templates, eles aparecem aqui."
    >
      <template #cell-label="{ row: entry }">
        <div class="type-cell">
          <span class="type-name">{{ entry.label }}</span>
          <span class="type-id">{{ entry.type }}</span>
        </div>
      </template>

      <template #cell-description="{ row: entry }">
        <div class="description-cell">
          <p class="type-description">{{ entry.description }}</p>
          <p class="type-purpose"><strong>Finalidade:</strong> {{ entry.purpose }}</p>
        </div>
      </template>

      <template #cell-category="{ row: entry }">
        <StatusBadge variant="neutral" :label="entry.categoryLabel" />
      </template>

      <template #cell-config="{ row: entry }">
        <StatusBadge v-if="entry.mandatory" variant="warning" label="Obrigatório" />
        <StatusBadge v-else-if="entry.future" variant="neutral" label="Em preparo" />
        <StatusBadge v-else variant="success" label="Configurável" />
      </template>

      <template #cell-enabled="{ row: entry }">
        <div class="state-cell">
          <StatusBadge :variant="entry.enabled ? 'success' : 'danger'" :label="entry.enabled ? 'Ativado' : 'Desativado'" />
          <span v-if="entry.updatedAt" class="state-meta">em {{ formatDate(entry.updatedAt) }}</span>
        </div>
      </template>

      <template #cell-actions="{ row: entry }">
        <div class="actions-cell">
          <AppButton size="sm" variant="secondary" @click="openPreview(entry)">
            <Eye :size="15" /> Prévia
          </AppButton>
          <AppButton
            v-if="emailsStore.canOperate && !entry.mandatory && !entry.future"
            size="sm"
            :variant="entry.enabled ? 'dangerous' : 'primary'"
            :loading="emailsStore.toggling === entry.type"
            @click="handleToggle(entry)"
          >
            {{ entry.enabled ? 'Desativar' : 'Ativar' }}
          </AppButton>
          <AppButton size="sm" variant="ghost" @click="openTest(entry)">
            <Send :size="15" /> Teste
          </AppButton>
        </div>
      </template>
    </AppDataTable>

    <AppModal :show="!!previewOpen" width="860px" @close="previewOpen = false">
      <template #title>Prévia do e-mail</template>
      <div v-if="emailsStore.previewLoading" class="preview-loading">Gerando prévia...</div>
      <div v-else-if="emailsStore.preview" class="preview-body">
        <p class="preview-subject"><strong>Assunto:</strong> {{ emailsStore.preview.subject }}</p>
        <iframe
          class="preview-frame"
          :srcdoc="emailsStore.preview.html"
          title="Prévia do template"
          sandbox="allow-same-origin"
        ></iframe>
        <details class="preview-text">
          <summary>Versão em texto simples</summary>
          <pre>{{ emailsStore.preview.text }}</pre>
        </details>
      </div>
      <template #footer>
        <AppButton variant="default" @click="previewOpen = false">Fechar</AppButton>
      </template>
    </AppModal>

    <AppModal :show="!!testOpen" width="480px" @close="testOpen = false">
      <template #title>Enviar e-mail de teste</template>
      <div class="test-body">
        <p class="test-hint">
          O teste sai com dados de exemplo para o tipo
          <strong>{{ testEntry?.label }}</strong>. Só pode ir para o seu e-mail do
          painel ou para um endereço da lista de testes (EMAIL_TEST_RECIPIENTS).
        </p>
        <FormInput
          v-model="testRecipient"
          name="test-recipient"
          label="Endereço de destino"
          placeholder="voce@agendadoutor.com"
          :error="testError"
        />
      </div>
      <template #footer>
        <AppButton variant="default" @click="testOpen = false">Cancelar</AppButton>
        <AppButton variant="primary" :loading="emailsStore.testSending" @click="handleTestSend">
          <Send :size="15" /> Enviar teste
        </AppButton>
      </template>
    </AppModal>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Mail, Eye, Send } from 'lucide-vue-next'
import AppPageHeader from '../components/global/AppPageHeader.vue'
import AppDataTable from '../components/global/AppDataTable.vue'
import AppButton from '../components/global/AppButton.vue'
import AppModal from '../components/global/AppModal.vue'
import StatusBadge from '../components/global/StatusBadge.vue'
import FormInput from '../components/global/FormInput.vue'
import { useEmailsStore } from '../stores/emails.js'
import { useAuthStore } from '../stores/auth.js'

const columns = [
  { key: 'label', label: 'Tipo de e-mail', width: '180px' },
  { key: 'description', label: 'Descrição e finalidade' },
  { key: 'category', label: 'Categoria', width: '140px' },
  { key: 'config', label: 'Configuração', width: '130px' },
  { key: 'enabled', label: 'Estado global', width: '150px' },
  { key: 'actions', label: 'Ações', width: '250px', align: 'right' },
]

const emailsStore = useEmailsStore()
const authStore = useAuthStore()
const toast = useToast()

const previewOpen = ref(false)
const testOpen = ref(false)
const testEntry = ref(null)
const testRecipient = ref('')
const testError = ref('')

onMounted(async () => {
  await emailsStore.fetchCatalog()
  testRecipient.value = authStore.user?.email || ''
})

function openPreview(entry) {
  previewOpen.value = true
  emailsStore.fetchPreview(entry.type)
}

function openTest(entry) {
  testEntry.value = entry
  testError.value = ''
  testRecipient.value = authStore.user?.email || ''
  testOpen.value = true
}

async function handleToggle(entry) {
  emailsStore.toggleType(entry.type, !entry.enabled)
}

async function handleTestSend() {
  testError.value = ''
  const result = await emailsStore.sendTest(testEntry.value.type, testRecipient.value)
  if (result.fieldError) {
    testError.value = result.fieldError
    return
  }
  if (result.ok) testOpen.value = false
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
.emails-view {
  padding: 1.5rem 2rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.type-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.type-name {
  font-weight: 600;
  color: #111827;
  font-size: 0.875rem;
}

.type-id {
  font-family: 'DM Mono', Consolas, monospace;
  font-size: 0.72rem;
  color: #6b7280;
}

.description-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.type-description {
  margin: 0;
  font-size: 0.85rem;
  color: #374151;
  line-height: 1.45;
}

.type-purpose {
  margin: 0;
  font-size: 0.78rem;
  color: #6b7280;
  line-height: 1.45;
}

.state-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: flex-start;
}

.state-meta {
  font-size: 0.72rem;
  color: #9ca3af;
}

.actions-cell {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.preview-loading {
  padding: 3rem 0;
  text-align: center;
  color: #6b7280;
}

.preview-body {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.preview-subject {
  margin: 0;
  font-size: 0.9rem;
  color: #111827;
}

.preview-frame {
  width: 100%;
  height: 60vh;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  background: #f6f8fb;
}

.preview-text summary {
  cursor: pointer;
  font-size: 0.82rem;
  color: #6b7280;
}

.preview-text pre {
  max-height: 220px;
  overflow: auto;
  font-size: 0.75rem;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 10px;
  white-space: pre-wrap;
}

.test-body {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.test-hint {
  margin: 0;
  font-size: 0.85rem;
  color: #6b7280;
  line-height: 1.5;
}

@media (max-width: 1024px) {
  .emails-view {
    padding: 1rem;
  }
}
</style>
