# Navegação do admin (sidebar, topbar e barra inferior)

Uma fonte só: `src/config/navigation.js` (`NAV_SECTIONS`). Dela saem a sidebar do desktop, a barra inferior do celular e o menu "Mais". Visual e medidas em [STYLE_GUIDE.md](STYLE_GUIDE.md).

## Peças

| Peça | Arquivo | Quando aparece |
| --- | --- | --- |
| Sidebar (240px aberta / 72px recolhida) | `components/layout/Sidebar.vue` | ≥ 1024px |
| Topbar (recolher menu, breadcrumb, busca de clínica, menu do usuário) | `components/layout/AdminTopbar.vue` | sempre (compacta no celular) |
| Barra inferior (4 destinos + "Mais") | `components/layout/MobileBottomNav.vue` | < 1024px |

- A busca da topbar leva a `/clinics?search=termo`; a lista de clínicas lê esse parâmetro.
- O menu do usuário tem "Trocar senha" (`/change-password`) e "Sair". É o único lugar do usuário no desktop: a sidebar não tem card de usuário.
- "Mais" abre uma folha com todas as seções e o botão Sair.

## Visual da sidebar

Igual à sidebar do `crm-clinica` ([Componentes → Sidebar](../../crm-clinica/docs/Design%20System/componentes.md#sidebar)), com os tokens do admin:

- Branca, `border-right` fina e canto superior direito arredondado (16px); fixa na altura da tela.
- Cabeçalho: logo em quadrado de 32px, "Agenda Doutor" e "Painel admin"; leva ao Dashboard.
- Títulos de seção 11px, caixa alta, `--slate-400`. Recolhida, o título vira uma divisória de 1px.
- Link 14px peso 500, `--slate-600`, raio 8px, ícone 20px. Hover: fundo `--slate-100`, texto azul e desloca 2px. Ativo: fundo `--indigo-50`, texto azul peso 600 e barra azul de 3px (60% da altura, centralizada) como `::before` do próprio item.
- Rodapé: marca Agenda Doutor e versão do `package.json`.
- Recolher: botão `PanelLeftClose`/`PanelLeftOpen` à esquerda da topbar (só ≥ 1024px). Recolhida mostra só ícones (com `title` e `aria-label`). A preferência fica em `localStorage` (`admin_sidebar_collapsed`), via `useLayoutStore().isSidebarCollapsed`.
- Larguras nos tokens `--sidebar-w` (240px) e `--sidebar-w-collapsed` (72px). O admin não tem submenus, então não há painel flutuante.

## Regras

- Seções atuais: sem título (Dashboard), **Operação**, **Gestão**, **Pessoas**, **Comunicação**, **Lia** e **Auditoria**. Só crie seção nova para um grupo grande e diferente do resto.
- Permissão por link com `roles` (`ADMIN` = super admin + admin; `SUPER` = só super admin). Seção sem link visível some.
- Link ativo: exato para `/` e para links com `exact: true` (ex.: `/lia`); por prefixo nos demais (`/clinics/123` ativa Clínicas).
- As abas da barra inferior saem de `bottomTabsFor(role)`: Início, Clínicas, Financeiro (super admin) ou Assinaturas, Lia (admin) ou Usuários, Mais.

## Estrutura atual

| Seção | Links |
| --- | --- |
| — | Dashboard `/` |
| Operação | Leads, Atendimentos, Protocolos ([OPERACAO.md](OPERACAO.md)) |
| Gestão | Clínicas, Assinaturas, Central Financeira (super), Planos (admin), Campanhas, Armazenamento (admin), Blog (admin) |
| Pessoas | Usuários, Convites, Equipe admin (super) |
| Comunicação | E-mails ([EMAILS.md](EMAILS.md), admin), Comunicados ([COMUNICADOS_EMAIL.md](COMUNICADOS_EMAIL.md), admin), Notificações, WhatsApp, Disparos ([DISPAROS.md](DISPAROS.md)), Avaliações |
| Lia | Uso e tokens, Erros e qualidade, Feedbacks (admin) |
| Auditoria | Sistema (admin), Financeira (super) |

## Como adicionar uma página

1. Crie a rota em `src/router/index.js` (com `meta.roles` se houver restrição).
2. Adicione o link em `NAV_SECTIONS` com ícone do `lucide-vue-next` e `roles` se preciso.
3. Atualize esta tabela.

## Verificação

`npm run test:sidebar` (seções por perfil, link ativo, sem card de usuário, recolher pela topbar e preferência salva), `npm run build` e conferir em 1440px (link ativo azul com a barra de 3px, breadcrumb correto, recolher e expandir pela topbar, preferência mantida ao recarregar) e em 390px (barra inferior, "Mais" abre a folha, conteúdo não fica atrás da barra).
