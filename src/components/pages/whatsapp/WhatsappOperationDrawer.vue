
<script setup>
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import { Activity, Send } from 'lucide-vue-next'
import api from '@/utils/api'
import SideDrawer from '@/components/global/SideDrawer.vue'
import AppSegmented from '@/components/global/AppSegmented.vue'
import AppDataTable from '@/components/global/AppDataTable.vue'
import StatusBadge from '@/components/global/StatusBadge.vue'
import { OPERATIONS_API, operationStatus, operationDate, operationReason, operationError } from '@/utils/whatszuOperations'

const props = defineProps({
  instance: { type: Object, required: true },
  hours: { type: Number, required: true },
})
defineEmits(['close'])
const detail = ref(null)
const loading = ref(true)
const error = ref('')
const view = ref('messages')
let request
const subtitle = computed(() => {
  const account = detail.value?.instance || props.instance
  return [account.workspace, account.phone_suffix && 'Final ' + account.phone_suffix].filter(Boolean).join(' · ')
})
const views = [{ value: 'messages', label: 'Envios' }, { value: 'events', label: 'Conexão' }]
const messages = [
  { key: 'observed_at', label: 'Horário' }, { key: 'recipient_suffix', label: 'Destino' },
  { key: 'status', label: 'Estado' }, { key: 'attempts', label: 'Tentativas', align: 'right' },
  { key: 'category', label: 'Motivo' },
]
const events = [{ key: 'occurred_at', label: 'Horário' }, { key: 'category', label: 'Ocorrência' }]
const messageType = {
  TEXT: 'Texto', IMAGE: 'Imagem', VIDEO: 'Vídeo', AUDIO: 'Áudio', DOCUMENT: 'Documento',
  BUTTONS: 'Botões', LIST: 'Lista', INTERACTIVE: 'Interativa', STICKER: 'Figurinha',
}

async function load() {
  request?.abort()
  const controller = new AbortController()
  request = controller
  loading.value = true
  error.value = ''
  try {
    const { data } = await api.get(OPERATIONS_API + '/instancias/' + encodeURIComponent(props.instance.id), {
      params: { hours: props.hours }, signal: controller.signal,
    })
    if (!controller.signal.aborted) detail.value = data
  } catch (failure) {
    if (!controller.signal.aborted) error.value = operationError(failure)
  } finally {
    if (request === controller) loading.value = false
  }
}
watch(() => [props.instance.id, props.hours], load, { immediate: true })
onBeforeUnmount(() => request?.abort())
</script>

<template>
  <SideDrawer size="xl" :title="instance.name" :subtitle="subtitle" @close="$emit('close')">
    <div class="ad-toolbar header-row">
      <AppSegmented v-model="view" :options="views" label="Histórico da instância" />
      <StatusBadge v-if="detail" v-bind="operationStatus(detail.instance.status)" />
    </div>

    <AppDataTable v-if="view === 'messages'" :columns="messages" :rows="detail?.outbound || []"
      :loading="loading" :error="error" row-key="id" :empty-icon="Send"
      empty-title="Nenhum envio no período" empty-text="Os próximos disparos desse número aparecem aqui." @retry="load">
      <template #cell-observed_at="{ row }">
        <b>{{ operationDate(row.observed_at) }}</b>
        <small class="ad-hint">{{ messageType[row.message_type] || row.message_type }}</small>
        <small class="ad-hint ad-mono">{{ row.id }}</small>
      </template>
      <template #cell-recipient_suffix="{ row }">{{ row.recipient_suffix ? 'Final ' + row.recipient_suffix : '—' }}</template>
      <template #cell-status="{ row }"><StatusBadge v-bind="operationStatus(row.status)" /></template>
      <template #cell-category="{ row }">{{ operationReason(row.category) }}</template>
    </AppDataTable>

    <AppDataTable v-else :columns="events" :rows="detail?.events || []"
      :loading="loading" :error="error" row-key="event_id" :empty-icon="Activity"
      empty-title="Nenhum evento no período" empty-text="Conexões, quedas e reconexões aparecem aqui." @retry="load">
      <template #cell-occurred_at="{ row }"><span class="ad-num">{{ operationDate(row.occurred_at) }}</span></template>
      <template #cell-category="{ row }">{{ operationReason(row.category, row.event) }} <small v-if="row.code" class="ad-hint">· Cód. {{ row.code }}</small></template>
    </AppDataTable>
  </SideDrawer>
</template>

<style scoped>
.header-row { justify-content: space-between; flex-wrap: wrap; }
td small { display: block; overflow-wrap: anywhere; font-size: .72rem; }
</style>
