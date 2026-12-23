<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { CircleAlert } from 'lucide-vue-next'
import SideDrawer from '@/components/global/SideDrawer.vue'
import AppAlert from '@/components/global/AppAlert.vue'
import { STAGES, TEMPERATURES, ago, createLead, failureMessage, formatPhone, responsibleOf, stageLabel, updateLead } from '@/utils/operation'

const props = defineProps({
  lead: { type: Object, default: null }, // null = lead novo
  initialStage: { type: String, default: '' }, // etapa já escolhida ao arrastar
  canWrite: Boolean,
})
const emit = defineEmits(['close', 'saved', 'open-existing'])
const toast = useToast()
const FIELDS = ['name', 'clinicName', 'specialty', 'city', 'temperature', 'nextStep', 'notes']
const original = { name: '', clinicName: '', specialty: '', city: '', temperature: 'cold', nextStep: '', notes: '' }
for (const f of FIELDS) if (props.lead?.[f]) original[f] = props.lead[f]
const form = reactive({ ...original, phone: '', stage: props.initialStage || props.lead?.stage || 'new', lostReason: props.lead?.lostReason || '' })
const saving = ref(false)
const problem = ref('') // Falha sem campo correspondente.
const errors = reactive({}) // Erro de cada campo, mostrado abaixo dele.
const SHOWN = ['name', 'phone', 'stage', 'lostReason', 'notes'] // Campos com lugar para o erro; os demais vão no aviso geral.
const existing = ref('')
const notesRef = ref(null)

// O erro sai assim que a pessoa volta a editar o campo.
for (const field of Object.keys(form)) watch(() => form[field], () => { delete errors[field]; if (field === 'phone') existing.value = '' })

