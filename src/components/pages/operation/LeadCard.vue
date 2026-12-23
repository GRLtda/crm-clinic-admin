<script setup>
import { computed } from 'vue'
import StatusBadge from '@/components/global/StatusBadge.vue'
import { formatPhone, noReplyYet, responsibleOf, temperatureOf } from '@/utils/operation'

const props = defineProps({ lead: { type: Object, required: true }, draggable: Boolean })
defineEmits(['open'])
const temperature = computed(() => temperatureOf(props.lead.temperature))
const place = computed(() => [props.lead.specialty, props.lead.city].filter(Boolean).join(' · ') || formatPhone(props.lead.phone))
const note = computed(() => (props.lead.stage === 'lost' ? props.lead.lostReason : props.lead.nextStep))
const trialEnd = computed(() => {
  if (props.lead.stage !== 'trial' || !props.lead.trialEndsAt) return ''
  const day = new Date(props.lead.trialEndsAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  return new Date(props.lead.trialEndsAt) < new Date() ? `Teste venceu em ${day}` : `Teste até ${day}`
})
</script>

<template>
  <button type="button" class="lead-card" :draggable="draggable" @click="$emit('open')">
    <span class="top"><strong>{{ lead.name }}</strong><StatusBadge :variant="temperature.variant" :label="temperature.label" /></span>
    <span class="place">{{ place }}</span>
    <span v-if="trialEnd" class="note">{{ trialEnd }}</span>
    <span v-if="note" class="note">{{ note }}</span>
    <span class="foot">
      <span>{{ responsibleOf(lead).label }}</span>
      <span v-if="lead.optedOut" class="stop">Não quer contato</span>
      <span v-else-if="noReplyYet(lead)">Ainda não respondeu</span>
    </span>
  </button>
</template>

<style scoped>
.lead-card { display: flex; flex-direction: column; gap: 0.375rem; width: 100%; padding: 0.75rem; text-align: left; font: inherit; font-size: 0.8125rem; color: var(--slate-600); background: var(--branco); border: 1px solid var(--borda-superficie); border-radius: var(--radius-md); box-shadow: var(--shadow-xs); cursor: pointer; }
.lead-card:hover { border-color: var(--borda-hover); }
.lead-card:focus-visible { outline: 0; border-color: var(--borda-foco); box-shadow: var(--shadow-foco); }
.top { display: flex; justify-content: space-between; align-items: flex-start; gap: 0.5rem; }
.top strong { min-width: 0; overflow-wrap: anywhere; font-size: 0.875rem; font-weight: 600; color: var(--slate-900); }
.place { color: var(--slate-500); overflow-wrap: anywhere; }
.note { color: var(--slate-700); overflow-wrap: anywhere; }
.foot { display: flex; justify-content: space-between; gap: 0.5rem; padding-top: 0.375rem; border-top: 1px solid var(--borda-separacao); font-size: 0.75rem; color: var(--slate-500); }
.stop { color: var(--erro-texto); font-weight: 500; }
</style>
