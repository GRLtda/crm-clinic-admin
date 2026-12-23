<script setup>
import AppAlert from '@/components/global/AppAlert.vue'
defineProps({ data: { type: Object, required: true }, error: { type: String, default: '' }, loading: Boolean })
defineEmits(['retry'])
</script>

<template>
  <AppAlert v-if="error" tone="error" title="Não foi possível atualizar o painel">
    {{ error }}
    <template #actions><button class="ad-btn sm" type="button" @click="$emit('retry')">Tentar de novo</button></template>
  </AppAlert>
  <AppAlert v-else-if="!loading && !data.whatsappAvailable" tone="warning" title="WhatsApp fora do alcance">
    Atendimentos e protocolos não puderam ser lidos agora. Os leads continuam disponíveis.
  </AppAlert>
  <AppAlert v-else-if="data.paused" tone="warning" title="Agentes pausados">
    Nenhum agente está respondendo clientes. A equipe pode liberar pelo grupo do WhatsApp.
  </AppAlert>
</template>
