<template>
  <div class="ad-page">
    <AppPageHeader title="Atendimentos" subtitle="Quem está com cada conversa do WhatsApp e quem está esperando." />
    <OperationAlerts :data="data" :error="error" :loading="loading" @retry="load" />
    <AppDataTable
      :columns="columns" :rows="rows" row-key="id" :loading="loading" :empty-icon="MessagesSquare"
      :empty-title="data.conversations.length ? 'Nenhuma conversa encontrada' : 'Nenhuma conversa ainda'"
      :empty-text="data.conversations.length ? 'Tente outra busca ou filtro.' : 'As conversas do WhatsApp aparecem aqui.'"
    >
      <template #filters>
        <SearchInput v-model="search" class="grow-search" placeholder="Buscar por nome ou telefone" aria-label="Buscar conversa" />
        <select v-model="agent" class="ad-control filter" aria-label="Responsável">
          <option value="">Todos os responsáveis</option>
          <option v-for="a in data.agents" :key="a" :value="a">{{ agentLabel(a) }}</option>
          <option value="team">Equipe</option>
        </select>
        <select v-model="status" class="ad-control filter" aria-label="Situação">
          <option value="">Todas as situações</option>
          <option value="stalled">Paradas</option><option value="waiting">Respondendo</option><option value="human">Com a equipe</option><option value="ok">Em dia</option>
        </select>
      </template>
      <template #cell-name="{ row }">
        <div class="two">
          <RouterLink v-if="row.leadId" :to="{ name: 'leads', query: { lead: row.leadId } }">{{ row.leadName }}</RouterLink>
          <strong v-else>{{ row.name || 'Sem nome' }}</strong>
          <small>{{ formatPhone(row.phone) }}</small>
        </div>
      </template>
      <template #cell-agent="{ row }"><div class="two"><span>{{ row.who.label }}</span><small v-if="row.transfers">{{ row.transfers === 1 ? '1 transferência' : `${row.transfers} transferências` }}</small></div></template>
      <template #cell-status="{ row }"><StatusBadge :variant="row.state.variant" :label="row.state.label" /></template>
      <template #cell-waiting="{ row }">{{ row.waiting_since ? ago(row.waiting_since) : '—' }}</template>
      <template #cell-inbound="{ row }">{{ ago(row.last_inbound_at) }}</template>
      <template #cell-reply="{ row }">{{ ago(row.last_reply_at) }}</template>
    </AppDataTable>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { MessagesSquare } from 'lucide-vue-next'
import AppPageHeader from '@/components/global/AppPageHeader.vue'
import AppDataTable from '@/components/global/AppDataTable.vue'
import SearchInput from '@/components/global/SearchInput.vue'
import StatusBadge from '@/components/global/StatusBadge.vue'
import OperationAlerts from '@/components/pages/operation/OperationAlerts.vue'
import { useOperation } from '@/composables/useOperation'
import { agentLabel, ago, conversationStatus, formatPhone, matches, responsibleOf } from '@/utils/operation'

const { data, loading, error, load } = useOperation()
const columns = [
  { key: 'name', label: 'Contato' }, { key: 'agent', label: 'Responsável' }, { key: 'status', label: 'Situação', width: '140px' },
  { key: 'waiting', label: 'Esperando' }, { key: 'inbound', label: 'Última do cliente' }, { key: 'reply', label: 'Última resposta' },
]
const search = ref('')
const agent = ref('')
const status = ref('')
const ORDER = { stalled: 0, waiting: 1, human: 2, ok: 3 }
const rows = computed(() => data.value.conversations
  .map((c) => ({ ...c, who: responsibleOf({ conversation: c }), state: conversationStatus(c) }))
  .filter((c) => (!agent.value || c.who.value === agent.value) && (!status.value || c.state.value === status.value) && matches(search.value, [c.name, c.leadName], c.phone))
  .sort((a, b) => ORDER[a.state.value] - ORDER[b.state.value])) // Quem espera vem primeiro; o resto segue a API.
</script>

<style scoped>
.grow-search { flex: 1 1 260px; width: auto; }
.filter { width: 200px; }
.two { display: flex; flex-direction: column; min-width: 0; }
.two strong { font-weight: 500; color: var(--slate-700); }
.two a { font-weight: 500; color: var(--azul-principal); text-decoration: none; }
.two a:hover { text-decoration: underline; }
.two small { color: var(--slate-500); }
@media (max-width: 640px) { .filter { width: 100%; } }
</style>
