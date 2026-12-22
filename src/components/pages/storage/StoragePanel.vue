<script setup>
import { ref, computed, watch, onBeforeUnmount } from "vue";
import { RouterLink } from "vue-router";
import { HardDrive, RefreshCw, ArrowRight, Database, Gauge, BadgeCheck, Info } from "lucide-vue-next";
import api from "@/utils/api";
import { useAuthStore } from "@/stores/auth.js";
import {
  formatGB,
  formatSize,
  categoryLabel,
  storageError,
} from "@/utils/storage";
import AppPageHeader from "@/components/global/AppPageHeader.vue";
import AppButton from "@/components/global/AppButton.vue";
import AppPagination from "@/components/global/AppPagination.vue";
import StatusBadge from "@/components/global/StatusBadge.vue";
import AppDataTable from "@/components/global/AppDataTable.vue";
import AppSelect from "@/components/global/AppSelect.vue";
import SearchInput from "@/components/global/SearchInput.vue";
import SkeletonLoader from "@/components/global/SkeletonLoader.vue";
import AppEmptyState from "@/components/global/AppEmptyState.vue";
import AppAlert from "@/components/global/AppAlert.vue";
import KPICard from "@/components/layout/KPICard.vue";

const props = defineProps({ clinicId: { type: String, default: "" } });
const authStore = useAuthStore();
const isSuperAdmin = computed(() => authStore.user?.role === "super admin");
const reconciling = ref(false);
const reconcileMessage = ref("");
async function runReconciliation() {
  const scope = props.clinicId ? "desta clínica" : "de todas as clínicas";
  if (!window.confirm(`Executar agora a verificação de armazenamento ${scope}? A ação ficará registrada no log de sistema.`)) return;
  reconciling.value = true;
  reconcileMessage.value = "";
  error.value = "";
  try {
    if (props.clinicId) {
      const { data } = await api.post(`/storage/clinics/${props.clinicId}/reconcile`);
      summary.value = data;
      reconcileMessage.value = "Verificação concluída.";
    } else {
      await api.post("/storage/reconcile");
      reconcileMessage.value = "Verificação iniciada. O resultado aparece no log de sistema.";
    }
  } catch (err) {
    error.value = err?.response?.data?.message || storageError(err);
  } finally {
    reconciling.value = false;
  }
}
const summary = ref(null);
const clinicColumns = [
  { key: "name", label: "Clínica" },
  { key: "total", label: "Total ocupado", width: "130px", align: "right" },
  { key: "billable", label: "Consome cota", width: "130px", align: "right" },
  { key: "exempt", label: "Isento", width: "110px", align: "right" },
  { key: "inventory", label: "Inventário" },
  { key: "link", label: "", width: "150px", align: "right" },
];
const fileColumns = [
  { key: "filename", label: "Arquivo" },
  { key: "category", label: "Categoria" },
  { key: "size", label: "Tamanho", width: "100px" },
  { key: "billable", label: "Cota", width: "130px" },
  { key: "status", label: "Estado", width: "150px" },
];
const rows = ref([]);
const loading = ref(false);
const error = ref("");
const filesError = ref("");
const filesLoading = ref(false);
const files = ref([]);
const nextCursor = ref(null);
const page = ref(1);
const pages = ref(1);
const total = ref(0);
const search = ref("");
const billing = ref("");
const category = ref("");
let requestId = 0,
  fileRequestId = 0,
  timer;
