<template>
  <div class="wr" :class="[`wr-${size}`, { paused }]" :style="{ width: `${box}px`, height: `${box}px` }">
    <svg :width="box" :height="box" :viewBox="`0 0 ${box} ${box}`" aria-hidden="true">
      <circle class="wr-track" :cx="box / 2" :cy="box / 2" :r="radius" fill="none" :stroke-width="stroke" />
      <circle
        class="wr-fill"
        :cx="box / 2"
        :cy="box / 2"
        :r="radius"
        fill="none"
        :stroke-width="stroke"
        stroke-linecap="round"
        :stroke-dasharray="circumference"
        :stroke-dashoffset="offset"
        :transform="`rotate(-90 ${box / 2} ${box / 2})`"
      />
    </svg>
    <div v-if="$slots.default" class="wr-center"><slot /></div>
  </div>
</template>

<script setup>
// Anel de espera dos Disparos: esvazia até o próximo envio. Decorativo (aria-hidden);
// o texto ao lado ou no centro é a informação. Ver docs/DISPAROS.md.
import { computed } from 'vue'

const props = defineProps({
  /** Fração da espera que já passou, de 0 a 1. */
  progress: { type: Number, default: 0 },
  size: { type: String, default: 'sm', validator: (v) => ['sm', 'lg'].includes(v) },
  paused: { type: Boolean, default: false },
})

const box = computed(() => (props.size === 'lg' ? 148 : 44))
const stroke = computed(() => (props.size === 'lg' ? 10 : 4))
const radius = computed(() => (box.value - stroke.value) / 2 - 1)
const circumference = computed(() => 2 * Math.PI * radius.value)
const offset = computed(() => {
  const p = Math.min(1, Math.max(0, props.progress || 0))
  return (circumference.value * p).toFixed(1)
})
</script>

<style scoped>
.wr { position: relative; flex: none; }
.wr svg { display: block; }
.wr-track { stroke: var(--azul-50); }
.wr-sm .wr-track { stroke: var(--slate-200); }
.wr-fill { stroke: var(--azul-principal); transition: stroke-dashoffset 1s linear; }
.paused .wr-fill { stroke: var(--slate-300); }
.wr-center { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
@media (prefers-reduced-motion: reduce) { .wr-fill { transition: none; } }
</style>
