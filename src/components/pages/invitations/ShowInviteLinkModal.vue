<template>
  <AppModal :show="show" width="560px" :icon="CircleCheck" tone="success" title="Link de registro gerado" :subtitle="invitation ? `Envie para ${invitation.name || invitation.email}. O link é de uso único e vale por ${formatRelativeDate(invitation.expiresAt)}.` : ''" @close="$emit('close')">
    <template v-if="invitation">
      <div class="ad-field">
        <label for="invite-link" class="ad-label">Link de registro</label>
        <div class="link-box">
          <Link2 :size="16" class="ad-muted" />
          <input id="invite-link" :value="registrationLink" readonly class="ad-mono" @focus="$event.target.select()" />
          <AppButton size="sm" variant="primary" @click="copy(registrationLink)"><Check v-if="copied" :size="14" /><Copy v-else :size="14" />{{ copied ? 'Copiado' : 'Copiar' }}</AppButton>
        </div>
        <span v-if="copied" class="ok-hint"><Check :size="14" />Link copiado para a área de transferência.</span>
      </div>
      <dl class="ad-kv facts">
        <div v-if="invitation.plan"><dt>Plano</dt><dd>{{ PLAN_LABELS[invitation.plan] || invitation.plan }}</dd></div>
        <div v-if="invitation.cardRequired != null"><dt>Cartão</dt><dd>{{ invitation.cardRequired ? 'Precisa cadastrar um cartão' : 'Pode usar sem cartão' }}</dd></div>
        <div v-if="invitation.trialDays != null"><dt>Teste</dt><dd>{{ invitation.trialDays ? `${invitation.trialDays} dias grátis` : 'Sem teste' }}</dd></div>
        <div><dt>E-mail</dt><dd>{{ invitation.email }}</dd></div>
        <div><dt>Expira em</dt><dd class="ad-num">{{ new Date(invitation.expiresAt).toLocaleDateString('pt-BR') }}</dd></div>
      </dl>
    </template>
    <template #footer>
      <a v-if="whatsappUrl" :href="whatsappUrl" target="_blank" rel="noopener" class="ad-btn"><MessageSquare :size="16" />Enviar por WhatsApp</a>
      <AppButton variant="primary" @click="$emit('close')">Concluir</AppButton>
    </template>
  </AppModal>
</template>

<script setup>
import { computed } from 'vue'
import { Check, CircleCheck, Copy, Link2, MessageSquare } from 'lucide-vue-next'
import { useClipboard } from '../../../composables/useClipboard.js'
import AppModal from '../../global/AppModal.vue'
import AppButton from '../../global/AppButton.vue'

const props = defineProps({ show: Boolean, invitation: { type: Object, default: null } })
defineEmits(['close'])
const { copied, copy } = useClipboard()
const PLAN_LABELS = { basic: 'Basic', premium: 'Premium', enterprise: 'Enterprise', enterprise_plus: 'Enterprise Plus' }

const registrationLink = computed(() => (props.invitation ? `https://agendadoutor.com/r/${props.invitation.token}` : ''))
// Abre o WhatsApp com a mensagem pronta (só quando o convite tem telefone).
const whatsappUrl = computed(() => {
  const phone = String(props.invitation?.phone || '').replace(/\D/g, '')
  if (!phone) return ''
  const text = `Olá${props.invitation.name ? `, ${props.invitation.name.split(' ')[0]}` : ''}! Este é o seu link para criar a conta no Agenda Doutor: ${registrationLink.value}`
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
})

const formatRelativeDate = (dateString) => {
  const days = Math.ceil((new Date(dateString).getTime() - Date.now()) / 86400000)
  if (days > 1) return `${days} dias`
  if (days === 1) return '1 dia'
  return 'menos de 1 dia'
}
</script>

<style scoped>
.link-box { display: flex; align-items: center; gap: 0.5rem; min-height: 42px; padding: 0 4px 0 0.75rem; border: 1px solid var(--borda-controle); border-radius: var(--radius-md); background: var(--cinza-claro); }
.link-box input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--slate-700); }
.ok-hint { display: inline-flex; align-items: center; gap: 0.375rem; font-size: 0.75rem; color: var(--sucesso-texto); }
.facts { background: var(--slate-50); border-radius: var(--radius-md); padding: 0.875rem; }
</style>
