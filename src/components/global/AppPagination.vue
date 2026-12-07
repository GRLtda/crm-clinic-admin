<template>
  <nav v-if="totalPages > 1" class="pagination-container" aria-label="Paginação">
    <div class="total-info">
      Mostrando <strong class="ad-num">{{ itemsOnPage }}</strong> de <strong class="ad-num">{{ totalItems }}</strong> {{ label }}
    </div>
    <div class="controls">
      <button type="button" class="pg" :disabled="currentPage === 1" aria-label="Página anterior" @click="changePage(currentPage - 1)"><ChevronLeft :size="16" /></button>
      <template v-for="(p, i) in pages" :key="i">
        <span v-if="p === '…'" class="pg-gap" aria-hidden="true">…</span>
        <button v-else type="button" class="pg ad-num" :class="{ on: p === currentPage }" :aria-current="p === currentPage ? 'page' : undefined" @click="changePage(p)">{{ p }}</button>
      </template>
      <button type="button" class="pg" :disabled="currentPage === totalPages" aria-label="Próxima página" @click="changePage(currentPage + 1)"><ChevronRight :size="16" /></button>
    </div>
  </nav>
</template>

<script setup>
import { computed } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

const props = defineProps({
  currentPage: { type: Number, required: true, default: 1 },
  totalPages: { type: Number, required: true, default: 1 },
  totalItems: { type: Number, required: true, default: 0 },
  itemsOnPage: { type: Number, required: true, default: 0 },
  label: { type: String, default: 'itens' },
})
const emit = defineEmits(['page-changed'])

// 1 … 4 5 6 … 20
const pages = computed(() => {
  const total = props.totalPages, cur = props.currentPage
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const set = new Set([1, total, cur - 1, cur, cur + 1].filter((p) => p >= 1 && p <= total))
  const sorted = [...set].sort((a, b) => a - b)
  const out = []
  sorted.forEach((p, i) => { if (i && p - sorted[i - 1] > 1) out.push('…'); out.push(p) })
  return out
})

const changePage = (page) => {
  if (page < 1 || page > props.totalPages || page === props.currentPage) return
  emit('page-changed', page)
}
</script>

<style scoped>
.pagination-container { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; padding: 0.75rem 1.25rem; font-size: 0.8125rem; color: var(--slate-500); background: var(--branco); }
.total-info strong { color: var(--slate-900); font-weight: 600; }
.controls { display: flex; align-items: center; gap: 4px; }
.pg { min-width: 32px; height: 32px; padding: 0 6px; display: grid; place-items: center; border: 1px solid transparent; border-radius: var(--radius-sm); background: transparent; color: var(--slate-600); font: inherit; font-weight: 500; cursor: pointer; }
.pg:hover:not(:disabled):not(.on) { background: var(--slate-100); }
.pg.on { border-color: var(--borda-controle); background: var(--branco); color: var(--slate-900); box-shadow: var(--shadow-xs); }
.pg:disabled { opacity: 0.4; cursor: not-allowed; }
.pg-gap { min-width: 20px; text-align: center; }
@media (max-width: 720px) { .pagination-container { padding: 0.25rem 0; background: transparent; } }
</style>
