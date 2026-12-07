<template>
  <section class="timeline" aria-labelledby="tl-title">
    <div class="tl-head">
      <h2 id="tl-title">Linha do tempo</h2>
      <div role="group" aria-label="Filtrar por tipo" class="filters">
        <button
          v-for="option in FILTERS"
          :key="option.value"
          type="button"
          class="filter"
          :class="{ active: store.timelineTypes === option.value }"
          :aria-pressed="store.timelineTypes === option.value"
          @click="pick(option.value)"
        >{{ option.label }}</button>
      </div>
    </div>

    <ol v-if="store.timeline.length" class="events">
      <li v-for="event in store.timeline" :key="`${event.source}-${event.id}`" class="event">
        <div class="rail">
          <span class="glyph" :class="`tone-${event.tone}`" aria-hidden="true"><component :is="iconFor(event)" :size="16" /></span>
          <span class="line" aria-hidden="true"></span>
        </div>
        <div class="content">
          <div class="main">
            <strong>{{ event.title }}</strong>
            <span v-if="event.description" class="desc">{{ event.description }}</span>
            <span class="origin">{{ event.actor?.name || event.origin }}</span>
          </div>
          <div class="side">
            <span v-if="event.amount" class="value" :class="`value-${event.tone}`">{{ signedAmount(event) }}</span>
            <time :datetime="event.occurredAt">{{ formatDate(event.occurredAt, { time: true }) }}</time>
          </div>
        </div>
      </li>
    </ol>

    <div v-if="store.timelineLoading" class="loading">
      <SkeletonLoader v-for="n in 3" :key="n" height="56px" />
    </div>
    <p v-else-if="!store.timeline.length" class="empty">Nenhuma atividade deste tipo para esta assinatura.</p>

    <button
      v-if="store.timelineCursor && !store.timelineLoading"
      type="button"
      class="more"
      @click="store.fetchTimeline(clinicId, { reset: false })"
    >Carregar mais</button>
  </section>
</template>

<script setup>
import { watch } from 'vue'
import { Check, AlertTriangle, RotateCcw, ArrowLeftRight, Clock, MessageSquare, Gift, Info, Circle } from 'lucide-vue-next'
import SkeletonLoader from '@/components/global/SkeletonLoader.vue'
import { useFinanceStore } from '@/stores/finance'
import { formatCents, formatDate } from '@/utils/finance'

const props = defineProps({ clinicId: { type: String, required: true } })
const store = useFinanceStore()

const FILTERS = [
  { value: '', label: 'Tudo' },
  { value: 'payment', label: 'Pagamentos' },
  { value: 'refund', label: 'Reembolsos' },
  { value: 'plan', label: 'Plano e teste' },
  { value: 'alert', label: 'Alertas' },
]
const ICONS = { success: Check, danger: AlertTriangle, refund: RotateCcw, info: ArrowLeftRight, trial: Clock, gift: Gift, warning: Info, neutral: Circle }

const iconFor = (event) => (event.kind === 'alert' ? MessageSquare : ICONS[event.tone] || Circle)
const signedAmount = (event) => (event.kind === 'refund' ? formatCents(-Math.abs(event.amount.value)) : formatCents(event.amount.value))

function pick(value) {
  store.timelineTypes = value
  store.fetchTimeline(props.clinicId)
}

watch(() => props.clinicId, (id) => {
  store.timelineTypes = ''
  store.fetchTimeline(id)
}, { immediate: true })
</script>

<style scoped>
.timeline { display: flex; flex-direction: column; gap: 1.125rem; }
.tl-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem; }
.tl-head h2 { margin: 0; font-size: 1.125rem; }
.filters { display: flex; flex-wrap: wrap; gap: 6px; }
.filter {
  min-height: 36px;
  padding: 0 14px;
  border: 1px solid var(--borda-superficie);
  border-radius: 999px;
  background: #fff;
  color: var(--slate-600);
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
}
.filter.active { border-color: var(--azul-principal); background: var(--azul-50); color: var(--azul-hover); }
.events { display: flex; flex-direction: column; margin: 0; padding: 0; list-style: none; }
.event { display: flex; gap: 16px; }
.rail { display: flex; flex-direction: column; align-items: center; flex-shrink: 0; }
.glyph { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 10px; }
.line { flex: 1; width: 2px; min-height: 16px; background: var(--borda-superficie); }
.event:last-child .line { display: none; }
.content {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 6px 16px;
  min-width: 0;
  padding-bottom: 22px;
}
.main { display: flex; flex: 1 1 320px; flex-direction: column; gap: 4px; min-width: 0; }
.main strong { font-size: 0.9375rem; font-weight: 600; }
.desc { color: var(--slate-600); font-size: 0.875rem; line-height: 1.45; }
.origin { color: var(--slate-500); font-size: 0.75rem; }
.side { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
.value { font-size: 0.9375rem; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--gray-900); }
.value-refund { color: #5b21b6; }
.value-danger { color: var(--erro-texto); }
time { color: var(--slate-500); font-size: 0.8125rem; white-space: nowrap; }
.tone-success { background: var(--sucesso-fundo); color: var(--sucesso-texto); }
.tone-danger { background: #fee2e2; color: var(--erro-texto); }
.tone-refund { background: var(--roxo-fundo); color: #5b21b6; }
.tone-info { background: #dbeafe; color: var(--azul-hover); }
.tone-trial { background: #e0f2fe; color: #0369a1; }
.tone-gift { background: #fef3c7; color: var(--atencao-texto); }
.tone-warning { background: #fef3c7; color: var(--atencao-texto); }
.tone-neutral { background: var(--slate-100); color: var(--slate-600); }
.loading { display: flex; flex-direction: column; gap: 10px; }
.empty {
  margin: 0;
  padding: 24px;
  border: 1px dashed var(--borda-superficie);
  border-radius: 12px;
  color: var(--slate-500);
  font-size: 0.875rem;
  text-align: center;
}
.more {
  align-self: center;
  min-height: 44px;
  padding: 0 20px;
  border: 1px solid var(--borda-superficie);
  border-radius: 10px;
  background: #fff;
  color: var(--gray-700);
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
}
</style>
