<script setup>
import SideDrawer from '@/components/global/SideDrawer.vue'
import WhatsappClinicDetail from '@/components/pages/whatsapp/WhatsappClinicDetail.vue'
import { useWhatsappClinic } from '@/composables/useWhatsappClinic'

const props = defineProps({
  clinicId: { type: String, required: true },
  clinicName: { type: String, default: '' },
})
const emit = defineEmits(['close'])
const { data, loading, error, load } = useWhatsappClinic(() => props.clinicId)
</script>

<template>
  <SideDrawer size="lg" :title="data?.clinic?.name || clinicName || 'WhatsApp da clínica'" subtitle="Status da conexão e informações para diagnóstico" @close="emit('close')">
    <WhatsappClinicDetail :data="data" :loading="loading" :error="error" @retry="load" />
  </SideDrawer>
</template>
