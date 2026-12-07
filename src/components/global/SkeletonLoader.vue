<template>
  <span class="skeleton-loader" :style="style" aria-hidden="true"></span>
</template>

<script setup>
import { computed } from 'vue'
const props = defineProps({
  width: { type: String, default: '100%' },
  height: { type: String, default: '1em' },
  maxWidth: { type: String, default: '100%' },
  radius: { type: String, default: '8px' },
})
const style = computed(() => ({ width: props.width, height: props.height, maxWidth: props.maxWidth, borderRadius: props.radius }))
</script>

<style scoped>
.skeleton-loader { display: block; background: linear-gradient(90deg, #e2e8f0 0%, #f8fafc 50%, #e2e8f0 100%); background-size: 200% 100%; animation: shimmer 1.4s ease-in-out infinite; }
@keyframes shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .skeleton-loader { animation: none; } }
</style>
