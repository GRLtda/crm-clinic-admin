<script setup>
import { ref, reactive, computed, nextTick, watch, onBeforeUnmount } from "vue";
import { onBeforeRouteLeave, onBeforeRouteUpdate } from "vue-router";
import {
  ArrowLeft,
  Eye,
  Save,
  ImagePlus,
  Trash2,
  ExternalLink,
  Plus,
  X,
  Check,
} from "lucide-vue-next";
import { blogAdminApi, blogError } from "@/utils/blog";
import AppButton from "@/components/global/AppButton.vue";
import FormInput from "@/components/global/FormInput.vue";
import AppSelect from "@/components/global/AppSelect.vue";
import AppPagination from "@/components/global/AppPagination.vue";
import SkeletonLoader from "@/components/global/SkeletonLoader.vue";
import AppModal from "@/components/global/AppModal.vue";
import { publicBlogLink } from "@/utils/blog";
import BlogMarkdownEditor from "./BlogMarkdownEditor.vue";

const props = defineProps({ post: { type: Object, required: true } });
const emit = defineEmits(["saved", "back", "deleted"]);
const form = reactive({});
const baseline = ref("");
const errors = ref({});
const error = ref("");
const success = ref("");
const busy = ref(false);
const previewBusy = ref(false);
const previewPost = ref(null);
const previewOpen = ref(false);
const deleteOpen = ref(false);
const publishOpen = ref(false);
const mediaOpen = ref(false);
const mediaLoading = ref(false);
const mediaUploading = ref(false);
const mediaError = ref("");
const media = ref({ items: [], pagination: { page: 1, pages: 1, total: 0 } });
const mediaTarget = ref("cover");
const imageDescription = ref("");
const selectedMedia = ref(null);
const contentEditor = ref(null);
const formElement = ref(null);
const uploadInput = ref(null);
const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const statusOptions = [
  { value: "draft", label: "Rascunho" },
  { value: "published", label: "Publicado / agendado" },
  { value: "archived", label: "Arquivado" },
];
const dirty = computed(() => JSON.stringify(form) !== baseline.value);
const locked = computed(() => busy.value || mediaUploading.value);
const tagText = computed({
  get: () => form.tagInput || "",
  set: (value) => {
    form.tagInput = value;
  },
});
const seoTitle = computed(
  () => form.seoTitle || form.title || "Título do seu artigo",
);
const toLocalInput = (value) => {
  if (!value) return "";
  const d = new Date(value);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};
watch(
  () => props.post,
  (post) => {
    Object.keys(form).forEach((key) => delete form[key]);
    Object.assign(form, {
      title: "",
      slug: "",
      excerpt: "",
      content: "",
      category: "",
      tags: [],
      author: { name: "", bio: "", url: "" },
      cover: null,
      coverUrl: null,
      coverAlt: "",
      coverCredit: "",
      sources: [],
      seoTitle: "",
      seoDescription: "",
      status: "draft",
      ...JSON.parse(JSON.stringify(post)),
      publishedAt: toLocalInput(post.publishedAt),
    });
    form.tagInput = (form.tags || []).join(", ");
    baseline.value = JSON.stringify(form);
    errors.value = {};
    error.value = "";
    success.value = "";
  },
  { immediate: true },
);

