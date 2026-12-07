<script setup>
import { nextTick, ref } from "vue";
import {
  Bold,
  Italic,
  Heading2,
  List,
  Quote,
  Link,
  ImagePlus,
} from "lucide-vue-next";
import AppButton from "@/components/global/AppButton.vue";
const props = defineProps({
  modelValue: { type: String, default: "" },
  disabled: Boolean,
  error: String,
});
const emit = defineEmits(["update:modelValue", "image"]);
const input = ref(null);
async function insert(before, after = "", fallback = "") {
  const start = input.value?.selectionStart ?? props.modelValue.length;
  const end = input.value?.selectionEnd ?? start;
  const selected = props.modelValue.slice(start, end) || fallback;
  emit(
    "update:modelValue",
    props.modelValue.slice(0, start) +
      before +
      selected +
      after +
      props.modelValue.slice(end),
  );
  await nextTick();
  input.value?.focus();
  input.value?.setSelectionRange(
    start + before.length,
    start + before.length + selected.length,
  );
}
defineExpose({ insert });
</script>
<template>
  <div class="markdown-editor" :class="{ invalid: error }">
    <div class="markdown-tools" role="group" aria-label="Formatação do artigo">
      <AppButton
        variant="ghost"
        size="sm"
        :disabled="disabled"
        aria-label="Negrito"
        title="Negrito"
        @click="insert('**', '**', 'texto em destaque')"
        ><Bold :size="16"
      /></AppButton>
      <AppButton
        variant="ghost"
        size="sm"
        :disabled="disabled"
        aria-label="Itálico"
        title="Itálico"
        @click="insert('*', '*', 'texto')"
        ><Italic :size="16"
      /></AppButton>
      <AppButton
        variant="ghost"
        size="sm"
        :disabled="disabled"
        aria-label="Subtítulo"
        title="Subtítulo"
        @click="insert('\n\n## ', '\n\n', 'Subtítulo')"
        ><Heading2 :size="16"
      /></AppButton>
      <AppButton
        variant="ghost"
        size="sm"
        :disabled="disabled"
        aria-label="Lista"
        title="Lista"
        @click="insert('\n- ', '\n', 'Item da lista')"
        ><List :size="16"
      /></AppButton>
      <AppButton
        variant="ghost"
        size="sm"
        :disabled="disabled"
        aria-label="Citação"
        title="Citação"
        @click="insert('\n> ', '\n', 'Citação')"
        ><Quote :size="16"
      /></AppButton>
      <AppButton
        variant="ghost"
        size="sm"
        :disabled="disabled"
        aria-label="Inserir link"
        title="Inserir link"
        @click="insert('[', '](https://)', 'texto do link')"
        ><Link :size="16"
      /></AppButton>
      <AppButton
        variant="ghost"
        size="sm"
        :disabled="disabled"
        @click="emit('image')"
        ><ImagePlus :size="16" />Imagem</AppButton
      >
    </div>
    <label class="editor-label" for="blog-content">Conteúdo do artigo</label>
    <textarea
      id="blog-content"
      ref="input"
      :value="modelValue"
      :disabled="disabled"
      :aria-invalid="!!error"
      :aria-describedby="
        error ? 'blog-content-error blog-content-help' : 'blog-content-help'
      "
      maxlength="100000"
      placeholder="Comece a sua próxima história…"
      @input="emit('update:modelValue', $event.target.value)"
    />
    <p id="blog-content-help" class="editor-help">
      Use a barra para formatar em Markdown. A prévia mostra o artigo como ele
      será publicado. HTML e imagens externas não são permitidos.
    </p>
    <p v-if="error" id="blog-content-error" class="editor-error" role="alert">
      {{ error }}
    </p>
  </div>
</template>
<style scoped>
.markdown-editor {
  border: 1px solid var(--borda-superficie);
  border-radius: 14px;
  overflow: hidden;
  background: #fff; box-shadow: var(--shadow-card);}
.markdown-editor.invalid {
  border-color: var(--erro-texto);
}
.markdown-tools {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 8px;
  border-bottom: 1px solid var(--borda-superficie);
  background: var(--slate-100);
}
.editor-label {
  display: block;
  padding: 16px 20px 0;
  font-size: 13px;
  font-weight: 500;
}
textarea {
  display: block;
  width: 100%;
  min-height: 440px;
  resize: vertical;
  border: 0;
  background: transparent;
  color: var(--slate-900);
  font: 400 16px/1.85 var(--fonte-principal);
  padding: 16px 20px;
  outline-offset: -3px;
}
textarea:focus-visible {
  outline: 2px solid var(--azul-principal);
}
.editor-help,
.editor-error {
  font-size: 12px;
  padding: 0 20px 16px;
  color: var(--slate-500);
  line-height: 1.6;
}
.editor-error {
  color: var(--erro-texto);
}
@media (max-width: 600px) {
  textarea {
    min-height: 320px;
    padding: 16px;
  }
}
</style>
