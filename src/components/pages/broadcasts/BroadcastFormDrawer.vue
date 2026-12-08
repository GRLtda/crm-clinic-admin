<template>
  <SideDrawer size="lg" title="Novo disparo" subtitle="A mesma mensagem vai para cada dono, um de cada vez, pelo WhatsApp da plataforma." @close="close">
    <form class="bf-body" novalidate @submit.prevent="openConfirm">
      <!-- 1. Mensagem -->
      <section class="bf-section" aria-labelledby="bf-s1">
        <h3 id="bf-s1" class="bf-step">1. Mensagem</h3>
        <div class="ad-field">
          <label class="ad-label" for="bf-message">Texto que os donos vão receber</label>
          <textarea
            id="bf-message"
            ref="messageRef"
            v-model="form.message"
            class="ad-control bf-textarea"
            rows="4"
            :maxlength="MESSAGE_MAX"
            placeholder="Ex.: Olá! Temos uma novidade importante para a sua clínica…"
            :aria-invalid="Boolean(errors.message)"
            aria-describedby="bf-message-hint"
            @input="clear('message'); autoGrow()"
          />
          <p v-if="errors.message" class="ad-field-error"><CircleAlert :size="14" aria-hidden="true" />{{ errors.message }}</p>
          <div v-else id="bf-message-hint" class="ad-between ad-hint">
            <span>Use *asteriscos* para negrito, como no WhatsApp.</span>
            <span class="ad-num">{{ form.message.length.toLocaleString('pt-BR') }} de {{ MESSAGE_MAX.toLocaleString('pt-BR') }} caracteres</span>
          </div>
        </div>
        <div v-if="form.message.trim()" class="bf-wa" aria-label="Prévia da mensagem no WhatsApp">
          <span class="bf-wa-tag">Prévia no WhatsApp</span>
          <!-- eslint-disable-next-line vue/no-v-html -- texto escapado antes de aplicar *negrito* e _itálico_ -->
          <div class="bf-wa-bubble"><span v-html="messageHtml" /><span class="bf-wa-meta">{{ nowClock }}</span></div>
        </div>
      </section>

      <!-- 2. Público -->
      <fieldset class="bf-section">
        <legend class="bf-step">2. Quem recebe</legend>
        <p class="ad-hint">Situação da assinatura da clínica. O número é de donos com telefone cadastrado.</p>
        <div v-if="audienceLoading" class="bf-audience">
          <SkeletonLoader v-for="n in 8" :key="n" width="100%" height="60px" radius="12px" />
        </div>
        <AppAlert v-else-if="audienceError" tone="error" title="Não conseguimos contar os donos de cada grupo.">
          {{ audienceError }} A mensagem que você escreveu continua aqui.
          <template #actions><button type="button" class="ad-btn sm" @click="loadAudience">Tentar de novo</button></template>
        </AppAlert>
        <div v-else class="bf-audience">
          <label
            v-for="option in AUDIENCE_OPTIONS"
            :key="option.value"
            class="bf-option"
            :class="{ selected: form.statuses.includes(option.value), empty: !countOf(option.value).withPhone }"
          >
            <input
              v-model="form.statuses"
              type="checkbox"
              :value="option.value"
              :aria-label="`${option.label}: ${countOf(option.value).withPhone} donos com telefone`"
              :disabled="!countOf(option.value).withPhone && !form.statuses.includes(option.value)"
              @change="clear('audience.subscriptionStatuses')"
            />
            <span class="bf-option-text">
              <span class="bf-option-line"><b>{{ option.label }}</b><span class="bf-option-count ad-num">{{ countOf(option.value).withPhone.toLocaleString('pt-BR') }}</span></span>
              <small>{{ option.hint }}</small>
            </span>
          </label>
        </div>
        <p v-if="errors['audience.subscriptionStatuses']" class="ad-field-error"><CircleAlert :size="14" aria-hidden="true" />{{ errors['audience.subscriptionStatuses'] }}</p>
      </fieldset>

      <!-- 3. Janela de tempo -->
      <fieldset class="bf-section">
        <legend class="bf-step">3. Janela de tempo entre as pessoas</legend>
        <p class="ad-hint">Entre um envio e outro o sistema sorteia uma espera dentro desta janela. Ritmo irregular parece gente digitando, e o WhatsApp não bloqueia o número.</p>
        <div class="ad-toolbar" role="group" aria-label="Atalhos de janela de tempo">
          <button
            v-for="preset in INTERVAL_PRESETS"
            :key="preset.key"
            type="button"
            class="ad-chip bf-preset"
            :class="{ 'is-active': isPreset(preset) }"
            :aria-pressed="isPreset(preset)"
            @click="applyPreset(preset)"
          >
            <b>{{ preset.label }}</b> <span class="ad-num">{{ preset.minSeconds }}–{{ preset.maxSeconds }} s</span>
          </button>
        </div>
        <div class="ad-grid ad-grid-2">
          <FormInput
            v-model="form.minSeconds"
            type="number"
            label="Espera mínima (segundos)"
            :min="INTERVAL_LIMITS.minSeconds"
            :max="INTERVAL_LIMITS.maxSeconds"
            :error="errors['interval.minSeconds']"
            :hint="`A partir de ${INTERVAL_LIMITS.minSeconds} s`"
            @update:model-value="clear('interval.minSeconds')"
          />
          <FormInput
            v-model="form.maxSeconds"
            type="number"
            label="Espera máxima (segundos)"
            :min="INTERVAL_LIMITS.minSeconds"
            :max="INTERVAL_LIMITS.maxSeconds"
            :error="errors['interval.maxSeconds']"
            :hint="`Até ${INTERVAL_LIMITS.maxSeconds} s (15 min)`"
            @update:model-value="clear('interval.maxSeconds')"
          />
        </div>
        <AppAlert v-if="isFastInterval" tone="warning" title="Espera curta aumenta o risco de bloqueio.">
          Com menos de 45 s entre as pessoas o WhatsApp pode tratar o número como robô. Prefira o Equilibrado para listas grandes.
        </AppAlert>
      </fieldset>

      <!-- 4. Prévia -->
      <section class="bf-preview" aria-labelledby="bf-s4">
        <div class="ad-between bf-preview-head">
          <h3 id="bf-s4" class="bf-step">4. Prévia do disparo</h3>
          <button type="button" class="ad-btn sm" :disabled="!canPreview || previewLoading" @click="loadPreview">
            <Shuffle :size="15" aria-hidden="true" /> Sortear de novo
          </button>
        </div>

        <p v-if="!canPreview" class="ad-hint">Escolha quem recebe e uma janela de tempo válida para ver a estimativa.</p>
        <div v-else-if="previewLoading && !preview" class="bf-preview-body">
          <div class="bf-stats"><SkeletonLoader v-for="n in 4" :key="n" width="100%" height="58px" radius="12px" /></div>
          <SkeletonLoader width="100%" height="180px" radius="12px" />
        </div>
        <AppAlert v-else-if="previewError" tone="error" title="A prévia não carregou.">
          {{ previewError }} Suas escolhas continuam aqui.
          <template #actions><button type="button" class="ad-btn sm" @click="loadPreview">Tentar de novo</button></template>
        </AppAlert>
        <div v-else-if="preview" class="bf-preview-body" :class="{ dim: previewLoading }" :aria-busy="previewLoading">
          <span v-if="previewLoading" class="bf-updating" role="status"><Loader2 :size="12" class="icon-spin" aria-hidden="true" /> Atualizando prévia</span>
          <div class="bf-stats">
            <div class="bf-stat"><span>Pessoas</span><strong class="ad-num bf-stat-big">{{ preview.recipients.toLocaleString('pt-BR') }}</strong></div>
            <div class="bf-stat"><span>Duração estimada</span><strong>{{ durationRange }}</strong></div>
            <div class="bf-stat"><span>Início</span><strong>Assim que criar</strong></div>
            <div class="bf-stat"><span>Término previsto</span><strong>{{ endRange }}</strong></div>
          </div>
          <ul v-if="preview.withoutPhone || preview.duplicates" class="bf-notes">
            <li v-if="preview.withoutPhone"><i class="ad-dot warn" aria-hidden="true" />{{ plural(preview.withoutPhone, 'clínica sem telefone fica de fora', 'clínicas sem telefone ficam de fora') }}.</li>
            <li v-if="preview.duplicates"><i class="ad-dot" aria-hidden="true" />{{ plural(preview.duplicates, 'telefone repetido recebe uma vez só', 'telefones repetidos recebem uma vez só') }}.</li>
          </ul>
          <p v-if="!preview.recipients" class="ad-field-error"><CircleAlert :size="14" aria-hidden="true" />Nenhuma pessoa com telefone nessas situações. Escolha outras.</p>
          <template v-else>
            <div class="bf-ruler-wrap">
              <span class="bf-eyebrow">Ritmo das {{ preview.sample.length }} primeiras pessoas</span>
              <div class="bf-ruler" aria-hidden="true">
                <i class="bf-ruler-line" />
                <i v-for="item in preview.sample" :key="item.order" class="bf-ruler-dot" :class="{ first: !item.offsetMs }" :style="{ left: rulerPos(item) }" />
                <span class="bf-ruler-start">agora</span>
                <span v-if="sampleSpan" class="bf-ruler-end">+{{ formatDuration(sampleSpan) }}</span>
              </div>
            </div>
            <ol class="bf-timeline">
              <li v-for="item in preview.sample" :key="item.order">
                <span class="bf-time ad-num">{{ item.offsetMs ? `+${formatDuration(item.offsetMs)}` : 'agora' }}</span>
                <i class="bf-tl-dot" :class="{ first: !item.offsetMs }" aria-hidden="true" />
                <span class="bf-who">{{ item.clinicName || 'Clínica sem nome' }} <small>({{ item.ownerName }})</small></span>
                <span class="bf-gap ad-num">
                  <i v-if="item.gapMs" class="bf-gap-bar" :style="{ width: gapWidth(item) }" aria-hidden="true" />
                  {{ item.gapMs ? `espera ${formatDuration(item.gapMs)}` : 'na hora' }}
                </span>
              </li>
            </ol>
            <p v-if="preview.recipients > preview.sample.length" class="ad-hint bf-more">
              e mais {{ (preview.recipients - preview.sample.length).toLocaleString('pt-BR') }} pessoas, cada uma com espera sorteada.
            </p>
          </template>
        </div>
      </section>
    </form>

    <template #footer>
      <div class="bf-foot">
        <AppAlert v-if="formError" tone="error" class="bf-foot-error">{{ formError }}</AppAlert>
        <footer class="bf-footer">
          <button type="button" class="ad-btn" :disabled="submitting" @click="close">Cancelar</button>
          <button type="button" class="ad-btn pri" :disabled="submitting" @click="openConfirm">Revisar disparo</button>
        </footer>
      </div>
    </template>
  </SideDrawer>

  <AppModal
    :show="confirmOpen"
    width="560px"
    :title="`Iniciar disparo para ${(preview?.recipients ?? 0).toLocaleString('pt-BR')} pessoas?`"
    subtitle="Confira tudo antes. Depois de iniciado, a mensagem não pode ser editada."
    :icon="Send"
    tone="warning"
    @close="confirmOpen = false"
  >
    <div class="bf-confirm">
      <!-- eslint-disable-next-line vue/no-v-html -- texto escapado antes de aplicar *negrito* e _itálico_ -->
      <p class="bf-quote" v-html="messageHtml" />
      <dl class="bf-confirm-kv">
        <dt>Público</dt><dd>{{ audienceLabel(form.statuses) }} · {{ (preview?.recipients ?? 0).toLocaleString('pt-BR') }} pessoas</dd>
        <dt>Janela de tempo</dt><dd>{{ presetName }}{{ form.minSeconds }} a {{ form.maxSeconds }} s entre cada pessoa</dd>
        <dt>Duração estimada</dt><dd>{{ durationRange }} · termina {{ endRange }}</dd>
      </dl>
      <AppAlert tone="info">O envio roda no servidor: você pode fechar esta página. Dá para pausar ou cancelar a qualquer momento em Acompanhar disparo.</AppAlert>
    </div>
    <template #footer>
      <button type="button" class="ad-btn" :disabled="submitting" @click="confirmOpen = false">Voltar</button>
      <button type="button" class="ad-btn pri" :disabled="submitting" :aria-busy="submitting" @click="submit">
        <Loader2 v-if="submitting" :size="16" class="icon-spin" aria-hidden="true" />
        {{ submitting ? 'Criando…' : 'Iniciar disparo' }}
      </button>
    </template>
  </AppModal>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { CircleAlert, Loader2, Send, Shuffle } from 'lucide-vue-next'
