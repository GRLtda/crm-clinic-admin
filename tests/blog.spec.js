import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import BlogMarkdownEditor from "@/components/pages/blog/BlogMarkdownEditor.vue";
import FormInput from "@/components/global/FormInput.vue";

describe("Blog dentro do admin", () => {
  it("formata a seleção sem perder o restante do artigo", async () => {
    const wrapper = mount(BlogMarkdownEditor, {
      props: { modelValue: "Antes texto depois" },
    });
    wrapper.get("textarea").element.setSelectionRange(6, 11);
    await wrapper.get('[aria-label="Negrito"]').trigger("click");
    expect(wrapper.emitted("update:modelValue")[0][0]).toBe(
      "Antes **texto** depois",
    );
    wrapper.unmount();
  });
  it("insere uma imagem na posição do cursor", async () => {
    const wrapper = mount(BlogMarkdownEditor, {
      props: { modelValue: "Primeiro. Último." },
    });
    wrapper.get("textarea").element.setSelectionRange(10, 10);
    await wrapper.vm.insert("![Imagem](/blog/media/0123456789abcdef01234567)");
    expect(wrapper.emitted("update:modelValue")[0][0]).toBe(
      "Primeiro. ![Imagem](/blog/media/0123456789abcdef01234567)Último.",
    );
    wrapper.unmount();
  });
  it("associa o erro ao campo de conteúdo", () => {
    const wrapper = mount(BlogMarkdownEditor, {
      props: { error: "Informe o conteúdo" },
    });
    expect(wrapper.get("textarea").attributes("aria-describedby")).toContain(
      "blog-content-error",
    );
    expect(wrapper.get("#blog-content-error").text()).toBe(
      "Informe o conteúdo",
    );
    wrapper.unmount();
  });
  it("reutiliza o campo do painel com label, limite e erro acessíveis", async () => {
    const wrapper = mount(FormInput, {
      props: {
        id: "blog-title",
        label: "Título",
        maxlength: 180,
        modelValue: "",
        error: "Informe o título",
      },
      global: {
        directives: { "phone-mask": {}, "cpf-mask": {}, "cnpj-mask": {} },
      },
    });
    expect(wrapper.get("label").attributes("for")).toBe("blog-title");
    expect(wrapper.get("input").attributes("maxlength")).toBe("180");
    expect(wrapper.get("input").attributes("aria-describedby")).toBe(
      "blog-title-error",
    );
    await wrapper.get("input").setValue("Nova notícia");
    expect(wrapper.emitted("update:modelValue")[0]).toEqual(["Nova notícia"]);
    wrapper.unmount();
  });
});
