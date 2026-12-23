<template>
  <div class="ad-page">
    <AppPageHeader title="Protocolos" subtitle="O que os agentes encaminharam para a equipe e quem assumiu." />
    <OperationAlerts :data="data" :error="error" :loading="loading" @retry="load" />
    <AppDataTable
      :columns="columns" :rows="rows" row-key="protocol" :loading="loading" :empty-icon="ClipboardList"
      :empty-title="data.handoffs.length ? 'Nenhum protocolo encontrado' : 'Nenhum protocolo ainda'"
      :empty-text="data.handoffs.length ? 'Tente outro filtro.' : 'Quando um agente chamar a equipe, o protocolo aparece aqui.'"
    >
      <template #filters>
        <SearchInput v-model="search" class="grow-search" placeholder="Buscar por protocolo, contato ou assunto" aria-label="Buscar protocolo" />
        <AppSegmented v-model="status" label="Situação" :options="[{ label: 'Todos', value: '' }, { label: 'Abertos', value: 'OPEN' }, { label: 'Assumidos', value: 'ASSUMED' }, { label: 'Resolvidos', value: 'RESOLVED' }]" />
      </template>
      <template #cell-protocol="{ row }"><span class="ad-num">{{ row.protocol }}</span></template>
      <template #cell-contact="{ row }">
        <RouterLink v-if="row.leadId" class="link" :to="{ name: 'leads', query: { lead: row.leadId } }">{{ row.leadName }}</RouterLink>
        <span v-else>{{ formatPhone(row.phone) }}</span>
      </template>
      <template #cell-subject="{ row }">
        <div class="two"><strong>{{ REASON_LABELS[row.reason] || 'Outro assunto' }}</strong><small>{{ row.summary || AREA_LABELS[row.area] || '' }}</small></div>
      </template>
      <template #cell-status="{ row }">
        <div class="tags"><StatusBadge :variant="statusOf(row).variant" :label="statusOf(row).label" /><small v-if="row.priority === 'alta' && row.status !== 'RESOLVED'">Prioridade alta</small></div>
      </template>
      <template #cell-assumed="{ row }">{{ row.assumed_name || (row.status === 'OPEN' ? 'Ninguém ainda' : 'Equipe') }}</template>
      <template #cell-created="{ row }">{{ ago(row.created_at) }}</template>
    </AppDataTable>
    <p class="ad-hint">Para assumir ou resolver, use os comandos no grupo da equipe no WhatsApp.</p>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { ClipboardList } from 'lucide-vue-next'
import AppPageHeader from '@/components/global/AppPageHeader.vue'
import AppDataTable from '@/components/global/AppDataTable.vue'
import AppSegmented from '@/components/global/AppSegmented.vue'
import SearchInput from '@/components/global/SearchInput.vue'
import StatusBadge from '@/components/global/StatusBadge.vue'
import OperationAlerts from '@/components/pages/operation/OperationAlerts.vue'
import { useOperation } from '@/composables/useOperation'
import { AREA_LABELS, HANDOFF_STATUS, REASON_LABELS, ago, formatPhone, matches } from '@/utils/operation'

const { data, loading, error, load } = useOperation()
const columns = [
  { key: 'protocol', label: 'Protocolo', width: '100px' }, { key: 'contact', label: 'Contato' }, { key: 'subject', label: 'Assunto' },
  { key: 'status', label: 'Situação', width: '140px' }, { key: 'assumed', label: 'Quem assumiu' }, { key: 'created', label: 'Aberto', width: '110px' },
]
const search = ref('')
const status = ref('')
const statusOf = (row) => HANDOFF_STATUS[row.status] || { label: 'Outra situação', variant: 'neutral' }
const rows = computed(() => data.value.handoffs.filter((h) => (!status.value || h.status === status.value) &&
  matches(search.value, [h.protocol, h.leadName, h.summary, REASON_LABELS[h.reason], h.assumed_name], h.phone)))
</script>

<style scoped>
.grow-search { flex: 1 1 260px; width: auto; }
.link { font-weight: 500; color: var(--azul-principal); text-decoration: none; }
.link:hover { text-decoration: underline; }
.two, .tags { display: flex; flex-direction: column; align-items: flex-start; gap: 0.125rem; min-width: 0; }
.two strong { font-weight: 500; color: var(--slate-700); }
.two small { color: var(--slate-500); white-space: normal; overflow-wrap: anywhere; }
.tags small { color: var(--erro-texto); font-size: 0.75rem; }
</style>