import SideDrawer from '@/components/global/SideDrawer.vue'
import AppModal from '@/components/global/AppModal.vue'
import AppAlert from '@/components/global/AppAlert.vue'
import FormInput from '@/components/global/FormInput.vue'
import SkeletonLoader from '@/components/global/SkeletonLoader.vue'
import {
  AUDIENCE_OPTIONS, DEFAULT_INTERVAL, INTERVAL_LIMITS, INTERVAL_PRESETS,
  audienceLabel, createBroadcast, errorMessage, formatDuration, formatTime, getAudience, newRequestKey, previewBroadcast,
  whatsappHtml,
} from '@/utils/broadcasts'

const MESSAGE_MAX = 4096
const emit = defineEmits(['close', 'created'])

const form = reactive({ message: '', statuses: ['active', 'past_due'], ...DEFAULT_INTERVAL })
const errors = reactive({})
const formError = ref('')
const messageRef = ref(null)

const audience = ref([])
const audienceLoading = ref(true)
const audienceError = ref('')

const preview = ref(null)
const previewLoading = ref(false)
const previewError = ref('')

const confirmOpen = ref(false)
const submitting = ref(false)
// Mesma chave nas novas tentativas deste envio: clique duplo não cria dois disparos.
let requestKey = newRequestKey()
let previewTimer = null
let previewSeq = 0

