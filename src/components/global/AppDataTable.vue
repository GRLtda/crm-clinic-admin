<template>
  <div class="app-data-table" :aria-busy="loading">
    <div v-if="$slots.filters" class="adt-filters">
      <slot name="filters" />
    </div>

    <div class="adt-scroll" :class="{ 'is-empty': isEmpty }" :style="isEmpty ? null : { maxHeight: height }">
      <table class="adt-table">
        <thead>
          <tr>
            <th v-if="selectable" class="adt-select">
              <input
                type="checkbox"
                aria-label="Selecionar todos desta página"
                :checked="allSelected"
                :indeterminate.prop="someSelected"
                :disabled="loading || !rows.length"
                @change="toggleAll($event.target.checked)"
              />
            </th>
            <th
              v-for="col in columns"
              :key="col.key"
              scope="col"
              :class="`align-${col.align || 'left'}`"
              :style="col.width ? { width: col.width } : null"
            >{{ col.label }}</th>
          </tr>
        </thead>

        <tbody v-if="loading">
          <tr v-for="n in skeletonRows" :key="n" class="adt-row">
            <td v-if="selectable" class="adt-select"><SkeletonLoader width="16px" height="16px" /></td>
            <td v-for="col in columns" :key="col.key" :data-label="col.label" :class="`align-${col.align || 'left'}`">
              <slot :name="`skeleton-${col.key}`">
                <SkeletonLoader :width="col.skeletonWidth || '70%'" height="16px" />
              </slot>
            </td>
          </tr>
        </tbody>

        <tbody v-else-if="error">
          <tr>
            <td :colspan="columns.length + (selectable ? 1 : 0)" class="adt-state">
              <AppEmptyState tone="error" :icon="ServerCrash" :title="errorTitle" :text="error">
                <template #actions>
                  <AppButton variant="primary" @click="$emit('retry')"><RefreshCw :size="16" />Tentar de novo</AppButton>
                </template>
              </AppEmptyState>
            </td>
          </tr>
        </tbody>

        <tbody v-else-if="rows.length === 0">
          <tr>
            <td :colspan="columns.length + (selectable ? 1 : 0)" class="adt-state">
              <AppEmptyState :title="emptyTitle" :text="emptyText" :icon="emptyIcon">
                <template v-if="$slots['empty-illustration']" #illustration>
                  <slot name="empty-illustration" />
                </template>
                <template v-if="$slots['empty-actions']" #actions>
                  <slot name="empty-actions" />
                </template>
              </AppEmptyState>
            </td>
          </tr>
        </tbody>

        <tbody v-else>
          <tr
            v-for="(row, index) in rows"
            :key="row[rowKey]"
            class="adt-row"
            :class="{ 'is-clickable': clickable, 'is-selected': isSelected(row) }"
            :tabindex="clickable ? 0 : undefined"
            @click="clickable && $emit('row-click', row)"
            @keydown.enter="clickable && $emit('row-click', row)"
          >
            <td v-if="selectable" class="adt-select" @click.stop>
              <input
                type="checkbox"
                :aria-label="`Selecionar linha ${index + 1}`"
                :checked="isSelected(row)"
                @change="toggleRow(row, $event.target.checked)"
              />
            </td>
            <td
              v-for="col in columns"
              :key="col.key"
              :data-label="col.label"
              :class="`align-${col.align || 'left'}`"
            >
              <slot :name="`cell-${col.key}`" :row="row" :index="index">
                {{ row[col.key] ?? '—' }}
              </slot>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <AppPagination
      v-if="!loading && !error && pagination && pagination.pages > 1"
      class="adt-pagination"
      :current-page="pagination.page"
      :total-pages="pagination.pages"
      :total-items="pagination.total"
      :items-on-page="rows.length"
      @page-changed="$emit('page-change', $event)"
    />
  </div>
</template>

<script setup>
/**
 * Tabela padrão do admin, no mesmo visual da tabela de Pacientes do crm-clinica.
 * Todas as páginas do admin devem usar este componente. Ver docs/TABELA_PADRAO.md.
 */
import { computed } from 'vue'
import { Inbox, ServerCrash, RefreshCw } from 'lucide-vue-next'
import AppButton from '@/components/global/AppButton.vue'
import AppPagination from '@/components/global/AppPagination.vue'
import AppEmptyState from '@/components/global/AppEmptyState.vue'
import SkeletonLoader from '@/components/global/SkeletonLoader.vue'

