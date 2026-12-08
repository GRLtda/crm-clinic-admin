# Navegação do admin (sidebar, topbar e barra inferior)

Uma fonte só: `src/config/navigation.js` (`NAV_SECTIONS`). Dela saem a sidebar do desktop, a barra inferior do celular e o menu "Mais". Visual e medidas em [STYLE_GUIDE.md](STYLE_GUIDE.md).

## Peças

| Peça | Arquivo | Quando aparece |
| --- | --- | --- |
| Sidebar (256px, seções com título) | `components/layout/Sidebar.vue` | ≥ 1024px |
| Topbar (breadcrumb, busca de clínica, menu do usuário) | `components/layout/AdminTopbar.vue` | sempre (compacta no celular) |
| Barra inferior (4 destinos + "Mais") | `components/layout/MobileBottomNav.vue` | < 1024px |

- A busca da topbar leva a `/clinics?search=termo`; a lista de clínicas lê esse parâmetro.
- O menu do usuário tem "Trocar senha" (`/change-password`) e "Sair".
- "Mais" abre uma folha com todas as seções e o botão Sair.

## Regras

- Seções atuais: sem título (Dashboard), **Gestão**, **Pessoas**, **Comunicação**, **Lia** e **Auditoria**. Só crie seção nova para um grupo grande e diferente do resto.
- Permissão por link com `roles` (`ADMIN` = super admin + admin; `SUPER` = só super admin). Seção sem link visível some.
- Link ativo: exato para `/` e para links com `exact: true` (ex.: `/lia`); por prefixo nos demais (`/clinics/123` ativa Clínicas).
- As abas da barra inferior saem de `bottomTabsFor(role)`: Início, Clínicas, Financeiro (super admin) ou Assinaturas, Lia (admin) ou Usuários, Mais.

## Estrutura atual

| Seção | Links |
| --- | --- |
| — | Dashboard `/` |
| Gestão | Clínicas, Assinaturas, Central Financeira (super), Planos (admin), Campanhas, Armazenamento (admin), Blog (admin) |
| Pessoas | Usuários, Convites, Equipe admin (super) |
| Comunicação | Notificações, WhatsApp, Disparos ([DISPAROS.md](DISPAROS.md)), Avaliações |
| Lia | Uso e tokens, Erros e qualidade, Feedbacks (admin) |
| Auditoria | Sistema (admin), Financeira (super) |

## Como adicionar uma página

1. Crie a rota em `src/router/index.js` (com `meta.roles` se houver restrição).
2. Adicione o link em `NAV_SECTIONS` com ícone do `lucide-vue-next` e `roles` se preciso.
3. Atualize esta tabela.

## Verificação

`npm run build` e conferir em 1440px (link ativo azul, breadcrumb correto) e em 390px (barra inferior, "Mais" abre a folha, conteúdo não fica atrás da barra).
