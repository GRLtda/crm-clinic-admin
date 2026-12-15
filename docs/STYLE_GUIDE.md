# Style guide do painel admin

Guia único para qualquer tela nova ou alterada. Os valores vivem em `src/css/global.css` (tokens e classes `ad-*`) e nos componentes de `src/components/global`. **Não use cor, raio ou sombra soltos no CSS de uma página:** use o token. Se faltar algo, crie o token ou a classe aqui primeiro.

## 1. Fundamentos

### Cores

| Papel | Token | Valor | Uso |
| --- | --- | --- | --- |
| Marca | `--azul-principal` | `#0057ff` | Botão primário, link, item ativo, série 1 |
| Marca (hover) | `--azul-hover` | `#0047d6` | Hover do primário |
| Fundo de destaque | `--azul-50` / `--azul-100` | `#eff6ff` / `#dbeafe` | Item ativo, ícone informativo, avatar |
| Borda ao vivo | `--azul-200` | `#bfd3ff` | Cartão de algo em andamento (`.ad-card.is-live`), prévia do disparo |
| Texto principal | `--slate-900` | `#0f172a` | Títulos, valores |
| Texto de apoio | `--slate-700` / `--slate-600` | `#334155` / `#475569` | Corpo, rótulos |
| Texto secundário | `--slate-500` | `#64748b` | Subtítulos, dicas, metadados |
| Detalhe terciário | `--slate-400` | `#94a3b8` | Só ícone dentro de campo; nunca texto (contraste baixo) |
| Fundo da página | `--slate-50` | `#f8fafc` | Fundo do `main` |
| Borda de cartão | `--borda-superficie` | `#e9edf3` | Cartões, tabelas, drawers |
| Divisória interna | `--borda-separacao` | `#edf2f7` | Linhas entre itens |
| Borda de campo | `--borda-controle` / `--borda-hover` | `#e5e7eb` / `#d1d5db` | Inputs, selects, botões secundários |
| Sucesso | `--sucesso-texto` / `--sucesso-forte` | `#047857` / `#10b981` | Ativo, pago, concluído |
| Atenção | `--atencao-texto` / `--atencao-forte` | `#b45309` / `#f59e0b` | Em teste, pendente, perto do limite |
| Erro | `--erro-texto` / `--erro-forte` | `#dc2626` / `#ef4444` | Atrasado, falha, ação destrutiva |
| Roxo | `--roxo-texto` / `--roxo-fundo` | `#7c3aed` / `#f5f3ff` | Vitalícia, Lia, casos especiais |

As cores do WhatsApp (`--whatsapp-fundo`, `--whatsapp-balao`, `--whatsapp-texto`, `--whatsapp-meta`) são de terceiros e só aparecem na prévia de mensagem dos Disparos, para a pessoa reconhecer o contexto.

As cores de status são **reservadas para estado**: nunca use verde/âmbar/vermelho como cor de série de gráfico.

### Tipografia

- Fonte: **DM Sans** (`--fonte-principal`); números e IDs técnicos em **DM Mono** (`--fonte-mono`, classe `.ad-mono`).
- Números em tabelas, KPIs e contadores usam `.ad-num` (algarismos de largura fixa).

| Elemento | Tamanho | Peso |
| --- | --- | --- |
| Título da página (`h1`) | 26px (22px no celular) | 650 |
| Título de cartão (`.ad-card-head h3`) | 15px | 600 |
| Subtítulo de cartão | 12.5px, `--slate-500` | 400 |
| Valor de KPI | 28px | 650 |
| Corpo / células | 14px | 400–500 |
| Rótulo de campo | 13px, `--slate-700` | 600 |
| Dica (`.ad-hint`) | 12.5px, `--slate-500` | 400 |
| Cabeçalho de tabela | 11px maiúsculo, espaçado | 600 |

### Raios, sombras e medidas

| Token | Valor | Onde |
| --- | --- | --- |
| `--radius-xs` | 6px | Tag, código |
| `--radius-sm` | 8px | Botão |
| `--radius-ui` | 10px | Item do menu, controle segmentado, ícone em caixa |
| `--radius-md` | 12px | Campo, caixa interna, alerta |
| `--radius-card` | 14px | Cartão |
| `--radius-lg` | 16px | Tabela, modal |
| `--radius-drawer` | 18px | Drawer, folha (sheet) no celular |
| `--radius-pill` | 999px | Badge, chip, barra |
| `--shadow-card` | sombra suave | Cartões e tabelas |
| `--shadow-pop` | média | Menus e popovers |
| `--shadow-modal` | forte | Modal e drawer |
| `--shadow-foco` | anel azul 3px | Foco de campo |

