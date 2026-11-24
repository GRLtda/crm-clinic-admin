# Blog no painel existente

O menu **Gestão → Blog** usa o `AdminLayout`, a sidebar, a topbar, a store
`auth-admin`, as guardas de navegação e o client `utils/api.js` existentes.
Não há login, sessão ou shell editorial independentes.

Rotas `/blog`, `/blog/novo` e `/blog/:id`, restritas a `admin` e `super admin`.
Usuários de suporte não veem o item e as guardas e a API negam a edição.

A listagem reutiliza `AppPageHeader`, `AppDataTable`, `SearchInput`, `AppSelect`,
`StatusBadge` e `AppButton`. Edição e biblioteca usam `FormInput`, `AppSelect`,
`AppModal`, `AppPagination`, `SkeletonLoader` e `AppButton`. Os componentes do
blog ficam em `components/pages/blog`. Não foi criado outro conjunto de
controles gerais. O visual segue o painel claro existente.

`FormInput` recebeu `id` e `maxlength` opcionais, com associação entre label,
campo e erro. O padrão visual do componente permanece o mesmo.

As operações usam `/blog/*` relativo à configuração administrativa atual de
`VITE_API_BASE_URL`, incluindo autenticação e refresh já existentes. Links
públicos reutilizam `VITE_LANDING_URL`, com fallback para
`https://www.agendadoutor.com/blog`.

O editor permite rascunho, publicação imediata/agendada, arquivamento,
exclusão confirmada, imagens da biblioteca/S3, autoria, referências e SEO.
O agendamento mostra o fuso do dispositivo e envia UTC. A prévia é do conteúdo
do artigo, em `AppModal`, antes de publicá-lo. Não há autosave: use Salvar artigo.

O servidor valida os dados, preserva a URL após a primeira publicação e usa
versão para impedir sobrescrita de edições concorrentes. Erros mantêm o texto
local e avisam ao editor. A biblioteca conserva imagens para reutilização após
excluir um artigo; não há limpeza automática de mídia órfã.

Verificação: `npm.cmd run build` e `npm.cmd run test:storage` (testes existentes
e do editor). O fluxo completo com a LP e a API roda por
`npm.cmd run test:blog:browser` no repositório da API, usando dados isolados e
S3 em memória. Não há acesso ao bucket ou aos dados de produção nesses testes.
