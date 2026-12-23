import { defineConfig } from "vitest/config";
import vue from "@vitejs/plugin-vue";
import { fileURLToPath, URL } from "node:url";
export default defineConfig({
  // Arquivos de public/ (ex.: /logo_brand.svg) ficam como URL, igual no navegador.
  plugins: [vue({ template: { transformAssetUrls: { includeAbsolute: false } } })],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    environment: "jsdom",
    include: ["tests/storage.spec.js", "tests/lia-feedback.spec.js", "tests/retrospective.spec.js", "tests/blog.spec.js", "tests/finance.spec.js", "tests/billing.spec.js", "tests/sidebar.spec.js", "tests/whatsapp-clinics.spec.js", "tests/email-admin-routes.spec.js", "tests/email-broadcast-review.spec.js", "tests/api-envelope.spec.js", "tests/operation.spec.js", "tests/two-factor.spec.js", "tests/session.spec.js"],
    clearMocks: true,
  },
});
