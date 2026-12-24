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
- Larguras nos tokens `--sidebar-w` (240px) e `--sidebar-w-collapsed` (72px).

## Categorias expansíveis (iguais ao crm-clinica)

Item com `key` + `children` em `NAV_SECTIONS` vira categoria expansível, no mesmo desenho do crm-clinica ([Componentes → Sidebar](../../crm-clinica/docs/Design%20System/componentes.md#sidebar)):

- Item pai (`role="button"`, chevron que gira) abre o submenu com animação de altura. Submenu com linha guia vertical de 1px; item ativo com fundo `--slate-50`, texto azul e borda esquerda azul de 2px. Subitens fechados ficam `inert` (sem foco por teclado).
- A categoria da rota atual abre sozinha ao entrar na página; as que a pessoa abriu continuam abertas. Pai com filho ativo fica azul.
- **Recolhida:** passar o mouse, tocar, Enter ou Espaço no pai abre um **painel flutuante** ao lado (título da categoria em caixa alta + subitens com ícone). Fecha 150 ms depois de sair, com Esc (devolve o foco ao pai), clique fora, clique num subitem, troca de rota, rolagem da lista, redimensionamento ou ao expandir a sidebar. O painel vai para o `body` (`Teleport`) porque a sidebar tem `overflow`.
- Categoria sem filho visível para o perfil some. Seção sem item também.
- No celular o menu "Mais" mostra cada categoria como um grupo com título próprio (`mobileGroupsFor`).
- O breadcrumb da topbar mostra a categoria da página (`sectionOf`), ou a seção quando o item é solto.

## Regras

- Seções atuais: sem título (Dashboard), **Operação**, **Clínicas**, **Plataforma** e **Equipe e auditoria**. Só crie seção ou categoria nova para um grupo grande e diferente do resto.
- Não crie categoria com o mesmo nome da seção (a seção Clínicas tem itens soltos, sem categoria "Clínicas" dentro).
- **Não misture dado de clínica com administração da plataforma.** Tudo que é informação de uma clínica (lista, usuários, assinatura, armazenamento, WhatsApp de cada clínica) fica em **Clínicas**. Operação da plataforma (financeiro, comunicação do admin, crescimento, Lia, equipe, auditoria) fica em **Plataforma** e **Equipe e auditoria**. Exemplo: "WhatsApp das clínicas" (Clínicas) e "WhatsApp da plataforma" (Plataforma → Comunicação) são itens diferentes em categorias diferentes.
- Permissão por link com `roles` (`ADMIN` = super admin + admin; `SUPER` = só super admin). Seção sem link visível some.
- Link ativo: exato para `/` e para links com `exact: true` (ex.: `/lia`); por prefixo nos demais (`/clinics/123` ativa Clínicas).
- As abas da barra inferior saem de `bottomTabsFor(role)`: Início, Clínicas, Financeiro (super admin) ou Assinaturas, Lia (admin) ou Usuários, Mais.

## Estrutura atual

| Seção | Categoria (expansível) | Itens |
| --- | --- | --- |
| — | — | Dashboard `/` |
| Operação | — (itens soltos) | Leads, Atendimentos, Protocolos ([OPERACAO.md](OPERACAO.md)) |
| Clínicas | — (itens soltos) | Todas as clínicas, Usuários, Assinaturas, Armazenamento (admin), [WhatsApp das clínicas](WHATSAPP_CLINICAS.md) |
| Plataforma | Financeiro | Central Financeira (super), Saúde do faturamento (admin), Planos (admin) |
| Plataforma | Comunicação | E-mails ([EMAILS.md](EMAILS.md), admin), Comunicados ([COMUNICADOS_EMAIL.md](COMUNICADOS_EMAIL.md), admin), Notificações, WhatsApp da plataforma, Disparos ([DISPAROS.md](DISPAROS.md)) |
| Plataforma | Crescimento | Campanhas, Convites, Avaliações, Blog (admin) |
| Plataforma | Lia | Uso e tokens, Liberação, Erros e qualidade, Feedbacks (admin) |
| Equipe e auditoria | — | Equipe admin (super) |
| Equipe e auditoria | Auditoria | Sistema (admin), Financeira (super) |

## Como adicionar uma página

1. Crie a rota em `src/router/index.js` (com `meta.roles` se houver restrição). Use um caminho que não comece com o de outro item (ex.: `/whatsapp-clinicas`, não `/whatsapp/clinicas`), senão os dois ficam ativos juntos.
2. Adicione o item em `NAV_SECTIONS`, dentro da categoria certa (dado de clínica ou plataforma), com ícone do `lucide-vue-next` e `roles` se preciso.
3. Atualize esta tabela.

## Verificação

`npm run test:sidebar` (seções e categorias por perfil, link ativo, abrir/fechar categoria, painel flutuante recolhido, separação clínica x plataforma, sem card de usuário, recolher pela topbar e preferência salva), `npm run build` e conferir em 1440px (link ativo azul com a barra de 3px, breadcrumb correto, recolher e expandir pela topbar, preferência mantida ao recarregar) e em 390px (barra inferior, "Mais" abre a folha, conteúdo não fica atrás da barra).