const countOf = (status) => audience.value.find((a) => a.status === status) || { clinics: 0, withPhone: 0 }
const minS = computed(() => Number(form.minSeconds))
const maxS = computed(() => Number(form.maxSeconds))
const isPreset = (p) => minS.value === p.minSeconds && maxS.value === p.maxSeconds
const presetName = computed(() => {
  const p = INTERVAL_PRESETS.find(isPreset)
  return p ? `${p.label}, ` : ''
})
const plural = (n, one, many) => `${n.toLocaleString('pt-BR')} ${n === 1 ? one : many}`
const messageHtml = computed(() => whatsappHtml(form.message.trim()))
const nowClock = formatTime(new Date().toISOString())

// Régua da prévia: cada ponto fica na posição do tempo acumulado; vãos desiguais mostram o sorteio.
const sampleSpan = computed(() => preview.value?.sample?.reduce((max, i) => Math.max(max, i.offsetMs || 0), 0) || 0)
const maxGap = computed(() => preview.value?.sample?.reduce((max, i) => Math.max(max, i.gapMs || 0), 0) || 1)
const rulerPos = (item) => `${sampleSpan.value ? ((item.offsetMs || 0) / sampleSpan.value) * 100 : 0}%`
const gapWidth = (item) => `${Math.max(6, Math.round(((item.gapMs || 0) / maxGap.value) * 48))}px`