function payload(status = form.status) {
  return {
    ...JSON.parse(JSON.stringify(form)),
    tags: (form.tagInput || "")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
    status,
    publishedAt: form.publishedAt
      ? new Date(form.publishedAt).toISOString()
      : null,
  };
}
function clearError(event) {
  success.value = "";
  const key = event.target?.id?.replace(/^blog-/, "");
  if (key && errors.value[key]) delete errors.value[key];
}
async function save(status = form.status, confirmed = false) {
  if (locked.value) return;
  if (status === "published" && !confirmed) {
    publishOpen.value = true;
    return;
  }
  busy.value = true;
  error.value = "";
  errors.value = {};
  success.value = "";
  try {
    const data = payload(status);
    const result = form._id
      ? await blogAdminApi.put(`/blog/posts/${form._id}`, data)
      : await blogAdminApi.post("/blog/posts", data);
    baseline.value = JSON.stringify(form);
    publishOpen.value = false;
    busy.value = false;
    emit("saved", result.data);
    await nextTick();
    success.value =
      status === "published"
        ? new Date(result.data.publishedAt) > new Date()
          ? "Artigo agendado. Ele aparecerá no blog na data escolhida."
          : "Artigo publicado. Ele já está disponível no blog."
        : status === "archived"
          ? "Artigo arquivado e retirado do blog público."
          : "Rascunho salvo.";
  } catch (failure) {
    errors.value = failure.response?.data?.fields || {};
    error.value = blogError(failure);
    publishOpen.value = false;
    await nextTick();
    formElement.value
      ?.querySelector('[aria-invalid="true"], .has-error input, .has-error')
      ?.focus();
  } finally {
    busy.value = false;
  }
}
async function preview() {
  if (previewBusy.value || locked.value) return;
  previewBusy.value = true;
  error.value = "";
  try {
    const { data } = await blogAdminApi.post("/blog/preview", payload("draft"));
    previewPost.value = data;
    previewOpen.value = true;
  } catch (failure) {
    error.value = blogError(failure);
  } finally {
    previewBusy.value = false;
  }
}
async function remove() {
  busy.value = true;
  error.value = "";
  try {
    await blogAdminApi.delete(`/blog/posts/${form._id}`, {
      data: { version: form.version },
    });
    baseline.value = JSON.stringify(form);
    deleteOpen.value = false;
    emit("deleted");
  } catch (failure) {
    error.value = blogError(failure);
    deleteOpen.value = false;
  } finally {
    busy.value = false;
  }
}
let mediaRevision = 0;
async function loadMedia(page = 1) {
  const current = ++mediaRevision;
  mediaLoading.value = true;
  mediaError.value = "";
  try {
    const { data } = await blogAdminApi.get("/blog/media", {
      params: { page },
    });
    if (current === mediaRevision) media.value = data;
  } catch (failure) {
    if (current === mediaRevision) mediaError.value = blogError(failure);
  } finally {
    if (current === mediaRevision) mediaLoading.value = false;
  }
}
function openMedia(target) {
  mediaTarget.value = target;
  imageDescription.value = target === "cover" ? form.coverAlt : "";
  selectedMedia.value = null;
  mediaOpen.value = true;
  loadMedia();
}
async function upload(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  if (
    file.size > 8 * 1024 * 1024 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  ) {
    mediaError.value = "Selecione um JPG, PNG ou WebP de até 8 MB.";
    event.target.value = "";
    return;
  }
  mediaUploading.value = true;
  mediaError.value = "";
  const body = new FormData();
  body.append("image", file);
  try {
    const { data } = await blogAdminApi.post("/blog/media", body);
    await loadMedia();
    selectedMedia.value = data;
  } catch (failure) {
    mediaError.value = blogError(failure);
  } finally {
    mediaUploading.value = false;
    event.target.value = "";
  }
}
async function useImage() {
  if (!selectedMedia.value) return;
  if (!imageDescription.value.trim()) {
    mediaError.value = "Descreva a imagem antes de inserir.";
    return;
  }
  if (mediaTarget.value === "cover") {
    form.cover = selectedMedia.value._id;
    form.coverUrl = selectedMedia.value.url;
    form.coverAlt = imageDescription.value.trim();
    delete errors.value.cover;
    delete errors.value.coverAlt;
  } else {
    // Escape Markdown delimiters in accessible image descriptions.
    const alt = imageDescription.value.trim().replace(/[\[\]\\\n\r]/g, " ");
    await contentEditor.value?.insert(
      `\n\n![${alt}](/blog/media/${selectedMedia.value._id})\n\n`,
    );
  }
  mediaOpen.value = false;
}
function canLeave() {
  return (
    !locked.value &&
    (!dirty.value ||
      window.confirm(
        "Existem alterações não salvas neste artigo. Sair e descartar essas alterações?",
      ))
  );
}
onBeforeRouteLeave(canLeave);
onBeforeRouteUpdate(
  (to, from) => to.params.id === from.params.id || canLeave(),
);
function beforeUnload(event) {
  if (dirty.value || locked.value) {
    event.preventDefault();
    event.returnValue = "";
  }
}
window.addEventListener("beforeunload", beforeUnload);
onBeforeUnmount(() => {
  ++mediaRevision;
  window.removeEventListener("beforeunload", beforeUnload);
});
</script>