const billingOptions = [
  { value: "", label: "Todos os arquivos" },
  { value: "billable", label: "Consomem cota" },
  { value: "exempt", label: "Isentos de cota" },
];
const categories = computed(() => {
  const grouped = new Map();
  for (const item of summary.value?.categories || []) {
    if (item.status === "reserved") continue;
    const key = `${item.category}:${item.billable}`;
    const prev = grouped.get(key) || {
      category: item.category,
      billable: item.billable,
      bytes: 0,
      files: 0,
    };
    prev.bytes += item.bytes;
    prev.files += item.files;
    grouped.set(key, prev);
  }
  return [...grouped.values()].sort((a, b) => b.bytes - a.bytes);
});
const categoryOptions = computed(() => [
  { value: "", label: "Todas as categorias" },
  ...[
    ...new Set((summary.value?.categories || []).map((item) => item.category)),
  ]
    .sort()
    .map((value) => ({ value, label: categoryLabel(value) })),
]);
const percent = computed(() =>
  summary.value?.quotaBytes
    ? Math.min(
        100,
        (summary.value.quotaUsedBytes / summary.value.quotaBytes) * 100,
      )
    : 0,
);
async function load() {
  const id = ++requestId;
  loading.value = true;
  error.value = "";
  try {
    const { data } = await api.get(
      props.clinicId ? `/storage/clinics/${props.clinicId}` : "/storage",
      {
        params: props.clinicId
          ? {}
          : { page: page.value, limit: 20, search: search.value },
      },
    );
    if (id !== requestId) return;
    summary.value = props.clinicId
      ? data
      : { ...data.summary, updatedAt: data.updatedAt };
    if (!props.clinicId) {
      rows.value = data.items;
      pages.value = data.pagination.pages;
      total.value = data.pagination.total;
    }
  } catch (err) {
    if (id === requestId) error.value = storageError(err);
  } finally {
    if (id === requestId) loading.value = false;
  }
}
async function loadFiles(append = false) {
  if (!props.clinicId) return;
  const id = ++fileRequestId;
  filesLoading.value = true;
  filesError.value = "";
  try {
    const { data } = await api.get(`/storage/clinics/${props.clinicId}/files`, {
      params: {
        limit: 20,
        ...(append && nextCursor.value ? { cursor: nextCursor.value } : {}),
        ...(billing.value ? { billing: billing.value } : {}),
        ...(category.value ? { category: category.value } : {}),
      },
    });
    if (id !== fileRequestId) return;
    files.value = append ? [...files.value, ...data.data] : data.data;
    nextCursor.value = data.nextCursor;
  } catch (err) {
    if (id === fileRequestId) filesError.value = storageError(err);
  } finally {
    if (id === fileRequestId) filesLoading.value = false;
  }
}
function refresh() {
  load();
  loadFiles();
}
function changePage(value) {
  page.value = value;
  load();
}
watch(search, () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    page.value = 1;
    load();
  }, 350);
});
watch([billing, category], () => {
  files.value = [];
  nextCursor.value = null;
  loadFiles();
});
watch(
  () => props.clinicId,
  () => {
    requestId++;
    fileRequestId++;
    summary.value = null;
    rows.value = [];
    files.value = [];
    nextCursor.value = null;
    page.value = 1;
    billing.value = "";
    category.value = "";
    refresh();
  },
  { immediate: true },
);
onBeforeUnmount(() => {
  clearTimeout(timer);
  requestId++;
  fileRequestId++;
});
const billableShare = computed(() =>
  summary.value?.totalBytes ? Math.round((summary.value.billableBytes / summary.value.totalBytes) * 100) : 0,
);
const catShare = (item) => {
  const max = Math.max(1, ...categories.value.map((c) => c.bytes || 0));
  return Math.max(2, Math.round(((item.bytes || 0) / max) * 100));
};
</script>