function intervalErrors() {
  const out = {}
  if (!Number.isInteger(minS.value) || minS.value < INTERVAL_LIMITS.minSeconds) out['interval.minSeconds'] = `A espera mínima é de ${INTERVAL_LIMITS.minSeconds} segundos, para proteger o número.`
  else if (minS.value > INTERVAL_LIMITS.maxSeconds) out['interval.minSeconds'] = `Use no máximo ${INTERVAL_LIMITS.maxSeconds} segundos.`
  if (!Number.isInteger(maxS.value) || maxS.value > INTERVAL_LIMITS.maxSeconds) out['interval.maxSeconds'] = `A espera máxima é de ${INTERVAL_LIMITS.maxSeconds} segundos (15 min).`
  else if (maxS.value - minS.value < INTERVAL_LIMITS.minSpreadSeconds) out['interval.maxSeconds'] = `Deixe pelo menos ${INTERVAL_LIMITS.minSpreadSeconds} segundos entre a mínima e a máxima, para os tempos nunca ficarem iguais.`
  return out
}

const canPreview = computed(() => form.statuses.length > 0 && !Object.keys(intervalErrors()).length)
const isFastInterval = computed(() => canPreview.value && minS.value < 45)

const durationRange = computed(() => {
  if (!preview.value) return '—'
  const { minMs, maxMs } = preview.value.estimate
  if (!maxMs) return 'Imediato (1 pessoa)'
  return `${formatDuration(minMs)} a ${formatDuration(maxMs)}`
})
const endRange = computed(() => {
  if (!preview.value) return '—'
  const { earliest, latest } = preview.value.endsBetween
  const a = formatTime(earliest)
  const b = formatTime(latest)
  return a === b ? `por volta de ${a}` : `entre ${a} e ${b}`
})

