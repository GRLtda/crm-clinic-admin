<template>
  <div class="ad-page">
    <AppPageHeader title="Leads" subtitle="Quem pode virar cliente e em que etapa está.">
      <template #actions>
        <button v-if="canWrite" class="ad-btn pri" type="button" @click="openNew"><Plus :size="18" aria-hidden="true" /> Novo lead</button>
      </template>
    </AppPageHeader>
    <OperationAlerts :data="data" :error="error" :loading="loading" @retry="load" />

    <dl class="totals">
      <div v-for="m in metrics" :key="m.label"><dt>{{ m.label }}</dt><dd class="ad-num">{{ loading ? '–' : m.value }}</dd></div>
    </dl>

    <div class="ad-toolbar">
      <SearchInput v-model="search" class="grow" placeholder="Buscar por nome, telefone, cidade" aria-label="Buscar lead" />
      <select v-model="responsible" class="ad-control filter" aria-label="Responsável">
        <option value="">Todos os responsáveis</option>
        <option v-for="o in responsibleOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
      </select>
      <AppSegmented v-model="mode" :options="[{ label: 'Quadro', value: 'board' }, { label: 'Lista', value: 'list' }]" label="Visão" />
    </div>
    <p v-if="data.truncated" class="ad-hint">Mostrando os 1.000 leads mais recentes.</p>

    <div v-if="mode === 'board'" class="board" tabindex="0" role="region" aria-label="Quadro de leads">
      <section
        v-for="stage in STAGES" :key="stage.value" class="column"
        :class="{ over: over === stage.value, blocked: dragging && !canDrop(stage) }" :data-stage="stage.value"
        @dragover="onDragOver($event, stage)" @dragleave="over = ''" @drop.prevent="onDrop(stage)"
      >
        <header><h2>{{ stage.label }} <span class="ad-num">{{ byStage[stage.value].length }}</span></h2><p>{{ stage.hint }}</p></header>
        <div class="cards">
          <LeadCard
            v-for="lead in byStage[stage.value]" :key="lead._id" :lead="lead" :draggable="canWrite"
            @dragstart="onDragStart($event, lead)" @dragend="endDrag" @open="open(lead)"
          />
          <p v-if="!loading && !byStage[stage.value].length" class="none">Nenhum lead</p>
        </div>
      </section>
    </div>

    <AppDataTable
      v-else :columns="columns" :rows="filtered" :loading="loading" clickable :empty-icon="Contact"
      :empty-title="data.leads.length ? 'Nenhum lead encontrado' : 'Nenhum lead ainda'"
      :empty-text="data.leads.length ? 'Tente outra busca ou responsável.' : 'Quem escrever no WhatsApp aparece aqui.'" @row-click="open"
    >
      <template #cell-name="{ row }"><div class="two"><strong>{{ row.name }}</strong><small>{{ formatPhone(row.phone) }}</small></div></template>
      <template #cell-place="{ row }">{{ [row.specialty, row.city].filter(Boolean).join(' · ') || '—' }}</template>
      <template #cell-stage="{ row }">{{ stageLabel(row.stage) }}</template>
      <template #cell-temperature="{ row }"><StatusBadge :variant="temperatureOf(row.temperature).variant" :label="temperatureOf(row.temperature).label" /></template>
      <template #cell-responsible="{ row }">{{ responsibleOf(row).label }}</template>
      <template #cell-nextStep="{ row }">{{ (row.stage === 'lost' ? row.lostReason : row.nextStep) || '—' }}</template>
    </AppDataTable>

    <LeadDrawer
      v-if="drawer" :key="drawer.key" :lead="drawer.lead" :initial-stage="drawer.stage" :can-write="canWrite"
      @close="closeDrawer" @saved="onSaved" @open-existing="openById"
    />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Contact, Plus } from 'lucide-vue-next'
import AppPageHeader from '@/components/global/AppPageHeader.vue'
import AppDataTable from '@/components/global/AppDataTable.vue'
import AppSegmented from '@/components/global/AppSegmented.vue'
import SearchInput from '@/components/global/SearchInput.vue'
import StatusBadge from '@/components/global/StatusBadge.vue'
import LeadCard from '@/components/pages/operation/LeadCard.vue'
import LeadDrawer from '@/components/pages/operation/LeadDrawer.vue'
import OperationAlerts from '@/components/pages/operation/OperationAlerts.vue'
import { useOperation } from '@/composables/useOperation'
import { useAuthStore } from '@/stores/auth'
import { STAGES, failureMessage, formatPhone, matches, responsibleOf, stageLabel, temperatureOf, updateLead } from '@/utils/operation'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const auth = useAuthStore()
const { data, loading, error, load } = useOperation()
const canWrite = computed(() => ['super admin', 'admin'].includes(auth.user?.role))
const columns = [
  { key: 'name', label: 'Lead' }, { key: 'place', label: 'Especialidade e cidade' }, { key: 'stage', label: 'Etapa' },
  { key: 'temperature', label: 'Temperatura', width: '120px' }, { key: 'responsible', label: 'Responsável' }, { key: 'nextStep', label: 'Próximo passo' },
]

