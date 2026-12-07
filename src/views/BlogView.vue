<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  BookOpen,
  Plus,
  Pencil,
  ExternalLink,
  RefreshCw,
} from "lucide-vue-next";
import { useAuthStore } from "@/stores/auth";
import { blogAdminApi, blogError, publicBlogLink } from "@/utils/blog";
import AppPageHeader from "@/components/global/AppPageHeader.vue";
import AppButton from "@/components/global/AppButton.vue";
import AppDataTable from "@/components/global/AppDataTable.vue";
import SearchInput from "@/components/global/SearchInput.vue";
import AppSelect from "@/components/global/AppSelect.vue";
import StatusBadge from "@/components/global/StatusBadge.vue";
import SkeletonLoader from "@/components/global/SkeletonLoader.vue";
import BlogEditor from "@/components/pages/blog/BlogEditor.vue";
const route = useRoute(),
  router = useRouter(),
  auth = useAuthStore();
const posts = ref({ data: [], page: 1, pages: 1, total: 0, limit: 12 });
const post = ref(null),
  loading = ref(false),
  error = ref("");
const query = ref(String(route.query.q || ""));
const editing = computed(() => Boolean(route.params.id));
const status = computed({
  get: () => String(route.query.status || ""),
  set: (value) => updateFilters(value),
});
const options = [
  { value: "", label: "Todos os status" },
  { value: "draft", label: "Rascunhos" },
  { value: "published", label: "Publicados e agendados" },
  { value: "archived", label: "Arquivados" },
];
const columns = [
  { key: "title", label: "Artigo" },
  { key: "status", label: "Situação", width: "150px" },
  { key: "updatedAt", label: "Atualizado (Brasília)", width: "180px" },
  { key: "actions", label: "Ações", width: "100px", align: "right" },
];
const formatDate = (value) =>
  new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(value));
function statusLabel(item) {
  return item.status === "draft"
    ? "Rascunho"
    : item.status === "archived"
      ? "Arquivado"
      : new Date(item.publishedAt) > new Date()
        ? "Agendado"
        : "Publicado";
}
let controller,
  revision = 0;