// Anotações crescem com o texto.
function growNotes() {
  const el = notesRef.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight + 2}px`
}
onMounted(growNotes)

const locked = computed(() => ['trial', 'customer', 'past_due'].includes(props.lead?.accountStage))
const stageOptions = computed(() => STAGES.filter((s) => s.value === props.lead?.stage || (!s.auto && (!locked.value || s.value === 'lost'))))
const history = computed(() => [...(props.lead?.history || [])].reverse())
const when = (date) => new Date(date).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

async function save() {
  problem.value = ''
  existing.value = ''
  for (const field of Object.keys(errors)) delete errors[field]
  if (form.name.trim().length < 2) errors.name = 'Informe o nome.'
  if (!props.lead && form.phone.replace(/\D/g, '').length < 10) errors.phone = 'Informe o telefone com DDD.'
  if (form.stage === 'lost' && !form.lostReason.trim()) errors.lostReason = 'Diga por que o lead foi perdido.'
  if (Object.keys(errors).length) return
  saving.value = true
  try {
    if (props.lead) {
      // Só o que mudou aqui, para não desfazer o que outra pessoa salvou.
      const payload = Object.fromEntries(FIELDS.filter((f) => form[f] !== original[f]).map((f) => [f, form[f]]))
      if (form.stage !== props.lead.stage) payload.stage = form.stage
      if (form.stage === 'lost') payload.lostReason = form.lostReason
      await updateLead(props.lead._id, payload)
    } else {
      await createLead({ ...Object.fromEntries(FIELDS.map((f) => [f, form[f]])), phone: form.phone })
    }
    toast.success(props.lead ? 'Lead atualizado.' : 'Lead cadastrado.')
    emit('saved')
  } catch (error) {
    const known = Object.entries(error.response?.data?.fields || {}).filter(([field]) => SHOWN.includes(field) && (field !== 'phone' || !props.lead))
    Object.assign(errors, Object.fromEntries(known))
    if (!known.length) problem.value = failureMessage(error, 'O lead não foi salvo')
    existing.value = error.response?.data?.leadId || ''
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <SideDrawer :title="lead ? lead.name : 'Novo lead'" :subtitle="lead ? formatPhone(lead.phone) : 'Possível cliente do Agenda Doutor'" @close="$emit('close')">
    <form id="lead-form" class="lead-form" novalidate @submit.prevent="save">
      <AppAlert v-if="problem" tone="error" :title="problem" />
      <AppAlert v-if="lead?.optedOut" tone="warning" title="Não quer contato">Esta pessoa pediu para não receber mensagens.</AppAlert>

      <dl v-if="lead" class="ad-kv">
        <div><dt>Responsável agora</dt><dd>{{ responsibleOf(lead).label }}</dd></div>
        <div><dt>Última mensagem</dt><dd>{{ ago(lead.conversation?.lastInboundAt) }}</dd></div>
        <div><dt>Origem</dt><dd>{{ lead.source === 'whatsapp' ? 'Escreveu no WhatsApp' : 'Cadastro da equipe' }}</dd></div>
        <div><dt>Nesta etapa</dt><dd>{{ ago(lead.stageChangedAt) }}</dd></div>
      </dl>

      <fieldset :disabled="!canWrite || saving">
        <label class="ad-field"><span class="ad-label">Nome</span><input v-model="form.name" class="ad-control" maxlength="120" :aria-invalid="errors.name ? 'true' : undefined" :aria-describedby="errors.name ? 'lead-name-error' : undefined" /><span v-if="errors.name" id="lead-name-error" class="ad-field-error" role="alert"><CircleAlert :size="14" aria-hidden="true" />{{ errors.name }}</span></label>
        <div v-if="!lead" class="ad-field">
          <label class="ad-label" for="lead-phone">WhatsApp com DDD</label>
          <input id="lead-phone" v-model="form.phone" class="ad-control" type="tel" maxlength="20" placeholder="(11) 90000-0000" :aria-invalid="errors.phone ? 'true' : undefined" :aria-describedby="errors.phone ? 'lead-phone-error' : undefined" />
          <span v-if="errors.phone" id="lead-phone-error" class="ad-field-error" role="alert"><CircleAlert :size="14" aria-hidden="true" />{{ errors.phone }}</span>
          <button v-if="existing" type="button" class="ad-btn sm existing" @click="$emit('open-existing', existing)">Abrir lead</button>
        </div>
        <label v-if="lead" class="ad-field">
          <span class="ad-label">Etapa</span>
          <select v-model="form.stage" class="ad-control" name="stage" :aria-invalid="errors.stage ? 'true' : undefined" :aria-describedby="errors.stage ? 'lead-stage-error' : undefined"><option v-for="s in stageOptions" :key="s.value" :value="s.value">{{ s.label }}</option></select>
          <span class="ad-hint">“Em teste” e “Assinou” mudam sozinhas, pela conta do cliente.</span>
          <span v-if="errors.stage" id="lead-stage-error" class="ad-field-error" role="alert"><CircleAlert :size="14" aria-hidden="true" />{{ errors.stage }}</span>
        </label>
        <label v-if="form.stage === 'lost'" class="ad-field"><span class="ad-label">Motivo da perda</span><input v-model="form.lostReason" class="ad-control" name="lostReason" maxlength="200" :aria-invalid="errors.lostReason ? 'true' : undefined" :aria-describedby="errors.lostReason ? 'lead-lostReason-error' : undefined" /><span v-if="errors.lostReason" id="lead-lostReason-error" class="ad-field-error" role="alert"><CircleAlert :size="14" aria-hidden="true" />{{ errors.lostReason }}</span></label>
        <label class="ad-field">
          <span class="ad-label">Temperatura</span>
          <select v-model="form.temperature" class="ad-control"><option v-for="t in TEMPERATURES" :key="t.value" :value="t.value">{{ t.label }}</option></select>
        </label>
        <label class="ad-field"><span class="ad-label">Próximo passo</span><input v-model="form.nextStep" class="ad-control" maxlength="200" /></label>
        <div class="pair">
          <label class="ad-field"><span class="ad-label">Especialidade</span><input v-model="form.specialty" class="ad-control" maxlength="80" /></label>
          <label class="ad-field"><span class="ad-label">Cidade</span><input v-model="form.city" class="ad-control" maxlength="80" /></label>
        </div>
        <label class="ad-field"><span class="ad-label">Clínica</span><input v-model="form.clinicName" class="ad-control" maxlength="120" /></label>
        <label class="ad-field"><span class="ad-label">Anotações</span><textarea ref="notesRef" v-model="form.notes" class="ad-control notes" rows="4" maxlength="2000" :aria-invalid="errors.notes ? 'true' : undefined" :aria-describedby="errors.notes ? 'lead-notes-error' : undefined" @input="growNotes"></textarea><span v-if="errors.notes" id="lead-notes-error" class="ad-field-error" role="alert"><CircleAlert :size="14" aria-hidden="true" />{{ errors.notes }}</span></label>
      </fieldset>

      <section v-if="history.length">
        <h3 class="ad-label">Histórico</h3>
        <ol class="moves">
          <li v-for="(move, i) in history" :key="i"><span>{{ move.from ? `${stageLabel(move.from)} → ${stageLabel(move.to)}` : `Entrou em ${stageLabel(move.to)}` }}</span><small>{{ move.by }}, {{ when(move.at) }}</small></li>
        </ol>
      </section>
    </form>
    <template v-if="canWrite" #footer>
      <div class="drawer-foot">
        <button type="button" class="ad-btn" @click="$emit('close')">Cancelar</button>
        <button type="submit" form="lead-form" class="ad-btn pri" :disabled="saving">{{ saving ? 'Salvando…' : 'Salvar' }}</button>
      </div>
    </template>
  </SideDrawer>
</template>

<style scoped>
.lead-form, fieldset { display: flex; flex-direction: column; gap: 1rem; min-width: 0; }
.lead-form { gap: 1.25rem; }
fieldset { margin: 0; padding: 0; border: 0; }
.pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }
.notes { padding: 0.625rem 0.75rem; resize: none; overflow: hidden; }
.existing { align-self: flex-start; }
h3 { margin: 0 0 0.5rem; }
.drawer-foot { display: flex; justify-content: flex-end; gap: 0.625rem; padding: 1rem 1.5rem; }
.moves { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.625rem; }
.moves li { display: flex; flex-direction: column; font-size: 0.8125rem; color: var(--slate-700); }
.moves small { color: var(--slate-500); }
</style>