<template>
  <form
    ref="formElement"
    class="blog-editor"
    novalidate
    @submit.prevent="save()"
    @input="clearError"
  >
    <div class="editor-top">
      <div>
        <AppButton variant="ghost" :disabled="locked" @click="emit('back')"
          ><ArrowLeft :size="16" />Todos os artigos</AppButton
        >
        <h1>{{ form._id ? "Editar artigo" : "Uma nova história" }}</h1>
        <p>
          {{
            dirty ? "Alterações ainda não salvas" : "Todas as alterações salvas"
          }}
        </p>
      </div>
      <div class="editor-actions">
        <AppButton
          variant="default"
          :loading="previewBusy"
          :disabled="locked"
          @click="preview"
          ><Eye :size="16" />Prévia</AppButton
        ><AppButton
          variant="primary"
          type="submit"
          :loading="busy"
          :disabled="mediaUploading"
          ><Save :size="16" />{{
            form.status === "published" ? "Revisar e publicar" : "Salvar artigo"
          }}</AppButton
        >
      </div>
    </div>
    <p v-if="error" role="alert" class="editor-alert">{{ error }}</p>
    <p v-if="success" role="status" class="editor-success">
      <Check :size="16" />{{ success }}
    </p>
    <fieldset :disabled="locked" class="editor-fieldset">
      <div class="editor-layout">
        <section class="editor-main" aria-label="Conteúdo editorial">
          <div class="editor-panel">
            <FormInput
              id="blog-title"
              v-model="form.title"
              label="Título do artigo"
              :maxlength="180"
              :error="errors.title"
              required
            /><FormInput
              id="blog-excerpt"
              v-model="form.excerpt"
              label="Resumo para a listagem"
              :maxlength="320"
              :error="errors.excerpt"
            /><BlogMarkdownEditor
              ref="contentEditor"
              v-model="form.content"
              :disabled="locked"
              :error="errors.content"
              @image="openMedia('content')"
            />
          </div>
          <section class="editor-panel">
            <h2>Fontes e referências</h2>
            <p class="editor-hint">
              Dê contexto e credibilidade à notícia com links para as fontes
              originais.
            </p>
            <div
              v-for="(source, index) in form.sources"
              :key="index"
              class="source-row"
            >
              <FormInput
                :id="`source-title-${index}`"
                v-model="source.title"
                label="Nome da fonte"
                :maxlength="200"
              /><FormInput
                :id="`source-url-${index}`"
                v-model="source.url"
                label="Link da fonte"
                type="url"
                :maxlength="2000"
              /><AppButton
                variant="ghost"
                :aria-label="`Remover fonte ${index + 1}`"
                @click="form.sources.splice(index, 1)"
                ><X :size="16"
              /></AppButton>
            </div>
            <p v-if="errors.sources" class="field-error">
              {{ errors.sources }}
            </p>
            <AppButton
              variant="default"
              :disabled="form.sources.length >= 20"
              @click="form.sources.push({ title: '', url: '' })"
              ><Plus :size="16" />Adicionar fonte</AppButton
            >
          </section>
          <section class="editor-panel">
            <h2>Busca e compartilhamento</h2>
            <p class="editor-hint">
              Personalize como este artigo aparece nos buscadores e nas redes
              sociais.
            </p>
            <FormInput
              id="blog-seoTitle"
              v-model="form.seoTitle"
              label="Título para SEO (opcional)"
              :maxlength="70"
              :error="errors.seoTitle"
            /><FormInput
              id="blog-seoDescription"
              v-model="form.seoDescription"
              label="Descrição para SEO (opcional)"
              :maxlength="180"
              :error="errors.seoDescription"
            />
            <div class="search-preview">
              <small
                >Prévia de busca · /blog/{{
                  form.slug || "url-do-artigo"
                }}</small
              >
              <h3>{{ seoTitle }}</h3>
              <p>
                {{
                  form.seoDescription ||
                  form.excerpt ||
                  "O resumo do artigo aparecerá aqui."
                }}
              </p>
            </div>
          </section>
        </section>
        <aside class="editor-sidebar" aria-label="Configuração da publicação">
          <section class="editor-panel">
            <h2>Publicação</h2>
            <AppSelect
              v-model="form.status"
              label="Status"
              :options="statusOptions"
              :error="!!errors.status"
              :disabled="locked"
            /><FormInput
              id="blog-publishedAt"
              v-model="form.publishedAt"
              label="Data e hora de publicação"
              type="datetime-local"
              :error="errors.publishedAt"
            />
            <p class="editor-hint">
              Horário de {{ timezone }}. Deixe em branco para publicar agora.
              Uma data futura agenda a publicação.
            </p>
            <FormInput
              id="blog-slug"
              v-model="form.slug"
              label="URL do artigo"
              placeholder="gerada-a-partir-do-titulo"
              :maxlength="180"
              :disabled="!!form.firstPublishedAt"
              :error="errors.slug"
            />
            <p class="editor-hint">
              Após a primeira publicação, a URL fica fixa para preservar os
              links.
            </p>
            <FormInput
              id="blog-category"
              v-model="form.category"
              label="Categoria"
              placeholder="Ex.: Inovação em saúde"
              :maxlength="60"
              :error="errors.category"
            /><FormInput
              id="blog-tags"
              v-model="tagText"
              label="Tags separadas por vírgula"
              :error="errors.tags"
            /><a
              v-if="form.status === 'published' && form._id"
              :href="publicBlogLink(form.slug)"
              class="editor-public-link"
              target="_blank"
              rel="noopener noreferrer"
              >Abrir artigo público <ExternalLink :size="14"
            /></a>
          </section>
          <section class="editor-panel">
            <h2>Imagem de capa</h2>
            <img
              v-if="form.coverUrl"
              class="editor-cover"
              :src="form.coverUrl"
              :alt="form.coverAlt"
            /><AppButton variant="default" @click="openMedia('cover')"
              ><ImagePlus :size="16" />{{
                form.cover ? "Trocar imagem" : "Escolher imagem"
              }}</AppButton
            >
            <p v-if="errors.cover" class="field-error">{{ errors.cover }}</p>
            <div class="cover-fields">
              <FormInput
                id="blog-coverAlt"
                v-model="form.coverAlt"
                label="Descrição da imagem"
                :maxlength="240"
                :error="errors.coverAlt"
              /><FormInput
                id="blog-coverCredit"
                v-model="form.coverCredit"
                label="Crédito da imagem"
                :maxlength="240"
                :error="errors.coverCredit"
              />
            </div>
            <p class="editor-hint">
              JPG, PNG ou WebP até 8 MB. A imagem será otimizada para
              publicação.
            </p>
          </section>
          <section class="editor-panel">
            <h2>Quem assina</h2>
            <FormInput
              id="blog-author"
              v-model="form.author.name"
              label="Nome do autor"
              :maxlength="120"
              :error="errors.author"
            /><FormInput
              id="blog-author-bio"
              v-model="form.author.bio"
              label="Sobre o autor"
              :maxlength="500"
            /><FormInput
              id="blog-author-url"
              v-model="form.author.url"
              label="Link do perfil (opcional)"
              type="url"
              :maxlength="500"
            />
          </section>
          <section v-if="form._id" class="editor-panel">
            <h2>Gerenciar artigo</h2>
            <p class="editor-hint">
              Arquive um artigo publicado para retirá-lo do blog. Para excluir,
              salve primeiro como rascunho ou arquivado.
            </p>
            <AppButton
              variant="dangerous"
              :disabled="props.post.status === 'published'"
              @click="deleteOpen = true"
              ><Trash2 :size="16" />Excluir artigo</AppButton
            >
          </section>
        </aside>
      </div>
    </fieldset>
  </form>
  <AppModal :show="previewOpen" width="1100px" @close="previewOpen = false"
    ><template #title>Prévia do conteúdo</template>
    <article v-if="previewPost" class="preview-article">
      <h1>{{ previewPost.title }}</h1>
      <p>{{ previewPost.excerpt }}</p>
      <img
        v-if="previewPost.coverUrl"
        :src="previewPost.coverUrl"
        :alt="previewPost.coverAlt"
      />
      <div v-html="previewPost.contentHtml" /></article
  ></AppModal>
  <AppModal :show="publishOpen" @close="!busy && (publishOpen = false)"
    ><template #title>Publicar este artigo?</template>
    <p>
      Confira o conteúdo, a autoria, as fontes e os direitos das imagens antes
      de publicar.
      {{
        form.publishedAt && new Date(form.publishedAt) > new Date()
          ? "O artigo ficará público na data e hora escolhidas."
          : "O artigo ficará disponível para todos assim que você confirmar."
      }}
    </p>
    <div class="dialog-actions">
      <AppButton variant="default" :disabled="busy" @click="publishOpen = false"
        >Revisar</AppButton
      ><AppButton
        variant="primary"
        :loading="busy"
        @click="save('published', true)"
        >Confirmar publicação</AppButton
      >
    </div></AppModal
  >
  <AppModal :show="deleteOpen" @close="!busy && (deleteOpen = false)"
    ><template #title>Excluir este artigo?</template>
    <p>
      “{{ form.title }}” será excluído permanentemente. As imagens permanecem
      disponíveis na biblioteca para outros artigos.
    </p>
    <div class="dialog-actions">
      <AppButton variant="default" :disabled="busy" @click="deleteOpen = false"
        >Cancelar</AppButton
      ><AppButton variant="dangerous" :loading="busy" @click="remove"
        >Excluir artigo</AppButton
      >
    </div></AppModal
  >
  <AppModal
    :show="mediaOpen"
    width="1100px"
    @close="!mediaUploading && (mediaOpen = false)"
    ><template #title>Biblioteca de imagens</template>
    <div class="media-top">
      <p>
        Imagens públicas do blog. Use apenas arquivos com autorização de
        publicação.
      </p>
      <input
        ref="uploadInput"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        class="file-input"
        aria-label="Enviar imagem"
        @change="upload"
      /><AppButton
        variant="primary"
        :loading="mediaUploading"
        @click="uploadInput?.click()"
        ><ImagePlus :size="16" />Enviar imagem</AppButton
      >
    </div>
    <p v-if="mediaError" class="editor-alert" role="alert">{{ mediaError }}</p>
    <div
      v-if="mediaLoading"
      class="media-grid"
      role="status"
      aria-label="Carregando imagens"
    >
      <SkeletonLoader v-for="n in 6" :key="n" height="140px" />
    </div>
    <div v-else-if="media.items.length" class="media-grid">
      <button
        v-for="image in media.items"
        :key="image._id"
        type="button"
        :class="[
          'media-option',
          { selected: selectedMedia?._id === image._id },
        ]"
        :aria-pressed="selectedMedia?._id === image._id"
        @click="selectedMedia = image"
      >
        <img :src="image.url" :alt="image.filename" loading="lazy" /><span>{{
          image.filename
        }}</span>
      </button>
    </div>
    <p v-else-if="!mediaError" class="editor-hint">
      Sua biblioteca está vazia. Envie a primeira imagem para começar.
    </p>
    <AppPagination
      v-if="media.pagination?.pages > 1"
      :current-page="media.pagination.page"
      :total-pages="media.pagination.pages"
      :total-items="media.pagination.total"
      :items-on-page="media.items.length"
      @page-changed="loadMedia"
    /><FormInput
      id="image-description"
      v-model="imageDescription"
      label="Descrição acessível da imagem"
      placeholder="Descreva o que a imagem mostra"
      :maxlength="240"
    />
    <div class="dialog-actions">
      <AppButton
        variant="default"
        :disabled="mediaUploading"
        @click="loadMedia(media.pagination?.page)"
        >Atualizar biblioteca</AppButton
      ><AppButton
        variant="primary"
        :disabled="!selectedMedia || mediaUploading"
        @click="useImage"
        >Inserir imagem</AppButton
      >
    </div></AppModal
  >
