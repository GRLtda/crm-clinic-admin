<script setup>
import { computed, onMounted, ref } from 'vue'
import { Download, Star, Users } from 'lucide-vue-next'
import api from '../utils/api'
import AppPageHeader from '@/components/global/AppPageHeader.vue'
import AppDataTable from '@/components/global/AppDataTable.vue'
import AppAlert from '@/components/global/AppAlert.vue'
import SideDrawer from '@/components/global/SideDrawer.vue'
import StatusBadge from '@/components/global/StatusBadge.vue'
import SkeletonLoader from '@/components/global/SkeletonLoader.vue'
import AvatarPlaceholder from '@/components/global/AvatarPlaceholder.vue'

const columns = [
  { key: 'name', label: 'Usuário' },
  { key: 'role', label: 'Cargo', width: '140px' },
  { key: 'nps', label: 'NPS', width: '90px' },
  { key: 'comment', label: 'Comentário' },
  { key: 'createdAt', label: 'Data', width: '130px', align: 'right' },
]

const surveys = ref([])
const total = ref(0)
const loading = ref(true)
const error = ref('')
const selected = ref(null)

async function fetchSurveys() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await api.get('/surveys')
    surveys.value = data.surveys || []
    total.value = data.total ?? surveys.value.length
  } catch (err) {
    error.value = err.response?.data?.message || 'O servidor não respondeu. Tente de novo em instantes.'
  } finally {
    loading.value = false
  }
}
onMounted(fetchSurveys)

// ---- NPS calculado a partir das respostas ----
const scored = computed(() => surveys.value.filter((s) => Number.isFinite(Number(s.npsScore))))
const groups = computed(() => {
  const g = { pro: 0, neu: 0, det: 0 }
  for (const s of scored.value) {
    const n = Number(s.npsScore)
    if (n >= 9) g.pro++
    else if (n >= 7) g.neu++
    else g.det++
  }
  return g
})
const pct = (v) => (scored.value.length ? Math.round((v / scored.value.length) * 100) : 0)
const nps = computed(() => pct(groups.value.pro) - pct(groups.value.det))
const npsText = computed(() => (nps.value > 0 ? `+${nps.value}` : String(nps.value)))
const average = computed(() => {
  if (!scored.value.length) return '—'
  const sum = scored.value.reduce((acc, s) => acc + Number(s.npsScore), 0)
  return (sum / scored.value.length).toLocaleString('pt-BR', { maximumFractionDigits: 1 })
})

const distribution = computed(() => {
  const counts = Array.from({ length: 11 }, () => 0)
  for (const s of scored.value) counts[Math.max(0, Math.min(10, Math.round(Number(s.npsScore))))]++
  const max = Math.max(1, ...counts)
  return counts.map((count, score) => ({ score, count, h: Math.round((count / max) * 100), tone: score >= 9 ? 'ok' : score >= 7 ? 'neu' : 'err' }))
})

const frequency = computed(() => {
  const map = new Map()
  for (const s of surveys.value) {
    const key = s.usageFrequency || 'Não informado'
    map.set(key, (map.get(key) || 0) + 1)
  }
  const n = surveys.value.length || 1
  return [...map.entries()].sort((a, b) => b[1] - a[1]).map(([label, count]) => ({ label, count, pct: Math.round((count / n) * 100) }))
})

const npsVariant = (score) => (score >= 9 ? 'success' : score >= 7 ? 'neutral' : 'danger')
const commentOf = (s) => s.biggestDifficulty || s.favoriteFeature || s.newFeatures || ''

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('pt-BR')
}

