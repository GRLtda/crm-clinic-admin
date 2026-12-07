# Cabeçalho padrão de página (`AppPageHeader`)

**Regra:** toda página do painel começa com `src/components/global/AppPageHeader.vue` dentro de `.ad-page`. Título `h1` de 26px (peso 650; 22px no celular) e subtítulo de 14px em `--slate-500`. O breadcrumb da topbar já mostra a seção, então o cabeçalho **não tem ícone**. Não crie `<h1>` próprios. Ver [STYLE_GUIDE.md](STYLE_GUIDE.md).

```vue
<div class="ad-page">
  <AppPageHeader title="Clínicas" subtitle="Acompanhe as clínicas, seus planos e o status da assinatura.">
    <template #actions>
      <AppSegmented v-model="period" :options="PERIODS" label="Período" />
      <button class="ad-btn pri"><Plus :size="16" /> Convidar clínica</button>
    </template>
  </AppPageHeader>
  …
</div>
```

| Prop / slot | Descrição |
| --- | --- |
| `title` | Obrigatório. Igual ao nome do item no menu. |
| `subtitle` | Uma frase curta sobre o que a página mostra. |
| slot `actions` | Filtros de período e ações da página, à direita (abaixo do título no celular). |

A prop `icon` continua aceita por compatibilidade, mas não é exibida.

## Exceções

- Detalhes (`/clinics/:id`, `/campaigns/:id`) usam um cartão de cabeçalho com avatar, nome, badges e meta.
- Login e troca de senha ficam fora do layout do painel.
- `StoragePanel` dentro do detalhe da clínica usa título de seção, não de página.
