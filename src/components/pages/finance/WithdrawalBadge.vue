<template>
  <span
    class="withdrawal-badge"
    :class="`tone-${info.tone}`"
    :aria-label="`CDC art. 49: ${info.label}`"
    :title="compact ? info.label : undefined"
  >
    <span class="dot" aria-hidden="true"></span>
    {{ compact ? info.short : info.label }}
  </span>
</template>

<script setup>
/** Selo do direito de arrependimento (CDC art. 49) calculado pela API. */
import { computed } from 'vue'
import { withdrawalInfo } from '@/utils/finance'

const props = defineProps({
  // { eligible, contractedAt, deadline, daysRemaining, kind? }
  withdrawal: { type: Object, default: null },
  compact: { type: Boolean, default: false },
})

const info = computed(() => withdrawalInfo(props.withdrawal))
</script>

<style scoped>
.withdrawal-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
  white-space: nowrap;
}
.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}
.tone-success { background: var(--sucesso-fundo); color: var(--sucesso-texto); }
.tone-neutral { background: var(--slate-100); color: var(--slate-600); }
</style>