</template>

<style scoped>
.preview-article {
  font-size: 16px;
  line-height: 1.8;
  color: var(--slate-900);
  overflow-wrap: anywhere;
}
.preview-article img,
.preview-article :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 12px;
}
.preview-article h1 {
  font-size: 28px;
  line-height: 1.2;
}
.preview-article :deep(h2) {
  font-size: 22px;
}
.preview-article :deep(pre),
.preview-article :deep(table) {
  overflow: auto;
  max-width: 100%;
}

.editor-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 28px;
}
.editor-top h1 {
  font-size: 26px;
  font-weight: 650;
  letter-spacing: -0.02em;
  color: var(--slate-900);
  margin: 12px 0 4px;
}
.editor-top p,
.editor-hint {
  font-size: 13px;
  color: var(--slate-500);
  line-height: 1.6;
}
.editor-actions,
.dialog-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}
.editor-actions {
  align-self: flex-end;
}
.editor-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 24px;
}
.editor-main,
.editor-sidebar {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 24px;
}
.editor-panel {
  padding: 20px;
  background: #fff;
  border: 1px solid var(--borda-superficie);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-card);
  min-width: 0;
}
.editor-panel h2 {
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--slate-900);
  margin: 0 0 16px;
}
.editor-hint {
  margin: 12px 0 20px;
}
.editor-fieldset {
  border: 0;
  padding: 0;
  margin: 0;
  min-width: 0;
}
.source-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
}
.editor-cover {
  width: 100%;
  aspect-ratio: 1.6;
  object-fit: cover;
  border-radius: 12px;
  margin-bottom: 16px;
}
.cover-fields {
  margin-top: 24px;
}
.editor-alert,
.editor-success {
  padding: 12px 16px;
  border-radius: var(--radius-md);
  border: 1px solid #fecaca;
  background: #fef2f2;
  font-size: 0.875rem;
  line-height: 1.5;
  margin-bottom: 24px;
}
.editor-alert,
.field-error {
  color: var(--erro-texto);
}
.editor-success {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--sucesso-texto);
  background: #ecfdf5;
  border-color: #a7f3d0;
}
.field-error {
  font-size: 13px;
  margin: 8px 0;
}
.search-preview {
  border-top: 1px solid #e5e7eb;
  padding-top: 20px;
  overflow-wrap: anywhere;
}
.search-preview small {
  font-size: 12px;
  color: var(--slate-500);
}
.search-preview h3 {
  color: var(--azul-principal);
  font-size: 20px;
  font-weight: 500;
  margin: 8px 0;
}
.search-preview p {
  font-size: 14px;
  line-height: 1.6;
  color: var(--slate-500);
}
.editor-public-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--azul-principal);
  font-size: 13px;
}
.article-preview {
  width: 100%;
  height: 70dvh;
  border: 1px solid var(--borda-superficie);
  border-radius: 12px;
  background: #fff; box-shadow: var(--shadow-card);}
.dialog-actions {
  justify-content: flex-end;
  margin-top: 24px;
}
.media-top {
  display: flex;
  gap: 16px;
  justify-content: space-between;
  flex-wrap: wrap;
  align-items: center;
  margin-bottom: 24px;
}
.media-top p {
  font-size: 14px;
  max-width: 620px;
  color: var(--slate-500);
}
.file-input {
  display: none;
}
.media-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 24px;
}
.media-option {
  border: 1px solid var(--borda-superficie);
  padding: 8px;
  border-radius: 12px;
  background: #fff;
  color: var(--slate-900);
  text-align: left;
  min-width: 0;
  cursor: pointer; box-shadow: var(--shadow-card);}
.media-option.selected {
  outline: 2px solid var(--azul-principal);
}
.media-option img {
  width: 100%;
  aspect-ratio: 1.6;
  object-fit: cover;
  border-radius: 8px;
}
.media-option span {
  display: block;
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding-top: 8px;
}
.media-option:focus-visible {
  outline: 2px solid var(--azul-principal);
  outline-offset: 3px;
}
@media (min-width: 1024px) {
  .editor-layout {
    grid-template-columns: minmax(0, 1fr) 320px;
  }
  .media-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
@media (max-width: 600px) {
  .editor-panel {
    padding: 16px;
  }
  .source-row {
    grid-template-columns: minmax(0, 1fr);
  }
  .source-row > .app-button {
    justify-self: end;
  }
  .editor-actions {
    width: 100%;
    justify-content: space-between;
  }
  .editor-top h1 {
    font-size: 26px;
  }
}
@media (prefers-reduced-motion: reduce) {
  :deep(*) {
    animation: none !important;
    transition: none !important;
  }
}
</style>