function clear(key) {
  delete errors[key]
  formError.value = ''
}

function autoGrow() {
  const el = messageRef.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

function applyPreset(preset) {
  form.minSeconds = preset.minSeconds
  form.maxSeconds = preset.maxSeconds
  clear('interval.minSeconds')
  clear('interval.maxSeconds')
}

async function loadAudience() {
  audienceLoading.value = true
  audienceError.value = ''
  try {
    const { data } = await getAudience()
    audience.value = data.statuses
  } catch (error) {
    audienceError.value = errorMessage(error, 'carregar as situações de assinatura')
  } finally {
    audienceLoading.value = false
  }
}

async function loadPreview() {
  if (!canPreview.value) return
  const seq = ++previewSeq
  previewLoading.value = true
  previewError.value = ''
  try {
    const { data } = await previewBroadcast({
      audience: { subscriptionStatuses: form.statuses },
      interval: { minSeconds: minS.value, maxSeconds: maxS.value },
    })
    if (seq === previewSeq) preview.value = data
  } catch (error) {
    if (seq !== previewSeq) return
    const fields = error?.response?.data?.fields
    if (fields) Object.assign(errors, fields)
    previewError.value = errorMessage(error, 'calcular a prévia')
  } finally {
    if (seq === previewSeq) previewLoading.value = false
  }
}

watch(
  () => [form.statuses.join(','), form.minSeconds, form.maxSeconds],
  () => {
    clearTimeout(previewTimer)
    if (!canPreview.value) return
    previewTimer = setTimeout(loadPreview, 400)
  },
)

function validate() {
  Object.keys(errors).forEach((k) => delete errors[k])
  if (!form.message.trim()) errors.message = 'Escreva a mensagem antes de revisar o disparo.'
  if (!form.statuses.length) errors['audience.subscriptionStatuses'] = 'Escolha pelo menos um grupo com donos que tenham telefone.'
  Object.assign(errors, intervalErrors())
  if (!errors['audience.subscriptionStatuses'] && preview.value && !preview.value.recipients) {
    errors['audience.subscriptionStatuses'] = 'Nenhuma clínica com telefone do dono nessas situações.'
  }
  return !Object.keys(errors).length
}

function openConfirm() {
  formError.value = ''
  if (!validate()) return
  if (!preview.value) {
    loadPreview()
    formError.value = 'Aguarde a prévia do disparo terminar de calcular e revise de novo.'
    return
  }
  confirmOpen.value = true
}

async function submit() {
  submitting.value = true
  formError.value = ''
  try {
    const { data } = await createBroadcast(
      {
        message: form.message.trim(),
        audience: { subscriptionStatuses: form.statuses },
        interval: { minSeconds: minS.value, maxSeconds: maxS.value },
      },
      requestKey,
    )
    requestKey = newRequestKey()
    confirmOpen.value = false
    emit('created', data)
  } catch (error) {
    confirmOpen.value = false
    const data = error?.response?.data
    if (data?.fields) Object.assign(errors, data.fields)
    formError.value = errorMessage(error, 'criar o disparo')
    // Erro de validação ou regra: a próxima tentativa, com dados corrigidos, usa outra chave.
    if (error?.response?.status && error.response.status < 500) requestKey = newRequestKey()
  } finally {
    submitting.value = false
  }
}

function close() {
  if (!submitting.value) emit('close')
}

onMounted(async () => {
  await loadAudience()
  loadPreview()
  nextTick(autoGrow)
})
onUnmounted(() => clearTimeout(previewTimer))
</script>

<style scoped>
.bf-body { display: flex; flex-direction: column; gap: 1.75rem; }
.bf-section { display: flex; flex-direction: column; gap: 0.625rem; margin: 0; padding: 0; border: 0; min-width: 0; }
.bf-step { margin: 0; padding: 0; font-size: 0.9375rem; font-weight: 600; color: var(--slate-900); }
fieldset.bf-section > legend { margin-bottom: 0.625rem; }
.bf-section > .ad-hint { margin: 0; line-height: 1.45; }
.bf-textarea { resize: none; overflow: hidden; min-height: 104px; line-height: 1.5; }

.bf-wa { display: flex; flex-direction: column; align-items: flex-end; gap: 0.375rem; padding: 0.875rem 1rem; border-radius: var(--radius-md); background: var(--whatsapp-fundo); }
.bf-wa-tag { align-self: center; padding: 2px 8px; border-radius: var(--radius-xs); background: var(--branco); font-size: 0.6875rem; color: var(--whatsapp-meta); }
.bf-wa-bubble { max-width: 82%; padding: 0.5rem 0.625rem 0.375rem; border-radius: 10px 2px 10px 10px; background: var(--whatsapp-balao); color: var(--whatsapp-texto); font-size: 0.875rem; line-height: 1.45; white-space: pre-wrap; overflow-wrap: anywhere; }
.bf-wa-meta { display: block; text-align: right; font-size: 0.6875rem; color: var(--whatsapp-meta); margin-top: 2px; }

.bf-audience { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.5rem; }
.bf-option {
  display: flex; align-items: flex-start; gap: 0.625rem; min-height: 60px; padding: 0.625rem 0.75rem; box-sizing: border-box;
  border: 1px solid var(--borda-superficie); border-radius: var(--radius-md); background: var(--branco); cursor: pointer;
}
.bf-option:hover { border-color: var(--borda-hover); }
.bf-option:focus-within { border-color: var(--borda-foco); box-shadow: var(--shadow-foco); }
.bf-option.selected { border-color: var(--azul-principal); background: var(--azul-50); }
.bf-option.empty:not(.selected) { opacity: 0.5; cursor: not-allowed; }
.bf-option input { margin-top: 2px; }
.bf-option-text { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1; }
.bf-option-line { display: flex; justify-content: space-between; gap: 0.5rem; }
.bf-option-text b { font-size: 0.875rem; font-weight: 500; color: var(--slate-900); }
.bf-option-text small { font-size: 0.75rem; color: var(--slate-500); line-height: 1.35; }
.bf-option-count { font-size: 0.875rem; font-weight: 600; color: var(--slate-700); }
.bf-preset { min-height: 36px; }
.bf-preset span { color: var(--slate-500); }

.bf-preview { position: relative; display: flex; flex-direction: column; gap: 1rem; padding: 1.25rem; border: 1px solid var(--azul-200); border-radius: var(--radius-lg); background: var(--azul-50); }
.bf-preview-head { align-items: center; }
.bf-preview-body { display: flex; flex-direction: column; gap: 1rem; transition: opacity .2s; }
.bf-preview-body.dim > :not(.bf-updating) { opacity: 0.45; }
.bf-updating { position: absolute; top: 1.25rem; right: 9.5rem; display: inline-flex; align-items: center; gap: 0.375rem; padding: 3px 10px; border-radius: var(--radius-pill); border: 1px solid var(--azul-200); background: var(--branco); font-size: 0.75rem; font-weight: 600; color: var(--azul-principal); }
.bf-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.625rem; }
.bf-stat { display: flex; flex-direction: column; gap: 2px; padding: 0.625rem 0.75rem; border: 1px solid var(--borda-superficie); border-radius: var(--radius-md); background: var(--branco); min-width: 0; }
.bf-stat span { font-size: 0.75rem; color: var(--slate-500); }
.bf-stat strong { font-size: 0.875rem; font-weight: 600; color: var(--slate-900); line-height: 1.35; }
.bf-stat .bf-stat-big { font-size: 1.25rem; }
.bf-notes { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.375rem; font-size: 0.8125rem; color: var(--slate-600); }
.bf-notes li { display: flex; align-items: center; gap: 0.5rem; }
.bf-notes .ad-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--slate-500); }
.bf-notes .ad-dot.warn { background: var(--atencao-texto); }