<template>
  <section class="storage-panel" :class="{ 'ad-page': !clinicId }">
    <AppPageHeader
      v-if="!clinicId"
      title="Armazenamento"
      subtitle="Espaço ocupado pelas clínicas, incluindo arquivos mantidos pela plataforma."
    >
      <template #actions>
        <AppButton v-if="isSuperAdmin" :disabled="reconciling || loading" @click="runReconciliation"
          ><Database :size="16" /> {{ reconciling ? "Verificando..." : "Rodar verificação" }}</AppButton
        >
        <AppButton :disabled="loading || filesLoading" @click="refresh"
          ><RefreshCw :size="16" /> Atualizar</AppButton
        >
      </template>
    </AppPageHeader>
    <header v-else class="storage-header">
      <div>
        <h2>Armazenamento</h2>
        <p>
          {{
            clinicId
              ? "Todos os arquivos da clínica, incluindo assinaturas e arquivos isentos."
              : "Espaço ocupado pelas clínicas, incluindo arquivos mantidos pela plataforma."
          }}
        </p>
      </div>
      <AppButton v-if="isSuperAdmin" :disabled="reconciling || loading" @click="runReconciliation"
        ><Database :size="16" /> {{ reconciling ? "Verificando..." : "Rodar verificação" }}</AppButton
      >
      <AppButton :disabled="loading || filesLoading" @click="refresh"
        ><RefreshCw :size="16" /> Atualizar</AppButton
      >
    </header>
    <AppAlert v-if="reconcileMessage" tone="info">{{ reconcileMessage }}</AppAlert>
    <AppAlert v-if="error" tone="error" title="Não foi possível carregar o armazenamento.">{{ error }}<template #actions><button type="button" class="ad-btn sm" @click="load">Tentar de novo</button></template></AppAlert>
    <div v-if="loading && !summary" class="storage-stats" aria-busy="true">
      <div v-for="n in 3" :key="n" class="storage-card">
        <SkeletonLoader width="130px" height="14px" /><SkeletonLoader
          width="180px"
          height="32px"
        />
      </div>
    </div>
    <template v-if="summary">
      <div class="storage-stats">
        <KPICard title="Total ocupado" :value="formatSize(summary.totalBytes)" :icon="Database">
          <span class="ad-hint">{{ summary.files }} arquivos inventariados</span>
        </KPICard>
        <KPICard title="Arquivos que consomem cota" :value="formatSize(summary.billableBytes)" :icon="Gauge">
          <div class="ad-stack thin" role="img" :aria-label="`${billableShare}% do total consome cota`"><i :style="{ width: billableShare + '%', background: 'var(--serie-1)' }" /><i :style="{ width: (100 - billableShare) + '%', background: '#cbd5e1' }" /></div>
          <span class="ad-hint">{{ billableShare }}% do total · imagens, documentos e outros</span>
        </KPICard>
        <KPICard title="Arquivos isentos de cota" :value="formatSize(summary.exemptBytes)" :icon="BadgeCheck" tone="success">
          <span class="ad-hint">Assinaturas, identidade visual e fotos de perfil</span>
        </KPICard>
      </div>
      <p class="storage-note">
        <Info :size="14" aria-hidden="true" />
        <span>
          Atualizado em
          {{ new Date(summary.updatedAt).toLocaleString("pt-BR") }} · 1 GB =
          1024³ bytes. Inclui versões antigas e miniaturas. Reservas:
          {{ formatSize(summary.reservedBytes) }}.
          <template v-if="!clinicId">
            O inventário é atualizado a cada minuto; arquivos ainda não
            inventariados não estão incluídos.
          </template>
        </span>
      </p>
      <div v-if="clinicId" class="storage-card">
        <div class="capacity-heading">
          <strong>Cota da clínica</strong
          ><span
            >{{ formatSize(summary.quotaUsedBytes) }} de
            {{ formatGB(summary.quotaBytes) }}</span
          >
        </div>
        <div class="ad-meter big" :class="percent >= 90 ? 'err' : percent >= 75 ? 'warn' : ''"><span :style="{ width: `${percent}%` }"></span></div>
        <div v-if="summary.blocked" class="storage-warning" role="status">
          <strong>Armazenamento bloqueado para verificação</strong>
          <p
            v-for="item in summary.blockInfo?.issues || [
              {
                reason: 'unknown',
                message:
                  'Motivo não registrado. Execute a conciliação para diagnosticar este bloqueio.',
                count: 1,
              },
            ]"
            :key="item.reason"
          >
            {{ item.message
            }}<span v-if="item.count > 1"> ({{ item.count }} ocorrências)</span>
          </p>
          <small v-if="summary.blockInfo?.checkedAt"
            >Verificado em
            {{
              new Date(summary.blockInfo.checkedAt).toLocaleString("pt-BR")
            }}</small
          >
          <p>Assinaturas de pacientes continuam permitidas.</p>
        </div>
        <p v-else-if="!summary.ready" class="storage-warning" role="status">
          Inventário em atualização. Os totais podem estar incompletos.
        </p>
        <div
          v-if="!summary.blocked && summary.blockInfo?.issues?.length"
          class="storage-warning"
          role="status"
        >
          <strong>Divergências encontradas na verificação</strong>
          <small>Não bloqueiam o envio de arquivos pela clínica.</small>
          <p v-for="item in summary.blockInfo.issues" :key="item.reason">
            {{ item.message
            }}<span v-if="item.count > 1"> ({{ item.count }} ocorrências)</span>
            <small v-if="item.keys?.length" class="block-reason">{{
              item.keys.join(", ")
            }}</small>
          </p>
        </div>
        <p class="storage-check-schedule">
          Última verificação:
          {{
            summary.lastCheckedAt
              ? new Date(summary.lastCheckedAt).toLocaleString("pt-BR")
              : "ainda não executada"
          }}
          · Roda todo dia às 00:00 (Brasília). Próxima:
          {{ new Date(summary.nextCheckAt).toLocaleString("pt-BR") }}
        </p>
        <div class="storage-categories">
          <div
            v-for="item in categories"
            :key="`${item.category}:${item.billable}`"
          >
            <span
              >{{ categoryLabel(item.category) }}
              <small>{{
                item.billable ? "Consome cota" : "Isento"
              }}</small></span
            ><strong>{{ formatSize(item.bytes) }}</strong
            ><small>{{ item.files }} arquivos</small>
            <div class="ad-meter" :class="{ ok: !item.billable }"><span :style="{ width: catShare(item) + '%' }"></span></div>
          </div>
        </div>
      </div>
    </template>
    <template v-if="!clinicId">
      <AppDataTable
        v-if="!error || loading || rows.length"
        height="calc(100vh - 36rem)"
        :columns="clinicColumns"
        :rows="rows"
        :loading="loading"
        :skeleton-rows="5"
        empty-title="Nenhuma clínica encontrada"
        empty-text="Ajuste a busca para consultar o armazenamento."
        :empty-icon="HardDrive"
      >
        <template #filters>
          <SearchInput
            v-model="search"
            placeholder="Buscar pelo início do nome da clínica"
          />
        </template>
                <template #cell-name="{ row }">
          <strong>{{ row.name }}</strong><small>{{ row.files }} arquivos</small>
        </template>
        <template #cell-total="{ row }">{{ formatSize(row.totalBytes) }}</template>
        <template #cell-billable="{ row }">{{ formatSize(row.billableBytes) }}</template>
        <template #cell-exempt="{ row }">{{ formatSize(row.exemptBytes) }}</template>
        <template #cell-inventory="{ row }">
          <StatusBadge
            :variant="row.blocked ? 'danger' : row.blockInfo?.issues?.length ? 'warning' : row.ready ? 'success' : 'neutral'"
            :label="row.blocked ? 'Bloqueado' : row.blockInfo?.issues?.length ? 'Com divergências' : row.ready ? 'Verificado' : 'Em atualização'"
          />
          <small v-if="row.blocked || row.blockInfo?.issues?.length" class="block-reason">{{
            row.blockInfo?.issues?.map((item) => item.message).join("; ") ||
            "Motivo não registrado. Consulte o detalhe da clínica."
          }}</small>
        </template>
        <template #cell-link="{ row }">
          <RouterLink
            :to="{ name: 'clinic-detail', params: { id: row._id }, query: { tab: 'storage' } }"
            class="storage-link"
            >Ver arquivos <ArrowRight :size="15"
          /></RouterLink>
        </template>
      </AppDataTable>
      <AppPagination
        v-if="!loading"
        :current-page="page"
        :total-pages="pages"
        :total-items="total"
        :items-on-page="rows.length"
        label="clínicas"
        @page-changed="changePage"
      />
    </template>
    <template v-else>
      <div class="storage-header">
        <h3>Arquivos da clínica</h3>
        <div class="storage-filters">
          <AppSelect
            v-model="billing"
            :options="billingOptions"
            aria-label="Cobrança dos arquivos"
          /><AppSelect
            v-model="category"
            :options="categoryOptions"
            aria-label="Categoria dos arquivos"
          />
        </div>
      </div>
      <AppAlert v-if="filesError" tone="error" title="Não foi possível carregar os arquivos.">{{ filesError }}<template #actions><button type="button" class="ad-btn sm" @click="loadFiles()">Tentar de novo</button></template></AppAlert>
      <div
        v-if="filesLoading && !files.length"
        class="storage-skeleton"
        aria-busy="true"
      >
        <SkeletonLoader v-for="n in 5" :key="n" height="50px" />
      </div>
      <AppDataTable
        v-else-if="files.length"
        height="calc(100vh - 36rem)"
        :columns="fileColumns"
        :rows="files"
      >
        <template #cell-filename="{ row: file }">
          <div class="filename">
            <strong>{{ file.filename }}</strong>
            <small>{{ file.objectCount }} objetos / versões · {{ new Date(file.createdAt).toLocaleDateString("pt-BR") }}</small>
          </div>
        </template>
        <template #cell-category="{ row: file }">{{ categoryLabel(file.category) }}</template>
        <template #cell-size="{ row: file }">{{ formatSize(file.sizeBytes) }}</template>
        <template #cell-billable="{ row: file }">
          <span class="ad-tag">{{ file.billable === false ? "Isento" : "Consome cota" }}</span>
        </template>
        <template #cell-status="{ row: file }">{{
          { active: "Armazenado", deleting: "Exclusão pendente", reserved: "Upload pendente" }[file.status]
        }}</template>
      </AppDataTable>
      <AppEmptyState
        v-else-if="!filesError"
        title="Nenhum arquivo encontrado"
        text="Não há arquivos inventariados para os filtros selecionados."
                :icon="HardDrive"
      />
      <AppButton
        v-if="nextCursor"
        :loading="filesLoading"
        @click="loadFiles(true)"
        >Carregar mais arquivos</AppButton
      >
    </template>
  </section>
