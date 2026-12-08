<template>
  <div class="ad-page plans-manager-view">
    <AppPageHeader title="Planos" subtitle="Edite preços, limites e textos. Mudança de valor vale só para novas contratações: quem já assina continua no preço contratado." />

    <AppAlert v-if="problems.length" tone="warning" title="Sincronização com a Stripe pendente">
      O preço novo só é vendido depois que a Stripe confirmar. Isso conclui sozinho; se demorar, use "Sincronizar agora" no plano.
    </AppAlert>

    <section v-if="store.plansLoading && !plans.length" class="plans-grid" aria-busy="true">
      <div v-for="n in 3" :key="n" class="ad-card plan"><div class="plan-body"><SkeletonLoader width="50%" height="18px" /><SkeletonLoader width="40%" height="28px" /><SkeletonLoader height="60px" /></div></div>
    </section>

    <section v-else-if="store.plansError" class="ad-card">
      <AppEmptyState tone="error" :icon="ServerCrash" title="Não foi possível carregar os planos" :text="store.plansError">
        <template #actions><AppButton variant="primary" @click="store.fetchPlans"><RefreshCw :size="16" />Tentar de novo</AppButton></template>
      </AppEmptyState>
    </section>

    <section v-else class="plans-grid" aria-label="Planos">
      <article v-for="plan in plans" :key="plan.key" class="ad-card plan">
        <div class="plan-body">
          <div class="ad-between">
            <h3>{{ plan.title }}</h3>
            <StatusBadge v-if="!plan.active" variant="neutral" label="Inativo" />
            <StatusBadge v-else v-bind="syncBadge(plan.sync?.status)" />
          </div>
          <div v-if="plan.monthlyAmount != null"><span class="price ad-num">{{ brl(plan.monthlyAmount) }}</span><span class="ad-muted cents">/mês</span></div>
          <div v-else class="ad-muted">Sob consulta</div>
          <div class="usage"><Building2 :size="16" /><b class="ad-num">{{ plan.contracts ?? 0 }}</b> {{ plan.contracts === 1 ? 'contrato' : 'contratos' }}</div>
          <p v-if="plan.sync?.status === 'failed'" class="warn-text">{{ plan.sync.error }}</p>
          <div class="sep"></div>
          <dl class="ad-kv tight">
            <div><dt>Médicos</dt><dd class="ad-num">{{ plan.limits?.maxDoctors }}</dd></div>
            <div><dt>Incluídos</dt><dd class="ad-num">{{ plan.limits?.includedDoctors }}</dd></div>
            <div><dt>Preços usados</dt><dd class="ad-num">{{ plan.stripe?.priceHistory?.length || 0 }}</dd></div>
          </dl>
        </div>
        <footer class="plan-foot">
          <span v-if="plan.stripe?.priceId" class="ad-mono ad-muted" :title="plan.stripe.priceId">{{ plan.stripe.priceId.slice(0, 14) }}…</span>
          <span v-else class="warn-text">Sem preço na Stripe</span>
          <span class="spacer"></span>
          <AppButton v-if="['pending', 'failed'].includes(plan.sync?.status)" size="sm" :disabled="!canEdit" @click="store.resyncPlan(plan.key)"><RefreshCw :size="14" />Sincronizar agora</AppButton>
          <AppButton size="sm" :disabled="!canEdit" @click="openModal(plan)"><Pencil :size="14" />Editar</AppButton>
        </footer>
      </article>
    </section>

    <AppModal :show="!!editing" width="620px" :icon="LayoutGrid" :title="editing ? `Editar plano ${editing.title}` : ''" :subtitle="priceChanged ? `Novo valor: vale para novas contratações. As ${editing?.contracts || 0} assinaturas atuais continuam no preço antigo.` : ''" @close="editing = null">
      <form id="plan-form" class="form" novalidate @submit.prevent="save">
        <div class="ad-field">
          <label for="pt" class="ad-label">Nome</label>
          <input id="pt" v-model.trim="form.title" class="ad-control" maxlength="80" />
        </div>
        <div class="ad-field">
          <label for="pd" class="ad-label">Descrição</label>
          <input id="pd" v-model.trim="form.description" class="ad-control" maxlength="120" />
        </div>
        <div class="ad-grid ad-grid-3 g12">
          <div class="ad-field">
            <label for="pv" class="ad-label">Valor mensal (R$)</label>
            <input id="pv" v-model="form.price" class="ad-control" inputmode="decimal" :aria-invalid="!!errors.price" />
            <p v-if="errors.price" class="ad-field-error">{{ errors.price }}</p>
          </div>
          <div class="ad-field">
            <label for="pm" class="ad-label">Limite de médicos</label>
            <input id="pm" v-model.number="form.maxDoctors" class="ad-control" type="number" min="0" />
          </div>
          <div class="ad-field">
            <label for="pi" class="ad-label">Profissionais incluídos</label>
            <input id="pi" v-model.number="form.includedDoctors" class="ad-control" type="number" min="1" />
          </div>
        </div>
        <p v-if="errors.limits" class="ad-field-error">{{ errors.limits }}</p>
        <label class="mod-row"><span>Plano disponível para contratação</span><input v-model="form.active" type="checkbox" /></label>
        <div class="ad-field">
          <label for="pn" class="ad-label">Motivo da alteração (fica no histórico)</label>
          <input id="pn" v-model.trim="form.note" class="ad-control" maxlength="300" placeholder="Ex.: reajuste anual" />
        </div>
      </form>
      <template #footer>
        <AppButton @click="editing = null">Cancelar</AppButton>
        <AppButton variant="primary" type="submit" form="plan-form" :disabled="saving">{{ saving ? 'Salvando…' : 'Salvar' }}</AppButton>
      </template>
    </AppModal>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { Building2, LayoutGrid, Pencil, RefreshCw, ServerCrash } from 'lucide-vue-next'