const props = defineProps({
  // [{ key, label, width?: '120px', align?: 'left'|'center'|'right', skeletonWidth? }]
  columns: { type: Array, required: true },
  rows: { type: Array, default: () => [] },
  rowKey: { type: String, default: '_id' },
  loading: { type: Boolean, default: false },
  skeletonRows: { type: Number, default: 8 },
  // Altura máxima da área de linhas. A tabela nunca cria rolagem na página: o corpo rola
  // por dentro (cabeçalho fixo) e a paginação fica sempre visível. Ajuste só se houver
  // conteúdo extra acima da tabela.
  height: { type: String, default: 'calc(100vh - 21rem)' },
  clickable: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  selectedKeys: { type: Array, default: () => [] },
  pagination: { type: Object, default: null }, // { page, pages, total }
  emptyTitle: { type: String, default: 'Nenhum resultado encontrado' },
  emptyText: { type: String, default: 'Tente ajustar os filtros ou verifique mais tarde.' },
  emptyIcon: { type: [Object, Function], default: () => Inbox },
  // Mensagem de erro de carregamento: mostra o estado de erro com "Tentar de novo" (emite `retry`).
  error: { type: String, default: '' },
  errorTitle: { type: String, default: 'Não foi possível carregar os dados' },
})

const emit = defineEmits(['row-click', 'page-change', 'update:selectedKeys', 'retry'])

const isSelected = (row) => props.selectedKeys.includes(row[props.rowKey])
const isEmpty = computed(() => !props.loading && (props.rows.length === 0 || !!props.error))
const allSelected = computed(() => props.rows.length > 0 && props.rows.every(isSelected))
const someSelected = computed(() => props.rows.some(isSelected) && !allSelected.value)

function toggleRow(row, checked) {
  const keys = new Set(props.selectedKeys)
  if (checked) keys.add(row[props.rowKey])
  else keys.delete(row[props.rowKey])
  emit('update:selectedKeys', [...keys])
}
function toggleAll(checked) {
  const keys = new Set(props.selectedKeys)
  for (const row of props.rows) {
    if (checked) keys.add(row[props.rowKey])
    else keys.delete(row[props.rowKey])
  }
  emit('update:selectedKeys', [...keys])
}
</script>

<style scoped>
.app-data-table { display: flex; flex-direction: column; width: 100%; background: var(--branco); border: 1px solid var(--borda-superficie); border-radius: var(--radius-lg); overflow: hidden; }
.adt-filters { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; padding: 1rem 1.25rem; border-bottom: 1px solid var(--borda-separacao); }
.adt-scroll { min-height: 16rem; overflow: auto; }
.adt-scroll.is-empty { min-height: 0; overflow: hidden; }
.adt-table { width: 100%; border-collapse: collapse; }
.adt-table th, .adt-table td { padding: 0.75rem 1.25rem; height: 60px; text-align: left; vertical-align: middle; border-top: 1px solid var(--borda-separacao); font-size: 0.875rem; color: var(--slate-700); }
.adt-table th {
  position: sticky; top: 0; z-index: 1; height: 42px; padding-top: 0; padding-bottom: 0; border-top: 0;
  background: #f9fafb; color: var(--slate-500); font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; white-space: nowrap;
  box-shadow: inset 0 -1px var(--borda-separacao);
}
.adt-table tbody tr:first-child td { border-top: 0; }
.adt-table .align-center { text-align: center; }
.adt-table .align-right { text-align: right; }
.adt-select { width: 48px; padding-right: 0.5rem !important; }
.adt-select input { width: 16px; height: 16px; cursor: pointer; accent-color: var(--azul-principal); }
.adt-row:hover { background: #fbfcfe; }
.adt-row.is-clickable { cursor: pointer; }
.adt-row.is-clickable:hover, .adt-row.is-clickable:focus-visible, .adt-row.is-selected { background: var(--azul-50); outline: none; }
.adt-table td.adt-state { padding: 0; height: auto; white-space: normal; }
.adt-pagination { border-top: 1px solid var(--borda-separacao); }

/* Celular: cada linha vira um cartão (2 colunas, primeira célula ocupa a largura toda). */
@media (max-width: 720px) {
  .app-data-table { background: transparent; border: 0; border-radius: 0; overflow: visible; }
  .adt-filters { padding: 0 0 0.75rem; border: 0; }
  .adt-scroll { max-height: none !important; overflow: visible; min-height: 0; }
  .adt-table thead { display: none; }
  .adt-table, .adt-table tbody { display: flex; flex-direction: column; gap: 0.625rem; }
  .adt-table tbody tr { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.625rem 0.75rem; padding: 0.875rem; background: var(--branco); border: 1px solid var(--borda-superficie); border-radius: var(--radius-card); }
  .adt-table td { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; height: auto; padding: 0; border: 0; text-align: left !important; min-width: 0; overflow-wrap: anywhere; }
  .adt-table td:first-child, .adt-table td.adt-select + td { grid-column: 1 / -1; }
  .adt-table td.adt-select { display: none; }
  .adt-table td[data-label]::before { content: attr(data-label); font-size: 0.6875rem; font-weight: 600; color: var(--slate-500); text-transform: uppercase; letter-spacing: 0.04em; }
  .adt-table td:first-child[data-label]::before { display: none; }
  .adt-table td[data-label=""]::before { display: none; }
  .adt-table tbody tr:has(td.adt-state) { display: block; padding: 0; }
  .adt-pagination { border: 0; background: transparent; }
}
</style>
