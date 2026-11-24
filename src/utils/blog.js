// Use the same authenticated API client and session as the existing admin.
export { default as blogAdminApi } from "./api";
export const publicBlogLink = (slug = "") =>
  `${(import.meta.env.VITE_LANDING_URL || "https://www.agendadoutor.com").replace(/\/$/, "")}/blog${slug ? `/${slug}` : ""}`;
export const blogError = (error) =>
  error.response?.data?.error?.message ||
  error.response?.data?.message ||
  "Não foi possível concluir. Confira sua conexão e tente novamente.";