import AppPageHeader from '@/components/global/AppPageHeader.vue'
import AppButton from '@/components/global/AppButton.vue'
import AppAlert from '@/components/global/AppAlert.vue'
import AppModal from '@/components/global/AppModal.vue'
import AppEmptyState from '@/components/global/AppEmptyState.vue'
import StatusBadge from '@/components/global/StatusBadge.vue'
import SkeletonLoader from '@/components/global/SkeletonLoader.vue'
import { useAuthStore } from '@/stores/auth'
import { useBillingStore } from '@/stores/billing'
import { brl, buildPlanPatch, syncBadge, validatePlanPrice } from '@/utils/billing'

const store = useBillingStore()
const auth = useAuthStore()
const canEdit = computed(() => ['super admin', 'admin'].includes(auth.user?.role))
const plans = computed(() => store.plans)
const problems = computed(() => store.plans.filter((p) => ['pending', 'failed'].includes(p.sync?.status)))

const editing = ref(null)
const saving = ref(false)
const errors = reactive({ price: '', limits: '' })
const form = reactive({ title: '', description: '', price: '', maxDoctors: 0, includedDoctors: 1, active: true, note: '' })

const priceChanged = computed(() => {
  if (!editing.value || editing.value.monthlyAmount == null) return false
  const parsed = validatePlanPrice(form.price)
  return parsed.ok && parsed.cents !== editing.value.monthlyAmount
})

function openModal(plan) {
  editing.value = plan
  errors.price = ''
  errors.limits = ''
  Object.assign(form, {
    title: plan.title, description: plan.description, price: plan.monthlyAmount == null ? '' : (plan.monthlyAmount / 100).toFixed(2).replace('.', ','),
    maxDoctors: plan.limits?.maxDoctors ?? 0, includedDoctors: plan.limits?.includedDoctors ?? 1, active: plan.active, note: '',
  })
}

async function save() {
  errors.price = ''
  errors.limits = ''
  if (form.price !== '') {
    const parsed = validatePlanPrice(form.price)
    if (!parsed.ok) { errors.price = parsed.error; return }
  }
  if (form.includedDoctors < form.maxDoctors) { errors.limits = 'Profissionais incluídos não pode ser menor que o limite de médicos.'; return }
  const patch = buildPlanPatch(editing.value, form)
  if (!Object.keys(patch).length) { editing.value = null; return }
  patch.expectedVersion = editing.value.sync?.version
  saving.value = true
  const result = await store.updatePlan(editing.value.key, patch)
  saving.value = false
  if (result.ok) editing.value = null
}

onMounted(() => store.fetchPlans())
</script>

<style scoped>
.plans-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 1rem; }
.plan { display: flex; flex-direction: column; }
.plan.top { border-color: var(--azul-principal); }
.plan-body { padding: 1.25rem; display: flex; flex-direction: column; gap: 0.875rem; flex: 1; }
.plan h3 { font-size: 1.0625rem; font-weight: 650; color: var(--slate-900); }
.price { font-size: 1.75rem; font-weight: 600; color: var(--gray-900); letter-spacing: -0.02em; }
.cents { font-size: 0.8125rem; }
.usage { display: flex; align-items: center; gap: 0.375rem; font-size: 0.8125rem; color: var(--slate-600); }
.usage svg { color: var(--azul-principal); }
.usage b { font-weight: 600; }
.sep { height: 1px; background: var(--borda-separacao); }
.tight { gap: 0.625rem; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.mods { display: flex; flex-wrap: wrap; gap: 0.375rem; }
.plan-foot { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding: 0.75rem 1.25rem; border-top: 1px solid var(--borda-separacao); background: #fbfcfd; border-radius: 0 0 var(--radius-card) var(--radius-card); }
.warn-text { font-size: 0.75rem; color: var(--atencao-texto); font-weight: 500; }
.form { display: flex; flex-direction: column; gap: 1rem; }
.g12 { gap: 0.75rem; }
.g8 { gap: 0.5rem; }
.sub-label { font-size: 0.8125rem; font-weight: 500; color: var(--slate-500); }
.mod-row { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding: 0.625rem 0.75rem; border: 1px solid var(--borda-controle); border-radius: var(--radius-ui); font-size: 0.875rem; color: var(--slate-700); cursor: pointer; }
.del { color: var(--erro-texto); }
.spacer { flex: 1; }
@media (max-width: 720px) { .spacer { display: none; } .ad-grid-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
</style>
