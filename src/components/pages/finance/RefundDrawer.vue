<template>
  <SideDrawer size="lg" @close="close">
    <template #header>
      <header class="rd-header">
        <div>
          <h2 id="refund-title">Reembolsar cobrança</h2>
          <p>{{ chargeDescription(charge) }} · {{ charge.clinicName }}</p>
        </div>
        <button type="button" class="close-btn-header" aria-label="Fechar" @click="close"><X :size="20" /></button>
      </header>
    </template>

    <div class="rd-body" role="form" aria-labelledby="refund-title">
      <div class="law" :class="check.withinWithdrawal ? 'law-in' : 'law-out'" role="note" aria-label="Situação legal do reembolso">
        <ShieldCheck :size="20" aria-hidden="true" class="law-icon" />
        <div>
          <strong>{{ lawTitle }}</strong>
          <span>{{ lawText }}</span>
        </div>
      </div>

      <section class="summary" aria-label="Resumo da cobrança">
        <div><span>Pago em</span><strong>{{ formatDate(charge.paidAt, { time: true }) }}</strong></div>
        <div><span>Método</span><strong>{{ cardLabel(charge.card) }}</strong></div>
        <div><span>Valor cobrado</span><strong>{{ formatCents(charge.amount) }}</strong></div>
        <div><span>Já reembolsado</span><strong>{{ formatCents(charge.amountRefunded) }}</strong></div>
      </section>

      <fieldset class="group">
        <legend>Motivo</legend>
        <label v-for="item in REFUND_REASONS" :key="item.value" class="option" :class="{ selected: form.reason === item.value }">
          <input v-model="form.reason" type="radio" name="refund-reason" :value="item.value" @change="onReasonChange" />
          <span>{{ item.label }}</span>
        </label>
      </fieldset>

      <div v-if="form.reason === 'duplicate' && twin" class="twin">
        <strong>Cobrança gêmea encontrada</strong>
        <span>{{ chargeDescription(twin) }} · {{ formatDate(twin.paidAt, { time: true }) }} · {{ formatCents(twin.amount) }} · {{ cardLabel(twin.card) }} — mesma clínica, mesmo valor.</span>
      </div>

      <fieldset class="group">
        <legend>Valor</legend>
        <div class="row">
          <label class="option grow" :class="{ selected: form.mode === 'full' }">
            <input v-model="form.mode" type="radio" name="refund-mode" value="full" />
            Total ({{ formatCents(check.available) }})
          </label>
          <label class="option grow" :class="{ selected: form.mode === 'partial' }">
            <input v-model="form.mode" type="radio" name="refund-mode" value="partial" />
            Parcial
          </label>
        </div>
        <label v-if="form.mode === 'partial'" class="field">
          Valor a reembolsar (máx. {{ formatCents(check.available) }})
          <input
            v-model="form.amountInput"
            data-test="amount"
            type="text"
            inputmode="decimal"
            placeholder="R$ 0,00"
            :aria-invalid="Boolean(touched && check.errors.amount)"
            aria-describedby="refund-amount-error"
          />
          <small v-if="touched && check.errors.amount" id="refund-amount-error" class="error">{{ check.errors.amount }}</small>
        </label>
      </fieldset>

      <label class="check">
        <input v-model="form.cancelSubscription" type="checkbox" class="danger-accent" />
        Cancelar assinatura imediatamente
      </label>

      <label class="field note">
        <span>Observação <small :class="check.noteRequired ? 'required' : 'optional'">· {{ check.noteRequired ? 'obrigatória' : 'opcional' }}</small></span>
        <textarea
          v-model="form.note"
          data-test="note"
          rows="3"
          maxlength="1000"
          placeholder="Ex.: cliente pediu cancelamento por telefone."
          :class="{ 'is-required': check.noteRequired }"
          :aria-invalid="Boolean(touched && check.errors.note)"
          aria-describedby="refund-note-error"
        ></textarea>
        <small v-if="touched && check.errors.note" id="refund-note-error" class="error">{{ check.errors.note }}</small>
      </label>

      <label class="confirm">
        <input v-model="form.confirmed" data-test="confirm" type="checkbox" class="danger-accent" />
        <span>Confirmo o reembolso de <strong>{{ refundValueText }}</strong> para {{ charge.clinicName }}. Esta ação não pode ser desfeita.</span>
      </label>

      <div v-if="serverError" class="alert" role="alert"><strong>Stripe recusou o reembolso.</strong> {{ serverError }}</div>
    </div>

    <template #footer>
      <footer class="rd-footer">
        <button type="button" class="btn-secondary" @click="close">Cancelar</button>
        <button
          type="button"
          class="btn-danger"
          data-test="submit"
          :disabled="!form.confirmed || submitting"
          :aria-busy="submitting"
          @click="submit"
        >
          <Loader2 v-if="submitting" :size="16" class="spin" aria-hidden="true" />
          {{ submitting ? 'Reembolsando…' : `Reembolsar ${refundValueText}` }}
        </button>
      </footer>
    </template>
  </SideDrawer>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { X, ShieldCheck, Loader2 } from 'lucide-vue-next'
