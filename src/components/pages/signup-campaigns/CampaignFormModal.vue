<template>
  <AppModal :show="show" width="640px" :icon="Megaphone" :title="isEdit ? 'Editar campanha' : 'Nova campanha'" subtitle="Quem se cadastrar pelo link ganha os dias grátis definidos aqui." @close="emit('close')">

    <form id="campaign-form" class="campaign-form" novalidate @submit.prevent="submit">
      <FormInput
        v-model="form.name"
        label="Nome da campanha"
        name="name"
        placeholder="Posicionamento no Digital"
        :required="true"
        :error="errors.name"
        :disabled="saving"
        @update:model-value="clearError('name')"
      />

      <FormInput
        v-model="form.code"
        label="Código do link"
        name="code"
        placeholder="posicionamento-no-digital"
        :required="!isEdit"
        :disabled="isEdit || saving"
        :error="errors.code"
        :hint="isEdit ? 'O código não pode ser alterado depois de criado.' : `Link: ${campaignLink(form.code || 'codigo')}`"
        @update:model-value="onCodeInput"
      />

      <div class="date-row">
      <FormInput
        v-model="form.trialDays"
        label="Dias grátis"
        name="trialDays"
        type="number"
        min="1"
        max="90"
        :required="true"
        :error="errors.trialDays"
        :disabled="saving"
        hint="Cartão obrigatório."
        @update:model-value="clearError('trialDays')"
      />
        <FormInput
          v-model="form.startsAt"
          label="Início"
          name="startsAt"
          type="date"
          :error="errors.startsAt"
          :disabled="saving"
          hint="Vazio: começa já."
          @update:model-value="clearError('startsAt')"
        />
        <FormInput
          v-model="form.endsAt"
          label="Fim"
          name="endsAt"
          type="date"
          :error="errors.endsAt"
          :disabled="saving"
          hint="Vazio: sem prazo."
          @update:model-value="clearError('endsAt')"
        />
      </div>

      <label class="toggle-row"><span><b>Campanha ativa</b><small>Enquanto ativa, o link concede o benefício.</small></span><input v-model="form.active" type="checkbox" role="switch" class="ad-switch" :disabled="saving" /></label>

      <AppAlert v-if="generalError" tone="error">{{ generalError }}</AppAlert>
    </form>

    <template #footer>
      <AppButton :disabled="saving" @click="emit('close')">Cancelar</AppButton>
      <AppButton type="submit" form="campaign-form" variant="primary" :loading="saving">{{ isEdit ? 'Salvar alterações' : 'Criar campanha' }}</AppButton>
    </template>
  </AppModal>
</template>

<script setup>
import { Megaphone } from 'lucide-vue-next'
import AppAlert from '@/components/global/AppAlert.vue'
import AppButton from '@/components/global/AppButton.vue'
import { computed, reactive, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import AppModal from '../../global/AppModal.vue'
import FormInput from '../../global/FormInput.vue'
import {
  campaignLink,
  createCampaign,
  updateCampaign,
  toDateInput,
  startOfDayIso,
  endOfDayIso,
} from '../../../utils/signupCampaigns.js'

const props = defineProps({
  show: { type: Boolean, default: false },
  campaign: { type: Object, default: null },
})
const emit = defineEmits(['close', 'saved'])
const toast = useToast()

const isEdit = computed(() => Boolean(props.campaign?._id))
const saving = ref(false)
const generalError = ref('')
const codeTouched = ref(false)
const form = reactive({ name: '', code: '', trialDays: 30, startsAt: '', endsAt: '', active: true })
const errors = reactive({ name: '', code: '', trialDays: '', startsAt: '', endsAt: '' })

const slugify = (value) => String(value || '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/g, '')

function reset() {
  const c = props.campaign
  Object.assign(form, {
    name: c?.name || '',
    code: c?.code || '',
    trialDays: c?.trialDays ?? 30,
    startsAt: toDateInput(c?.startsAt),
    endsAt: toDateInput(c?.endsAt),
    active: c ? c.active !== false : true,
  })
  Object.keys(errors).forEach((key) => { errors[key] = '' })
  generalError.value = ''
  codeTouched.value = Boolean(c)
}

watch(() => props.show, (open) => { if (open) reset() }, { immediate: true })

// Sugere o código a partir do nome até o usuário editar o código.
watch(() => form.name, (name) => {
  if (!isEdit.value && !codeTouched.value) form.code = slugify(name)
})

function clearError(field) {
  errors[field] = ''
  generalError.value = ''
}

function onCodeInput() {
  codeTouched.value = true
  clearError('code')
}

function validate() {
  let ok = true
  if (!form.name.trim()) { errors.name = 'Informe o nome da campanha.'; ok = false }
  if (!isEdit.value && !/^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(form.code.trim())) {
    errors.code = 'Use até 40 letras minúsculas, números ou hífens, sem hífen no início ou no fim.'
    ok = false
  }
  const days = Number(form.trialDays)
  if (!Number.isInteger(days) || days < 1 || days > 90) { errors.trialDays = 'Informe de 1 a 90 dias.'; ok = false }
  if (form.startsAt && form.endsAt && form.endsAt < form.startsAt) { errors.endsAt = 'O fim deve ser depois do início.'; ok = false }
  return ok
}

async function submit() {
  generalError.value = ''
  if (!validate()) return
  saving.value = true
  const payload = {
    name: form.name.trim(),
    trialDays: Number(form.trialDays),
    startsAt: startOfDayIso(form.startsAt),
    endsAt: endOfDayIso(form.endsAt),
    active: Boolean(form.active),
  }
  try {
    const { data } = isEdit.value
      ? await updateCampaign(props.campaign._id, payload)
      : await createCampaign({ ...payload, code: form.code.trim() })
    toast.success(isEdit.value ? 'Campanha atualizada.' : 'Campanha criada.')
    emit('saved', data)
  } catch (error) {
    const fields = error.response?.data?.fields
    if (fields && Object.keys(fields).some((key) => key in errors)) {
      for (const [key, message] of Object.entries(fields)) if (key in errors) errors[key] = message
    } else {
      generalError.value = error.response?.data?.message || 'Não foi possível salvar a campanha. Tente novamente.'
    }
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.campaign-form { display: flex; flex-direction: column; gap: 0.25rem; }
.campaign-form :deep(.form-group) { margin-bottom: 0.75rem; }
.date-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.75rem; }
.toggle-row { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.75rem 0.875rem; border: 1px solid var(--borda-controle); border-radius: var(--radius-md); cursor: pointer; margin-bottom: 0.5rem; }
.toggle-row span { display: flex; flex-direction: column; gap: 2px; }
.toggle-row b { font-size: 0.875rem; font-weight: 600; color: var(--slate-700); }
.toggle-row small { font-size: 0.75rem; color: var(--slate-500); }
@media (max-width: 720px) { .date-row { grid-template-columns: 1fr; gap: 0; } }
</style>
