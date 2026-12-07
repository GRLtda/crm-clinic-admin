# Central Financeira (`/finance`)

Tela exclusiva de **super admin** (rota com `meta.roles: ['super admin']`, item "Central Financeira"
em Gestão). A tela `/subscriptions` continua funcionando e tem um atalho para cá.
Contrato da API: `api-agendadoutor/docs/CENTRAL_FINANCEIRA.md`.

## Arquivos

| Arquivo | Papel |
| --- | --- |
| `src/views/FinanceView.vue` | Cabeçalho com período (7 dias / este mês / 90 dias), KPIs, abas, drawers. |
| `src/stores/finance.js` | Pinia: resumo, assinaturas recentes, cobranças, reembolso e linha do tempo (axios de `utils/api.js`). |
| `src/utils/finance.js` | Formatação (centavos → R$, datas em São Paulo), selo do CDC, validação do reembolso. |
| `components/pages/finance/FinanceKpis.vue` | Quatro indicadores com `KPICard`. |
| `components/pages/finance/RecentSubscriptionsTable.vue` | `AppDataTable` com busca, status, plano e "Somente dentro do prazo legal". |
| `components/pages/finance/ChargesTable.vue` | `AppDataTable` de cobranças com recibo, duplicidade e botão Reembolsar. |
| `components/pages/finance/RefundDrawer.vue` | Formulário de reembolso no `SideDrawer`. |
| `components/pages/finance/WithdrawalBadge.vue` | Selo do direito de arrependimento (CDC art. 49). |
| `components/pages/finance/SubscriptionTimeline.vue` | Linha do tempo com filtros e "Carregar mais" (cursor). |

## Regras

- A API envia e recebe **centavos**. O campo de valor parcial aceita "R$ 150,00", "150" ou "150.5".
- O prazo de 7 dias vem pronto da API (`withdrawal`); o front só exibe. Renovação nunca está no prazo.
- Observação obrigatória fora do prazo ou com motivo "Outro"; o botão só habilita após marcar a confirmação.
- Cada envio do formulário usa um `X-Request-Id` próprio, reaproveitado em nova tentativa após erro
  da Stripe/rede: a API usa esse id na chave de idempotência, então não há reembolso em dobro.
- Nenhuma chave da Stripe no front; o recibo é o `receiptUrl` público da cobrança.
- Visual segue o protótipo "Central Financeira — Admin Agenda Doutor" (selos em pílula, abas
  sublinhadas, drawer de reembolso, linha do tempo), com as fontes e componentes do admin.

## Testes

`npm run test:finance` (`tests/finance.spec.js`): selo do CDC e validações do drawer.