Alturas: botão 40px (`sm` 32px), campo 42px, linha de tabela 60px, cabeçalho de tabela 42px, item do menu 40px, topbar 64px, barra inferior 64px, sidebar 240px (72px recolhida, ver [SIDEBAR.md](SIDEBAR.md#visual-da-sidebar)).

### Ícones

Somente **`lucide-vue-next`**. Tamanhos: 16 em botões e campos, 18 no menu, 14 dentro de badges/erros de campo, 20–22 em ícones de destaque (`.ad-ico`). `stroke-width` padrão (2). Não use ícone sem texto, exceto em botão com `aria-label`.

## 2. Estrutura de página

```vue
<template>
  <div class="ad-page">
    <AppPageHeader title="Clínicas" subtitle="Uma frase dizendo o que a página mostra.">
      <template #actions>…</template>
    </AppPageHeader>
    <AppAlert v-if="error" tone="error" title="Não foi possível carregar …">…</AppAlert>
    <div class="ad-grid ad-grid-kpi">…KPICard…</div>
    <section class="ad-grid ad-grid-2-1">…ad-card…</section>
    <AppDataTable …/>
  </div>
</template>
```

- `.ad-page` empilha os blocos com 24px de espaço. Não use `margin-bottom` entre blocos.
- Grades: `.ad-grid-2`, `-3`, `-4`, `-kpi` (auto 210px+), `-2-1`, `-1-2`. Abaixo de 1100px viram uma coluna (KPIs em 2).
- Cartão: `.ad-card` > `.ad-card-head` (h3 + p, ações à direita) > `.ad-card-body` (padding 20px).
- Layout do painel (`AdminLayout`): sidebar ≥ 1024px; abaixo disso, topbar compacta + `MobileBottomNav` (4 destinos + "Mais"). O menu sai de `src/config/navigation.js`, ver [SIDEBAR.md](SIDEBAR.md).

## 3. Componentes

| Componente | Quando usar |
| --- | --- |
| `AppPageHeader` | Topo de toda página: `title`, `subtitle`, slot `actions` |
| `AppButton` / `.ad-btn` | Botões. Variantes: padrão, `pri`, `ghost`, `danger`, `danger-outline`, `danger-soft`, `sm`, `icon` |
| `AppSegmented` | Período e troca de visão (`[{ label, value }]`) |
| `.ad-tabs` | Abas de página (detalhe da clínica, central financeira). A linha de base é `box-shadow` interno e os itens não têm margem negativa, para não criar barra de rolagem vertical; só rola na horizontal quando faltar largura |
| `KPICard` | Indicador: `title`, `value`, `icon`, `tone`, `loading`; slot para delta/dica |
| `AreaChart` / `DoughnutChart` | Séries no tempo / composição (≤ 4 fatias + "Outros") |
| `AppDataTable` | Toda listagem. Ver [TABELA_PADRAO.md](TABELA_PADRAO.md) |
| `StatusBadge` | Estado, sempre com palavra: `variant` (success, warning, danger, info, violet, neutral) e `label`. `live` faz o ponto pulsar devagar para algo em andamento (some com "reduzir movimento") |
| `.ad-tag` | Atributo neutro (plano, cargo, tipo) |
| `AppAlert` | Aviso na página: `tone` (error, warning, info, success, neutral), `title`, slot `actions`. `neutral` é para algo encerrado sem ação urgente (ex.: disparo cancelado) |
| `AppEmptyState` | Vazio ou erro dentro de um bloco: `title`, `text`, `icon`, `tone`, slot `actions` |
| `AppModal` | Confirmação e formulário curto. Centralizado no desktop, folha inferior ≤ 720px |
| `SideDrawer` | Detalhe de um registro e formulário longo: `size` (sm/md/lg/xl), `title`, `subtitle`, slot `footer` |
| `FormInput`, `AppSelect`, `PasswordInput`, `SearchInput`, `.ad-control` | Campos (42px, raio 12) |
| `.ad-switch` | Liga/desliga (checkbox com `role="switch"`) |
| `input[type=radio]`, `input[type=checkbox]` | Visual próprio em `global.css` (azul com marcador quando marcado). `normalize.css` não deve devolver `appearance: auto`, senão o estado marcado some |
| `.ad-meter`, `.ad-stack` | Barra de progresso (tons `ok`/`warn`/`err` no contêiner) e barra empilhada. `.ad-meter.seg` aceita vários `<span>` lado a lado, cada um com `ok`/`err`/`warn` (ex.: enviadas + falhas) |
| `.ad-card.is-live` | Cartão de algo acontecendo agora: só troca a borda para `--azul-200`, sem sombra nova |
| `.ad-rank`, `.ad-kv`, `.ad-list`, `.ad-ico`, `.ad-delta`, `.ad-legend`, `.ad-dot` | Ranking com barra, pares chave–valor (`dl`), listas, ícone em caixa, variação, legenda |

**Props de ícone.** Toda prop que recebe um ícone (`icon`, `emptyIcon` etc.) declara
`type: [Object, Function]`: os ícones do `lucide-vue-next` são componentes funcionais
e chegam como `Function`. Declarar só `Object` gera o aviso
`Invalid prop: type check failed for prop "icon"` no console. Ex.: o filtro de origem
de `ClinicsListView` usa `<AppSelect :icon="Megaphone">`.

## 4. Estados (obrigatórios em toda lista e painel)

1. **Carregando:** `SkeletonLoader` no formato do conteúdo final (ou `loading` em `KPICard`/`AppDataTable`). Nunca "Carregando…" sozinho, nunca zeros enquanto busca.
2. **Vazio:** título curto + uma frase dizendo o porquê e o que fazer. Com filtro ativo, ofereça "Limpar filtros".
3. **Erro:** diga o que falhou e ofereça **Tentar de novo**; mantenha filtros e o que foi digitado. Use `AppAlert` no topo da área afetada ou `error` no `AppDataTable`.
4. **Conteúdo.**

Outras regras:

- **Erro de campo** aparece abaixo do campo (`.ad-field-error` com ícone `CircleAlert`), não em toast.
- **Botão salvando:** desabilitado, com spinner e texto "Salvando…"/"Enviando…".
- **Toasts** (`vue-toastification`): sucesso some em 5s; **erro fica até fechar**. Use toast só para resultado de ação, nunca para erro de carregamento de página.
- **Sem `alert()`, `confirm()` ou `prompt()`** do navegador: use `AppModal`.
- Ação destrutiva: modal com tom `danger`, botão `danger` com verbo claro ("Excluir campanha").

## 5. Texto (pt-BR)

- Frases curtas, voz ativa, sem jargão técnico na tela ("O servidor não respondeu", não "Erro 504").
- Botões com verbo: "Salvar plano", "Convidar clínica", "Tentar de novo".
- Status sempre como badge com palavra: Ativa, Em teste, Atrasada, Cancelada, Vitalícia.
- Datas `dd/mm/aaaa`; dinheiro `R$ 1.234,56`; números com separador de milhar.
- Título da página igual ao item do menu.

## 6. Celular

- Breakpoints: **1100px** (grades viram 1 coluna), **1024px** (sidebar → barra inferior), **720px** (tabelas viram cartões, modal vira folha inferior).
- O conteúdo deixa espaço para a barra inferior (`--bottomnav-h`) e os toasts ficam acima dela.
- Alvos de toque com pelo menos 40px. Ações do cabeçalho quebram para baixo do título.
- Teste toda tela nova em 390px de largura.

## 7. Gráficos

- Paleta de séries em ordem fixa: `--serie-1` azul, `--serie-2` laranja, `--serie-3` verde-azulado, `--serie-4` roxo; demais em "Outros" (`--serie-neutra`).
- Linhas de 2px, sem pontos até o hover; só a primeira série preenchida.
- Um eixo só; legenda sempre que houver 2+ séries; texto nunca na cor da série.
- Rosca: total no centro, legenda com valor e %; no máximo 4 fatias + "Outros".

## 8. Checklist antes de abrir PR

- [ ] Página dentro de `.ad-page` com `AppPageHeader`.
- [ ] Só tokens no CSS (`grep -E "#[0-9a-f]{6}"` no arquivo deve achar quase nada).
- [ ] Ícones do lucide.
- [ ] Carregando, vazio e erro implementados.
- [ ] Nenhum botão ou dado que não funcione de verdade na tela.
- [ ] Conferido em 1440px e 390px; `npm run build` sem erros.
