import { defineConfig } from "vitest/config";
import vue from "@vitejs/plugin-vue";
import { fileURLToPath, URL } from "node:url";
export default defineConfig({
  plugins: [vue()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    environment: "jsdom",
    include: ["tests/storage.spec.js", "tests/lia-feedback.spec.js", "tests/retrospective.spec.js", "tests/blog.spec.js", "tests/finance.spec.js", "tests/billing.spec.js"],
    clearMocks: true,
  },
});
