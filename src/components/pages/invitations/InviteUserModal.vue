<template>
  <AppModal :show="show" width="520px" :icon="UserPlus" title="Convidar novo usuário" subtitle="Geramos um link de registro com o plano e o teste escolhidos." @close="$emit('close')">
    <form id="invite-form" class="invite-form" novalidate @submit.prevent="handleSubmit">
      <AppAlert v-if="errorCount" tone="error">Corrija {{ errorCount === 1 ? 'o campo destacado' : `os ${errorCount} campos destacados` }} para gerar o convite.</AppAlert>
      <FormInput v-model="form.name" label="Nome do proprietário" placeholder="Nome completo" :error="errors.name" required />
      <FormInput v-model="form.email" label="E-mail do proprietário" type="email" placeholder="nome@dominio.com.br" :error="errors.email" required />
      <PhoneInputWithDDI v-model="form.phone" v-model:countryCode="form.ddi" label="Telefone com WhatsApp" :error="errors.phone" required />
      <div class="two">
        <StyledSelect v-model="form.plan" label="Plano" :options="planOptions" />
        <StyledSelect v-model="form.trialDays" label="Período de teste" :options="trialOptions" />
      </div>
      <fieldset class="card-terms">
        <legend>Cartão de crédito</legend>
        <label class="radio-row"><input v-model="form.cardRequired" type="radio" :value="true" name="cardRequired" /><span><b>Precisa cadastrar um cartão</b><small>O teste (se houver) começa no checkout, com o cartão cadastrado. A cobrança só ocorre depois do teste.</small></span></label>
        <label class="radio-row"><input v-model="form.cardRequired" type="radio" :value="false" name="cardRequired" /><span><b>Pode aceitar o convite e utilizar o serviço sem cadastrar um cartão</b><small>Exige dias de teste. Ao fim do teste a clínica precisa assinar para continuar.</small></span></label>
        <p v-if="errors.terms" class="ad-field-error">{{ errors.terms }}</p>
      </fieldset>
      <label class="toggle-row"><span><b>Dispensar taxa de instalação</b><small>A clínica não paga a taxa no primeiro checkout.</small></span><input v-model="form.setupFeeWaived" type="checkbox" role="switch" class="ad-switch" /></label>
      <label class="toggle-row"><span><b>Enviar mensagem de boas-vindas</b><small>Mandamos o link pelo WhatsApp informado.</small></span><input v-model="form.sendWelcomeMessage" type="checkbox" role="switch" class="ad-switch" /></label>
    </form>
    <template #footer>
      <AppButton @click="$emit('close')">Cancelar</AppButton>
      <AppButton variant="primary" type="submit" form="invite-form" :loading="store.loadingCreate"><Link2 :size="16" />Gerar convite</AppButton>
    </template>
  </AppModal>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { Link2, UserPlus } from 'lucide-vue-next'
import { useInvitationsStore } from '../../../stores/invitations.js'
import AppModal from '../../global/AppModal.vue'
import AppAlert from '../../global/AppAlert.vue'
import AppButton from '../../global/AppButton.vue'
import FormInput from '../../global/FormInput.vue'
import StyledSelect from '../../global/StyledSelect.vue'
import PhoneInputWithDDI from '../../global/PhoneInputWithDDI.vue'
import { validateInviteTerms } from '../../../utils/billing.js'

defineProps({ show: Boolean })
const emit = defineEmits(['close', 'success'])
const store = useInvitationsStore()

const blank = () => ({ name: '', email: '', phone: '', ddi: '55', plan: 'basic', trialDays: 0, cardRequired: true, setupFeeWaived: false, sendWelcomeMessage: false })
const form = reactive(blank())
const errors = reactive({ name: '', email: '', phone: '', terms: '' })
const errorCount = computed(() => Object.values(errors).filter(Boolean).length)

const planOptions = ref([
  { value: 'basic', label: 'Basic' },
  { value: 'premium', label: 'Premium' },
  { value: 'enterprise', label: 'Enterprise' },
  { value: 'enterprise_plus', label: 'Enterprise Plus' },
])
const trialOptions = ref([
  { value: 0, label: 'Sem teste' },
  { value: 2, label: '2 dias grátis' },
  { value: 7, label: '7 dias grátis' },
  { value: 14, label: '14 dias grátis' },
  { value: 30, label: '30 dias grátis' },
])

function validate() {
  const digits = form.phone.replace(/\D/g, '')
  errors.name = form.name.trim().length < 3 ? 'Informe o nome completo do proprietário.' : ''
  errors.email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim()) ? '' : 'Informe um e-mail válido, ex.: nome@dominio.com.br'
  errors.phone = form.ddi === '55' ? (digits.length < 10 || digits.length > 11 ? 'O número deve ter DDD e 8 ou 9 dígitos.' : '') : (digits.length < 6 ? 'Informe o telefone completo.' : '')
  const terms = validateInviteTerms({ trialDays: form.trialDays, cardRequired: form.cardRequired })
  errors.terms = terms.ok ? '' : terms.error
  return !errorCount.value
}

async function handleSubmit() {
  if (!validate()) return
  const fullPhone = `${form.ddi}${form.phone.replace(/\D/g, '')}`
  const invitation = await store.createInvitation(form.name.trim(), form.email.trim(), fullPhone, form.plan, form.sendWelcomeMessage, form.trialDays, form.setupFeeWaived, form.cardRequired)
  if (invitation) {
    emit('success', { ...invitation, plan: invitation.plan || form.plan, trialDays: invitation.trialDays ?? form.trialDays, cardRequired: invitation.cardRequired ?? form.cardRequired, phone: invitation.phone || fullPhone, name: invitation.name || form.name })
    emit('close')
    Object.assign(form, blank())
  }
}
</script>

<style scoped>
.invite-form { display: flex; flex-direction: column; gap: 0.25rem; }
.invite-form :deep(.form-group) { margin-bottom: 0.75rem; }
.card-terms { border: 1px solid var(--borda-controle); border-radius: var(--radius-md); padding: 0.5rem 0.875rem 0.25rem; margin: 0 0 0.5rem; }
.card-terms legend { font-size: 0.8125rem; font-weight: 600; color: var(--slate-600); padding: 0 0.25rem; }
.radio-row { display: flex; gap: 0.625rem; align-items: flex-start; padding: 0.5rem 0; cursor: pointer; }
.radio-row span { display: flex; flex-direction: column; gap: 2px; }
.radio-row b { font-size: 0.875rem; font-weight: 600; color: var(--slate-700); }
.radio-row small { font-size: 0.75rem; color: var(--slate-500); }
.two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }
.toggle-row { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.75rem 0.875rem; border: 1px solid var(--borda-controle); border-radius: var(--radius-md); cursor: pointer; margin-bottom: 0.5rem; }
.toggle-row span { display: flex; flex-direction: column; gap: 2px; }
.toggle-row b { font-size: 0.875rem; font-weight: 600; color: var(--slate-700); }
.toggle-row small { font-size: 0.75rem; color: var(--slate-500); }
@media (max-width: 720px) { .two { grid-template-columns: 1fr; gap: 0; } }
</style>