const search = ref('')
const responsible = ref('')
const mode = ref('board')
const responsibleOptions = computed(() => [...new Map(data.value.leads.map((l) => { const r = responsibleOf(l); return [r.value, r] })).values()])
const filtered = computed(() => data.value.leads.filter((l) =>
  (!responsible.value || responsibleOf(l).value === responsible.value) && matches(search.value, [l.name, l.clinicName, l.specialty, l.city], l.phone)))
const byStage = computed(() => Object.fromEntries(STAGES.map((s) => [s.value, filtered.value.filter((l) => l.stage === s.value)])))
const metrics = computed(() => {
  const leads = data.value.leads
  const count = (stage) => leads.filter((l) => l.stage === stage).length
  const month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0)
  return [
    { label: 'Leads ativos', value: leads.filter((l) => !['signed', 'lost'].includes(l.stage)).length },
    { label: 'Em conversa', value: count('talking') },
    { label: 'Em teste', value: count('trial') },
    { label: 'Assinaram no mês', value: leads.filter((l) => l.stage === 'signed' && new Date(l.stageChangedAt) >= month).length },
  ]
})

const drawer = ref(null)
const open = (lead, stage = '') => { drawer.value = { lead, stage: typeof stage === 'string' ? stage : '', key: `${lead._id}-${Date.now()}` } }
const openNew = () => { drawer.value = { lead: null, stage: '', key: `new-${Date.now()}` } }
function openById(id) { const lead = data.value.leads.find((l) => l._id === id); if (lead) open(lead) }
function closeDrawer() {
  drawer.value = null
  if (route.query.lead) router.replace({ query: {} })
}
function onSaved() { closeDrawer(); load() }
// Atendimentos e Protocolos abrem o lead por ?lead=id.
watch([() => route.query.lead, loading], ([id, busy]) => { if (id && !busy && !drawer.value) openById(id) }, { immediate: true })

const dragging = ref(null)
const over = ref('')
const canDrop = (stage) => !stage.auto && stage.value !== dragging.value?.stage
function onDragStart(event, lead) { dragging.value = lead; event.dataTransfer?.setData('text/plain', lead._id) }
function endDrag() { dragging.value = null; over.value = '' }
function onDragOver(event, stage) { if (dragging.value && canDrop(stage)) { event.preventDefault(); over.value = stage.value } }
async function onDrop(stage) {
  const lead = dragging.value
  const allowed = lead && canDrop(stage)
  endDrag()
  if (!allowed) return
  if (stage.value === 'lost') return open(lead, 'lost') // Falta o motivo.
  try {
    await updateLead(lead._id, { stage: stage.value })
  } catch (e) {
    toast.error(failureMessage(e, 'O lead não mudou de etapa'))
  }
  await load()
}
</script>

<style scoped>
.totals { display: flex; flex-wrap: wrap; gap: 0.75rem 2.5rem; margin: 0; }
.totals dt { font-size: 0.8125rem; color: var(--slate-500); }
.totals dd { margin: 0; font-size: 1.5rem; font-weight: 600; color: var(--slate-900); }
.filter { width: 220px; }
.board { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(248px, 1fr); gap: 0.75rem; overflow-x: auto; padding-bottom: 0.75rem; }
.board:focus-visible { outline: 2px solid var(--azul-principal); outline-offset: 4px; border-radius: var(--radius-md); }
.column { display: flex; flex-direction: column; height: calc(100vh - 21.5rem); min-height: 320px; padding: 0.75rem; border: 1px solid transparent; border-radius: var(--radius-card); background: var(--slate-100); }
.column.over { border-color: var(--azul-principal); background: var(--azul-50); }
.column.blocked { opacity: 0.55; }
.column header { margin-bottom: 0.75rem; }
.column h2 { display: flex; justify-content: space-between; margin: 0; font-size: 0.875rem; font-weight: 600; color: var(--slate-900); }
.column h2 span { color: var(--slate-500); font-weight: 500; }
.column header p, .none { margin: 0; font-size: 0.75rem; color: var(--slate-500); }
.cards { flex: 1; display: flex; flex-direction: column; gap: 0.5rem; overflow-y: auto; min-height: 0; margin: -3px; padding: 3px; }
.two { display: flex; flex-direction: column; min-width: 0; }
.two strong { font-weight: 500; color: var(--slate-700); }
.two small { color: var(--slate-500); }
@media (max-width: 640px) {
  .filter { width: 100%; }
  .board { grid-auto-columns: 82%; scroll-snap-type: x proximity; }
  .column { scroll-snap-align: start; height: auto; }
}
</style>