import { useToast } from 'vue-toastification'
import SideDrawer from '@/components/global/SideDrawer.vue'
import { useFinanceStore } from '@/stores/finance'
import {
  REFUND_REASONS, validateRefund, formatCents, formatDate, formatDayMonth, cardLabel, chargeDescription, newRequestId,
} from '@/utils/finance'

const props = defineProps({
  charge: { type: Object, required: true },
  // Cobrança gêmea (possível duplicidade), quando houver.
  twin: { type: Object, default: null },
})
const emit = defineEmits(['close', 'refunded'])

const store = useFinanceStore()
const toast = useToast()

const within = Boolean(props.charge.withdrawal?.eligible)
const form = reactive({
  reason: props.twin ? 'duplicate' : within ? 'withdrawal' : 'customer_request',
  mode: 'full',
  amountInput: '',
  cancelSubscription: !props.twin && within,
  note: '',
  confirmed: false,
})
const touched = ref(false)
const submitting = ref(false)
const serverError = ref('')
// Mesmo id em novas tentativas deste envio: a Stripe não reembolsa duas vezes.
let requestId = newRequestId()

const check = computed(() => validateRefund(form, props.charge))
const refundValueText = computed(() => formatCents(check.value.amount ?? (form.mode === 'full' ? check.value.available : 0)))

const lawTitle = computed(() => (check.value.withinWithdrawal ? 'Dentro do prazo de arrependimento (CDC art. 49)' : 'Fora do prazo de 7 dias'))
const lawText = computed(() => {
  const w = props.charge.withdrawal || {}
  const until = w.deadline ? formatDate(w.deadline) : null
  if (w.eligible) return `Contratado em ${formatDate(w.contractedAt)}, prazo até ${until}. O cliente tem direito à devolução integral.`
  if (w.kind === 'renewal') return `Esta cobrança é uma renovação${until ? `; o prazo legal da contratação terminou em ${until}` : ''}. O reembolso é liberalidade da empresa: informe a justificativa.`
  if (until) return `O prazo legal terminou em ${formatDayMonth(w.deadline)}. O reembolso é liberalidade da empresa: informe a justificativa.`
  return 'Não foi possível confirmar a data de contratação. Informe a justificativa.'
})

function onReasonChange() {
  if (form.reason === 'withdrawal') form.cancelSubscription = true
}

function close() {
  if (!submitting.value) emit('close')
}