</template>

<style scoped>
.storage-panel { display: flex; flex-direction: column; gap: 1.25rem; min-width: 0; color: var(--slate-900); }
.storage-header, .capacity-heading { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
.storage-header h2 { font-size: 1.125rem; font-weight: 600; margin: 0; }
.storage-header h3 { font-size: 0.9375rem; font-weight: 600; margin: 0; }
.storage-header p { font-size: 0.8125rem; color: var(--slate-500); line-height: 1.6; margin: 0.25rem 0 0; }
.storage-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; }
.ad-stack.thin { height: 6px; margin-bottom: 0.375rem; }
.storage-card { padding: 1.25rem; border: 1px solid var(--borda-superficie); border-radius: var(--radius-card); background: #fff; display: flex; flex-direction: column; gap: 0.75rem; box-shadow: var(--shadow-card); }
.capacity-heading strong { font-size: 0.9375rem; font-weight: 600; }
.capacity-heading span { font-size: 0.8125rem; color: var(--slate-500); font-variant-numeric: tabular-nums; }
.ad-meter.big { height: 10px; }
.storage-note { display: flex; align-items: flex-start; gap: 0.5rem; margin: 0; padding: 0.625rem 0.875rem; background: var(--slate-50); border: 1px solid var(--borda-superficie); border-radius: var(--radius-md); font-size: 0.8125rem; color: var(--slate-500); line-height: 1.6; }
.storage-note svg { flex-shrink: 0; margin-top: 3px; color: var(--slate-400); }
.storage-categories { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }
.storage-categories > div { display: flex; flex-direction: column; gap: 0.3rem; padding: 0.875rem; border: 1px solid var(--borda-superficie); border-radius: var(--radius-md); }
.storage-categories span { font-size: 0.8125rem; color: var(--slate-600); }
.storage-categories strong { font-size: 1.125rem; font-weight: 650; font-variant-numeric: tabular-nums; }
.storage-categories span small { display: inline; margin-left: 0.5rem; }
.storage-categories .ad-meter { margin-top: 0.25rem; }
small { display: block; margin-top: 0.25rem; color: var(--slate-500); font-size: 0.75rem; }
.block-reason { max-width: 280px; white-space: normal; line-height: 1.5; }
.storage-warning { padding: 0.75rem 0.875rem; border: 1px solid #fde68a; border-radius: var(--radius-md); background: var(--atencao-fundo, #fffbeb); color: var(--atencao-texto); margin: 0; font-size: 0.8125rem; }
.storage-warning p { margin: 0.5rem 0; }
.storage-check-schedule { margin: 0; font-size: 0.8125rem; color: var(--slate-500); }
.filename { white-space: normal; max-width: 340px; overflow-wrap: anywhere; }
.filename strong { font-weight: 600; }
.storage-link { display: inline-flex; gap: 0.375rem; align-items: center; white-space: nowrap; font-size: 0.8125rem; font-weight: 600; color: var(--azul-principal); text-decoration: none; }
.storage-link:hover { text-decoration: underline; }
.storage-skeleton { display: grid; gap: 0.75rem; }
.storage-filters { display: flex; gap: 0.75rem; }
@media (max-width: 1100px) { .storage-stats { grid-template-columns: 1fr; } }
@media (max-width: 720px) {
  .storage-categories { grid-template-columns: 1fr; }
  .storage-filters { width: 100%; flex-wrap: wrap; }
  .storage-filters > * { flex: 1; min-width: 160px; }
}
</style>
