<template>
  <AppModal :show="Boolean(campaign)" width="480px" :icon="Trash2" tone="danger" title="Excluir campanha?" subtitle="O link para de conceder o benefício. Essa ação não pode ser desfeita." @close="emit('close')">

    <div v-if="campaign" class="delete-body">
      <p>
        Excluir <strong>{{ campaign.name }}</strong>? O link
        <code>{{ campaignLink(campaign.code) }}</code> deixa de dar os dias grátis e a campanha sai do painel.
      </p>
      <p>
        Os {{ campaign.stats?.registrations || 0 }} cadastros já feitos e a origem das clínicas continuam
        salvos e aparecem nos filtros de Clínicas e Usuários. O código fica reservado e não pode ser reutilizado.
      </p>
      <AppAlert v-if="errorMessage" tone="error">{{ errorMessage }}</AppAlert>
    </div>

    <template #footer>
      <AppButton :disabled="deleting" @click="emit('close')">Cancelar</AppButton>
      <AppButton variant="dangerous" :loading="deleting" @click="confirm">Excluir campanha</AppButton>
    </template>
  </AppModal>
</template>

<script setup>
import { Trash2 } from 'lucide-vue-next'
import AppAlert from '@/components/global/AppAlert.vue'
import AppButton from '@/components/global/AppButton.vue'
import { ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import AppModal from '../../global/AppModal.vue'
import { campaignLink, deleteCampaign } from '../../../utils/signupCampaigns.js'

const props = defineProps({ campaign: { type: Object, default: null } })
const emit = defineEmits(['close', 'deleted'])
const toast = useToast()
const deleting = ref(false)
const errorMessage = ref('')

watch(() => props.campaign, () => { errorMessage.value = '' })

async function confirm() {
  deleting.value = true
  errorMessage.value = ''
  try {
    await deleteCampaign(props.campaign._id)
    toast.success('Campanha excluída.')
    emit('deleted')
  } catch (error) {
    errorMessage.value = error.response?.data?.message || 'Não foi possível excluir a campanha. Tente novamente.'
  } finally {
    deleting.value = false
  }
}
</script>

<style scoped>
.delete-body { display: flex; flex-direction: column; gap: 0.75rem; font-size: 0.875rem; color: var(--slate-600); line-height: 1.5; }
.delete-body strong { color: var(--slate-900); font-weight: 600; }
.delete-body code { font-family: var(--fonte-mono); font-size: 0.78rem; background: var(--slate-100); padding: 1px 6px; border-radius: 6px; overflow-wrap: anywhere; }
</style>