async function load() {
  controller?.abort();
  controller = new AbortController();
  const current = ++revision;
  loading.value = true;
  error.value = "";
  try {
    if (route.params.id === "novo")
      post.value = {
        author: { name: auth.user?.name || "", bio: "", url: "" },
      };
    else if (editing.value) {
      const { data } = await blogAdminApi.get(
        `/blog/posts/${route.params.id}`,
        { signal: controller.signal },
      );
      if (current === revision) post.value = data.data;
    } else {
      post.value = null;
      const { data } = await blogAdminApi.get("/blog/posts", {
        params: {
          q: route.query.q,
          status: route.query.status,
          page: route.query.page,
        },
        signal: controller.signal,
      });
      if (current === revision) posts.value = data;
    }
  } catch (failure) {
    if (current === revision && failure.code !== "ERR_CANCELED")
      error.value = blogError(failure);
  } finally {
    if (current === revision) loading.value = false;
  }
}
function updateFilters(value = status.value) {
  router.push({
    name: "blog",
    params: { id: "" },
    query: { q: query.value || undefined, status: value || undefined },
  });
}
function open(id) {
  router.push({ name: "blog", params: { id }, query: route.query });
}
function back() {
  router.push({ name: "blog", params: { id: "" }, query: route.query });
}
async function saved(value) {
  post.value = value;
  if (route.params.id !== value._id)
    await router.replace({
      name: "blog",
      params: { id: value._id },
      query: route.query,
    });
}
watch(
  () => route.fullPath,
  () => {
    query.value = String(route.query.q || "");
    load();
  },
  { immediate: true },
);
onBeforeUnmount(() => {
  ++revision;
  controller?.abort();
});
</script>
<template>
  <section class="admin-blog">
    <div v-if="error" class="blog-error" role="alert">
      <p>{{ error }}</p>
      <AppButton @click="load"
        ><RefreshCw :size="16" />Tentar novamente</AppButton
      >
    </div>
    <div
      v-if="editing && loading"
      class="blog-loading"
      role="status"
      aria-label="Carregando artigo"
    >
      <SkeletonLoader width="50%" height="32px" /><SkeletonLoader
        height="400px"
      />
    </div>
    <BlogEditor
      v-else-if="editing && post && !error"
      :post="post"
      @saved="saved"
      @back="back"
      @deleted="back"
    />
    <template v-else-if="!editing"
      ><AppPageHeader
        title="Blog"
        subtitle="Gerencie os artigos publicados no site do Agenda Doutor."
        :icon="BookOpen"
        ><template #actions
          ><a
            :href="publicBlogLink()"
            class="public-link"
            target="_blank"
            rel="noopener noreferrer"
            >Ver blog<ExternalLink :size="16" /></a
          ><AppButton
            variant="primary"
            :to="{ name: 'blog', params: { id: 'novo' } }"
            ><Plus :size="18" />Novo artigo</AppButton
          ></template
        ></AppPageHeader
      ><AppDataTable
        :columns="columns"
        :rows="posts.data"
        :loading="loading"
        :pagination="posts"
        :empty-icon="BookOpen"
        empty-title="Nenhum artigo encontrado"
        empty-text="Crie um artigo ou ajuste a pesquisa para encontrar uma publicação."
        clickable
        @row-click="open($event._id)"
        @page-change="
          router.push({ name: 'blog', query: { ...route.query, page: $event } })
        "
        ><template #filters
          ><form
            class="blog-filters"
            role="search"
            @submit.prevent="updateFilters()"
          >
            <SearchInput
              v-model="query"
              placeholder="Buscar artigos por título, conteúdo ou tag"
            /><AppButton type="submit">Pesquisar</AppButton
            ><AppSelect
              v-model="status"
              :options="options"
              default-option="Todos os status"
            /></form></template
        ><template #cell-title="{ row }"
          ><div class="post-cell">
            <strong>{{ row.title }}</strong
            ><small
              >{{ row.category || "Sem categoria" }} ·
              {{ row.author?.name || "Sem autoria" }}</small
            >
          </div></template
        ><template #cell-status="{ row }"
          ><StatusBadge
            :variant="row.status === 'published' ? 'success' : 'neutral'"
            :label="statusLabel(row)"
          /><small
            v-if="
              row.status === 'published' &&
              new Date(row.publishedAt) > new Date()
            "
            class="schedule-date"
            >{{ formatDate(row.publishedAt) }}</small
          ></template
        ><template #cell-updatedAt="{ row }">{{
          formatDate(row.updatedAt)
        }}</template
        ><template #cell-actions="{ row }"
          ><div @click.stop>
            <AppButton
              size="sm"
              :to="{
                name: 'blog',
                params: { id: row._id },
                query: route.query,
              }"
              :aria-label="`Editar ${row.title}`"
              ><Pencil :size="16" />Editar</AppButton
            >
          </div></template
        ></AppDataTable
      ></template
    >
  </section>
</template>
<style scoped>
.blog-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  width: 100%;
}
.blog-filters > .form-group {
  min-width: 220px;
  margin-left: auto;
}
.post-cell {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.post-cell strong {
  font-size: 14px;
  color: #1e293b;
}
.post-cell small,
.schedule-date {
  font-size: 12px;
  color: #6b7281;
}
.schedule-date {
  display: block;
  margin-top: 6px;
}
.public-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #0057ff;
  font-size: 13px;
  text-decoration: none;
}
.blog-loading {
  display: grid;
  gap: 24px;
}
.blog-error {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px;
  border: 1px solid #fecaca;
  border-radius: 12px;
  color: var(--erro-texto);
  margin-bottom: 20px;
}
@media (max-width: 700px) {
  .blog-filters > .form-group {
    width: 100%;
    margin-left: 0;
  }
  .blog-filters :deep(input) {
    font-size: 16px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .admin-blog :deep(*) {
    transition: none !important;
    animation: none !important;
  }
}
</style>