.bf-eyebrow { font-size: 0.75rem; font-weight: 600; letter-spacing: 0.03em; text-transform: uppercase; color: var(--slate-500); }
.bf-ruler-wrap { display: flex; flex-direction: column; gap: 0.375rem; }
.bf-ruler { position: relative; height: 40px; margin: 0 7px; }
.bf-ruler-line { position: absolute; left: 0; right: 0; top: 13px; height: 2px; background: var(--azul-100); }
.bf-ruler-dot { position: absolute; top: 7px; width: 14px; height: 14px; margin-left: -7px; border-radius: 50%; border: 2px solid var(--branco); box-sizing: border-box; background: var(--azul-300); transition: left .5s ease; }
.bf-ruler-dot.first { background: var(--azul-principal); }
.bf-ruler-start, .bf-ruler-end { position: absolute; top: 26px; font-size: 0.6875rem; color: var(--slate-500); }
.bf-ruler-start { left: -7px; }
.bf-ruler-end { right: -7px; }

.bf-timeline { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
.bf-timeline li { display: grid; grid-template-columns: 92px 18px minmax(0, 1fr) auto; align-items: center; gap: 0.625rem; min-height: 34px; font-size: 0.8125rem; }
.bf-time { font-weight: 600; color: var(--slate-900); text-align: right; }
.bf-tl-dot { justify-self: center; width: 8px; height: 8px; border-radius: 50%; background: var(--azul-300); }
.bf-tl-dot.first { background: var(--azul-principal); }
.bf-who { color: var(--slate-700); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bf-who small { font-size: 0.8125rem; color: var(--slate-500); }
.bf-gap { display: inline-flex; align-items: center; gap: 0.375rem; font-size: 0.75rem; color: var(--slate-500); white-space: nowrap; }
.bf-gap-bar { display: block; height: 4px; border-radius: 2px; background: var(--azul-200); }
.bf-more { margin: 0; padding-left: calc(92px + 18px + 1.25rem); }

.bf-foot { display: flex; flex-direction: column; }
.bf-foot-error { margin: 0.875rem 1.5rem 0; }
.bf-footer { display: flex; justify-content: space-between; gap: 0.625rem; padding: 1rem 1.5rem; }

.bf-confirm { display: flex; flex-direction: column; gap: 1rem; }
.bf-quote { margin: 0; padding: 0.875rem 1rem; border: 1px solid var(--borda-superficie); border-radius: var(--radius-md); background: var(--slate-50); white-space: pre-wrap; font-size: 0.875rem; color: var(--slate-900); line-height: 1.5; max-height: 200px; overflow-y: auto; }
.bf-confirm-kv { display: grid; grid-template-columns: 140px minmax(0, 1fr); gap: 0.625rem 1rem; margin: 0; font-size: 0.875rem; }
.bf-confirm-kv dt { color: var(--slate-500); }
.bf-confirm-kv dd { margin: 0; color: var(--slate-900); }

.icon-spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .icon-spin { animation: none; } .bf-ruler-dot { transition: none; } }
@media (max-width: 720px) {
  .bf-audience { grid-template-columns: 1fr; }
  .bf-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .bf-timeline li { grid-template-columns: 84px minmax(0, 1fr); align-items: start; padding: 0.25rem 0; }
  .bf-tl-dot { display: none; }
  .bf-gap { grid-column: 2; }
  .bf-more { padding-left: 0; }
  .bf-updating { position: static; align-self: flex-start; }
  .bf-footer .ad-btn { flex: 1; justify-content: center; min-height: 44px; }
  .bf-footer .ad-btn.pri { flex: 1.6; }
  .bf-confirm-kv { grid-template-columns: minmax(0, 1fr); gap: 0.125rem; }
  .bf-confirm-kv dd { margin-bottom: 0.5rem; }
}
</style>
