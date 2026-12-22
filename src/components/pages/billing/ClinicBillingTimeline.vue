<template>
  <section class="billing-timeline" aria-label="Histórico de cobrança">
    <header class="head">
      <h3 class="sec-title">Histórico de cobrança</h3>
      <AppSegmented v-model="level" label="Nível de detalhe" :options="LEVELS" @update:model-value="load(1)" />
    </header>
    <p v-if="error" class="ad-muted small">{{ error }}</p>
    <p v-else-if="loading && !rows.length" class="ad-muted small">Carregando…</p>
    <p v-else-if="!rows.length" class="ad-muted small">Nenhum evento registrado ainda.</p>
    <ol v-else class="list">
      <li v-for="row in rows" :key="row.id" :class="row.severity">
        <div class="top">
          <StatusBadge v-if="row.status && row.status !== 'completed'" :variant="statusVariant(row.status)" :label="statusLabel(row.status)" />
          <span class="title">{{ row.title }}</span>
        </div>
        <time class="ad-muted small">{{ dateTime(row.occurredAt) }}<template v-if="level === 'technical' && row.receivedAt"> · recebido {{ dateTime(row.receivedAt) }}</template></time>
        <dl v-if="level === 'technical' && row.technical" class="tech ad-mono">
          <template v-for="(value, key) in flat(row.technical)" :key="key"><dt>{{ key }}</dt><dd>{{ value }}</dd></template>
        </dl>
      </li>
    </ol>
    <AppButton v-if="page < pages" size="sm" @click="load(page + 1, true)">Ver mais</AppButton>
  </section>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import AppButton from '@/components/global/AppButton.vue'
import AppSegmented from '@/components/global/AppSegmented.vue'
import StatusBadge from '@/components/global/StatusBadge.vue'
import { useBillingStore } from '@/stores/billing'
import { dateTime } from '@/utils/billing'

const props = defineProps({ clinicId: { type: String, required: true } })
const store = useBillingStore()
const LEVELS = [{ value: 'simple', label: 'Simples' }, { value: 'technical', label: 'Técnico' }]
const level = ref('simple')
const rows = ref([])
const page = ref(1)
const pages = ref(1)
const loading = ref(false)
const error = ref('')

// Operações futuras ou em andamento aparecem com a situação real (nunca como concluídas).
const STATUS = { pending: ['Aguardando', 'info'], scheduled: ['Agendado', 'info'], failed: ['Falhou', 'danger'], completed: ['Concluído', 'success'] }
const statusLabel = (s) => STATUS[s]?.[0] || s
const statusVariant = (s) => STATUS[s]?.[1] || 'neutral'

/** Achata o objeto técnico em "chave: valor" para exibir ids, códigos e tentativas. */
function flat(obj, prefix = '') {
  const out = {}
  for (const [key, value] of Object.entries(obj || {})) {
    if (value == null || value === '') continue
    const name = prefix ? `${prefix}.${key}` : key
    if (typeof value === 'object' && !Array.isArray(value)) Object.assign(out, flat(value, name))
    else out[name] = Array.isArray(value) ? value.join(', ') : String(value)
  }
  return out
}

async function load(next = 1, append = false) {
  loading.value = true
  error.value = ''
  try {
    const data = await store.fetchTimeline(props.clinicId, { level: level.value, page: next })
    rows.value = append ? [...rows.value, ...data.items] : data.items
    page.value = data.pagination.page
    pages.value = data.pagination.pages
  } catch (err) {
    error.value = err?.response?.data?.message || 'Não foi possível carregar o histórico.'
  } finally {
    loading.value = false
  }
}

watch(() => props.clinicId, () => load(1))
onMounted(() => load(1))
</script>

<style scoped>
.head { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; margin-bottom: 0.5rem; }
.list { list-style: none; margin: 0 0 0.75rem; padding: 0; display: flex; flex-direction: column; gap: 0.65rem; }
.list li { border-left: 3px solid var(--borda-separacao, #e5e7eb); padding-left: 0.75rem; }
.list li.error { border-color: var(--erro-texto, #dc2626); }
.list li.warning { border-color: var(--atencao-texto, #d97706); }
.list li.success { border-color: #16a34a; }
.top { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
.title { font-size: 0.875rem; }
.tech { display: grid; grid-template-columns: max-content 1fr; gap: 0 0.75rem; font-size: 0.72rem; margin: 0.35rem 0 0; color: var(--slate-600, #475569); }
.tech dt { color: var(--slate-500, #64748b); }
.tech dd { margin: 0; word-break: break-all; }
.small { font-size: 0.75rem; }
</style>