// ---- Exportação CSV ----
function exportCsv() {
  const head = ['Nome', 'Cargo', 'NPS', 'Frequência', 'O que mais gosta', 'Maior dificuldade', 'Novas funcionalidades', 'Data']
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const lines = surveys.value.map((s) => [s.name, s.role, s.npsScore, s.usageFrequency, s.favoriteFeature, s.biggestDifficulty, s.newFeatures, s.createdAt].map(esc).join(';'))
  const blob = new Blob(['﻿' + [head.map(esc).join(';'), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `avaliacoes-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}
</script>

<template>
  <div class="ad-page">
    <AppPageHeader title="Avaliações do sistema" subtitle="Veja o que os usuários estão achando da plataforma.">
      <template #actions>
        <button type="button" class="ad-btn" :disabled="!surveys.length" @click="exportCsv"><Download :size="16" /> Exportar respostas</button>
      </template>
    </AppPageHeader>

    <AppAlert v-if="error" tone="error" title="Não foi possível carregar as avaliações.">
      {{ error }}
      <template #actions><button type="button" class="ad-btn sm" @click="fetchSurveys">Tentar de novo</button></template>
    </AppAlert>

    <section class="ad-grid ad-grid-1-2">
      <article class="ad-card">
        <div class="ad-card-head"><div><h3>NPS</h3><p>{{ total }} {{ total === 1 ? 'resposta' : 'respostas' }} · média {{ average }}</p></div></div>
        <div v-if="loading" class="ad-card-body stack"><SkeletonLoader width="40%" height="44px" /><SkeletonLoader width="100%" height="14px" /><SkeletonLoader width="100%" height="80px" /></div>
        <div v-else class="ad-card-body stack">
          <span class="nps ad-num">{{ scored.length ? npsText : '—' }}</span>
          <div class="ad-stack big" role="img" :aria-label="`Promotores ${pct(groups.pro)}%, neutros ${pct(groups.neu)}%, detratores ${pct(groups.det)}%`">
            <i :style="{ width: pct(groups.pro) + '%', background: '#10b981' }" />
            <i :style="{ width: pct(groups.neu) + '%', background: '#cbd5e1' }" />
            <i :style="{ width: pct(groups.det) + '%', background: '#ef4444' }" />
          </div>
          <ul class="groups">
            <li><i class="ad-dot" style="background:#10b981" /><span>Promotores (9–10)</span><b class="ad-num">{{ groups.pro }} · {{ pct(groups.pro) }}%</b></li>
            <li><i class="ad-dot" style="background:#cbd5e1" /><span>Neutros (7–8)</span><b class="ad-num">{{ groups.neu }} · {{ pct(groups.neu) }}%</b></li>
            <li><i class="ad-dot" style="background:#ef4444" /><span>Detratores (0–6)</span><b class="ad-num">{{ groups.det }} · {{ pct(groups.det) }}%</b></li>
          </ul>
        </div>
      </article>

      <article class="ad-card">
        <div class="ad-card-head"><div><h3>Distribuição das notas</h3><p>Quantidade de respostas por nota</p></div></div>
        <div class="ad-card-body">
          <SkeletonLoader v-if="loading" width="100%" height="200px" radius="10px" />
          <div v-else class="bars" role="img" aria-label="Respostas por nota de 0 a 10">
            <div v-for="b in distribution" :key="b.score" class="bar" :title="`Nota ${b.score}: ${b.count}`">
              <span class="cnt ad-num">{{ b.count || '' }}</span>
              <i :class="b.tone" :style="{ height: Math.max(b.h, b.count ? 3 : 0) + '%' }" />
              <span class="lbl ad-num">{{ b.score }}</span>
            </div>
          </div>
        </div>
      </article>
    </section>

    <article class="ad-card">
      <div class="ad-card-head"><div><h3>Frequência de uso</h3><p>Como os usuários dizem usar o sistema</p></div></div>
      <div class="ad-card-body">
        <SkeletonLoader v-if="loading" width="100%" height="80px" />
        <p v-else-if="!frequency.length" class="ad-hint">Sem respostas ainda.</p>
        <div v-else class="ad-rank">
          <div v-for="f in frequency" :key="f.label" class="ad-rank-row">
            <span>{{ f.label }}</span><span class="ad-num">{{ f.count }} · {{ f.pct }}%</span>
            <div class="ad-meter ok"><span :style="{ width: f.pct + '%' }" /></div>
          </div>
        </div>
      </div>
    </article>

    <AppDataTable
      :columns="columns"
      :rows="surveys"
      :loading="loading"
      :error="error"
      error-title="Não foi possível carregar as avaliações"
      empty-title="Nenhuma avaliação ainda"
      empty-text="As respostas do formulário aparecem aqui."
      :empty-icon="Star"
      clickable
      @retry="fetchSurveys"
      @row-click="selected = $event"
    >
      <template #cell-name="{ row }">
        <div class="ad-row">
          <AvatarPlaceholder :name="row.name || '?'" size="32px" font-size="0.75rem" />
          <span class="name">{{ row.name || 'Sem nome' }}</span>
        </div>
      </template>
      <template #cell-role="{ row }"><span class="ad-tag">{{ row.role || '—' }}</span></template>
      <template #cell-nps="{ row }"><StatusBadge :variant="npsVariant(row.npsScore)" :label="String(row.npsScore)" /></template>
      <template #cell-comment="{ row }"><span class="comment">{{ commentOf(row) || '—' }}</span></template>
      <template #cell-createdAt="{ row }"><span class="ad-muted ad-num">{{ formatDate(row.createdAt) }}</span></template>
    </AppDataTable>

    <SideDrawer v-if="selected" size="md" title="Resposta da avaliação" :subtitle="formatDate(selected.createdAt)" @close="selected = null">
      <div class="ad-row">
        <AvatarPlaceholder :name="selected.name || '?'" size="44px" font-size="0.9rem" />
        <div class="who"><b>{{ selected.name }}</b><span class="ad-hint">{{ selected.role }}</span></div>
        <div class="score"><span class="ad-num">{{ selected.npsScore }}</span><small>/10</small></div>
      </div>
      <dl class="qa">
        <div><dt>Com que frequência usa o sistema?</dt><dd>{{ selected.usageFrequency || 'Não informado' }}</dd></div>
        <div><dt>O que mais gosta hoje?</dt><dd>{{ selected.favoriteFeature || 'Não respondeu' }}</dd></div>
        <div><dt>Maior dificuldade atual</dt><dd>{{ selected.biggestDifficulty || 'Não respondeu' }}</dd></div>
        <div><dt>Que funcionalidades poderia ter?</dt><dd>{{ selected.newFeatures || 'Não respondeu' }}</dd></div>
      </dl>
      <div class="ad-card lgpd">
        <div class="ad-card-head"><div><h3>Dados técnicos (LGPD)</h3></div></div>
        <dl class="ad-card-body ad-kv">
          <div><dt>IP</dt><dd class="ad-mono">{{ selected.ip || 'Não capturado' }}</dd></div>
          <div><dt>Enviado em</dt><dd>{{ new Date(selected.createdAt).toLocaleString('pt-BR') }}</dd></div>
          <div class="full"><dt>Navegador</dt><dd class="ua">{{ selected.userAgent || 'Não capturado' }}</dd></div>
        </dl>
      </div>
    </SideDrawer>
  </div>
</template>

<style scoped>
.stack { display: flex; flex-direction: column; gap: 1.125rem; }
.nps { font-size: 2.75rem; font-weight: 650; color: var(--slate-900); line-height: 1; letter-spacing: -0.02em; }
.ad-stack.big { height: 14px; }
.groups { list-style: none; margin: 0 -1.25rem; padding: 0; }
.groups li { display: flex; align-items: center; gap: 0.625rem; padding: 0.5rem 1.25rem; font-size: 0.875rem; color: var(--slate-700); }
.groups li span { flex: 1; }
.groups li b { font-weight: 600; color: var(--slate-900); }
.bars { height: 200px; display: grid; grid-template-columns: repeat(11, 1fr); gap: 6px; align-items: end; }
.bar { height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 4px; }
.bar i { width: 100%; border-radius: 4px 4px 0 0; background: #cbd5e1; }
.bar i.ok { background: #10b981; }
.bar i.err { background: #ef4444; }
.bar .lbl { font-size: 0.75rem; color: var(--slate-500); }
.bar .cnt { font-size: 0.6875rem; color: var(--slate-500); }
.name { font-weight: 600; color: var(--slate-900); }
.comment { color: var(--slate-700); font-size: 0.8125rem; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; white-space: normal; }
.who { display: flex; flex-direction: column; flex: 1; min-width: 0; }
.who b { font-weight: 600; color: var(--slate-900); }
.score { font-size: 1.75rem; font-weight: 650; color: var(--slate-900); }
.score small { font-size: 0.875rem; color: var(--slate-500); font-weight: 500; }
.qa { margin: 0; display: flex; flex-direction: column; gap: 1rem; }
.qa dt { font-size: 0.78rem; font-weight: 600; color: var(--slate-500); margin-bottom: 0.25rem; }
.qa dd { margin: 0; font-size: 0.9rem; color: var(--slate-900); white-space: pre-wrap; line-height: 1.5; }
.lgpd { box-shadow: none; }
.ua { font-size: 0.75rem; word-break: break-all; }
.full { grid-column: 1 / -1; }
</style>
