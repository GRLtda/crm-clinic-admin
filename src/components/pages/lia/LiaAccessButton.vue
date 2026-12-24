<script setup>
// Libera ou desliga a Lia de uma clínica, com confirmação. Ver docs/LIA_ADMIN.md#liberação.
import { ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Power, Sparkles } from 'lucide-vue-next'
import AppAlert from '@/components/global/AppAlert.vue'
import AppButton from '@/components/global/AppButton.vue'
import AppModal from '@/components/global/AppModal.vue'
import api from '@/utils/api'

const props = defineProps({ clinic: { type: Object, required: true } }) // { clinicId, clinicName, enabled }
const emit = defineEmits(['changed'])

const toast = useToast()
const open = ref(false)
const saving = ref(false)
const error = ref('')

function ask() { error.value = ''; open.value = true }
function close() { if (!saving.value) open.value = false }

async function save() {
  if (saving.value) return
  const enabled = !props.clinic.enabled
  saving.value = true
  error.value = ''
  try {
    const { data } = await api.patch(`/lia/access/${props.clinic.clinicId}`, { enabled })
    toast.success(enabled ? `Lia liberada para ${props.clinic.clinicName}.` : `Lia desligada para ${props.clinic.clinicName}.`)
    open.value = false
    emit('changed', data.data ?? data)
  } catch (err) {
    error.value = err.response?.data?.message || 'Não foi possível salvar. Tente de novo.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <button class="ad-btn sm" type="button" @click="ask">
    <component :is="clinic.enabled ? Power : Sparkles" :size="15" /> {{ clinic.enabled ? 'Desligar' : 'Liberar' }}
  </button>
  <AppModal :show="open" :title="clinic.enabled ? 'Desligar a Lia?' : 'Liberar a Lia?'" @close="close">
    <p v-if="clinic.enabled" class="text">A equipe de <strong>{{ clinic.clinicName }}</strong> deixa de usar a Lia na hora. As conversas ficam guardadas e voltam se você liberar de novo.</p>
    <p v-else class="text">A equipe de <strong>{{ clinic.clinicName }}</strong> passa a ver a Lia quando abrir ou atualizar o sistema. Só aparece para quem tem a permissão da Lia no cargo.</p>
    <AppAlert v-if="error" tone="error" :title="error" />
    <template #footer>
      <AppButton :disabled="saving" @click="close">Voltar</AppButton>
      <AppButton :variant="clinic.enabled ? 'dangerous' : 'primary'" :loading="saving" @click="save">{{ clinic.enabled ? 'Desligar' : 'Liberar' }}</AppButton>
    </template>
  </AppModal>
</template>

<style scoped>
.text { margin: 0; color: var(--slate-700); line-height: 1.5; }
</style>