async function submit() {
  touched.value = true
  serverError.value = ''
  if (!check.value.valid) return
  submitting.value = true
  const payload = {
    reason: form.reason,
    amount: check.value.amount,
    cancelSubscription: form.cancelSubscription,
    note: form.note.trim(),
    confirmed: true,
  }
  try {
    const result = await store.refundCharge(props.charge.chargeId, payload, requestId)
    toast.success(`Reembolso de ${formatCents(result.refund.amount)} enviado à Stripe e registrado na auditoria.`)
    if (result.cancellation && !result.cancellation.ok) toast.warning(result.cancellation.message)
    requestId = newRequestId()
    emit('refunded', result)
  } catch (err) {
    const data = err.response?.data
    serverError.value = data?.message?.replace(/^Stripe recusou o reembolso:\s*/, '') || 'Não foi possível concluir o reembolso. Tente novamente.'
    // Erro de validação: novo envio com dados corrigidos usa nova chave.
    if (err.response?.status && err.response.status < 500) requestId = newRequestId()
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
/* normalize.css aplica appearance: none em todo input; aqui o controle nativo precisa aparecer. */
input[type='checkbox'],
input[type='radio'] {
  -moz-appearance: auto !important;
  appearance: auto;
}
.rd-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 1.5rem 1.75rem 1.125rem;
  border-bottom: 1px solid #e5e7eb;
}
.rd-header h2 { margin: 0; font-size: 1.25rem; }
.rd-header p { margin: 4px 0 0; font-size: 0.8125rem; color: #64748b; }
.rd-body { display: flex; flex-direction: column; gap: 1.25rem; }
.law {
  display: flex;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 12px;
  border: 1px solid;
  font-size: 0.8125rem;
  line-height: 1.45;
}
.law > div { display: flex; flex-direction: column; gap: 4px; }
.law strong { font-size: 0.875rem; }
.law-icon { flex-shrink: 0; margin-top: 1px; }
.law-in { background: #f0fdf4; border-color: #bbf7d0; color: var(--sucesso-texto); }
.law-out { background: #fffbeb; border-color: #fde68a; color: var(--atencao-texto); }
.summary {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 16px;
  padding: 14px 16px;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  font-size: 0.8125rem;
}
.summary span { display: block; color: #64748b; }
.summary strong { font-weight: 600; }
.group { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; border: 0; }
.group legend { margin-bottom: 8px; font-size: 0.875rem; font-weight: 600; }
.row { display: flex; gap: 8px; }
.grow { flex: 1; }
.option {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  background: #fff;
  font-size: 0.875rem;
  cursor: pointer;
}
.option.selected { border-color: #0057ff; background: #eff6ff; }
.option input, .check input, .confirm input { width: 18px; height: 18px; accent-color: #0057ff; flex-shrink: 0; }
.danger-accent { accent-color: var(--erro-texto) !important; }
.twin {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 14px;
  border: 1px dashed #f59e0b;
  border-radius: 12px;
  background: #fffbeb;
  color: #78350f;
  font-size: 0.8125rem;
}
.field { display: flex; flex-direction: column; gap: 6px; font-size: 0.8125rem; color: var(--gray-700); }
.field input, .field textarea {
  border: 1px solid #d1d5db;
  border-radius: 10px;
  padding: 10px 12px;
  font: inherit;
  font-size: 0.9375rem;
  color: var(--gray-900);
}
.field input { height: 44px; padding: 0 12px; }
.field textarea { resize: vertical; font-size: 0.875rem; }
.field textarea.is-required { border-color: #f59e0b; }
.field [aria-invalid='true'] { border-color: #dc2626; }
.note { font-size: 0.875rem; font-weight: 600; }
.note small { font-weight: 500; font-size: 0.75rem; }
.note .required { color: #b45309; }
.note .optional { color: #64748b; }
.error { color: var(--erro-texto); font-size: 0.75rem; font-weight: 500; }
.check { display: flex; align-items: center; gap: 10px; min-height: 44px; font-size: 0.875rem; }
.confirm {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  background: #f8fafc;
  font-size: 0.875rem;
}
.alert {
  padding: 12px 14px;
  border: 1px solid #fecaca;
  border-radius: 10px;
  background: #fef2f2;
  color: var(--erro-texto);
  font-size: 0.8125rem;
}
.rd-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 1rem 1.75rem;
  border-top: 1px solid #e5e7eb;
}
.btn-secondary, .btn-danger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 18px;
  border-radius: 10px;
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
}
.btn-secondary { border: 1px solid #e5e7eb; background: #fff; color: var(--gray-700); }
.btn-danger { border: 0; background: #dc2626; color: #fff; }
.btn-danger:disabled { background: #fca5a5; cursor: not-allowed; }
.spin { animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
