# Disparos (WhatsApp em massa)

Menu **Plataforma → Comunicação → Disparos** (`/broadcasts`). Envia uma mensagem de WhatsApp
para os donos das clínicas, uma pessoa por vez, com uma espera sorteada entre
cada envio para o número não ser bloqueado.

API, regras do sorteio, worker e erros:
[api-clinic/docs/ADMIN_DISPAROS.md](../../api-clinic/docs/ADMIN_DISPAROS.md).
Prompt do visual: [DISPAROS_PROMPT_DESIGN.md](DISPAROS_PROMPT_DESIGN.md). Design aprovado (telas, estados e alternativas):
[Disparos de WhatsApp — painel admin](https://claude.ai/artifact/Tiq99kaHQJ8U5K5fe3T2Hj).

## Arquivos

| Arquivo | Papel |
| --- | --- |
| `src/views/BroadcastsView.vue` | Lista: disparo em andamento no topo e histórico (`AppDataTable`) |
| `src/components/pages/broadcasts/BroadcastFormDrawer.vue` | Criação (`SideDrawer lg`) com prévia da janela de tempo |
| `src/views/BroadcastDetailView.vue` | Acompanhamento (`/broadcasts/:id`) |
| `src/components/pages/broadcasts/BroadcastWaitRing.vue` | Anel de espera que esvazia até o próximo envio (`size` sm 44 px / lg 148 px, `progress` 0–1, `paused`) |
| `src/utils/broadcasts.js` | Chamadas à API, rótulos, atalhos de janela, formatação de tempo (`08/12 às 14:32`, `1 min 12 s`), `waitProgress` do anel e `whatsappHtml` da prévia |

A tela **WhatsApp** (`/whatsapp`) é o número da plataforma ([WhatsApp das clínicas](WHATSAPP_CLINICAS.md) mostra o das clínicas) e continua com a conexão e a mensagem de
teste; o antigo card "Envio em massa" virou um atalho para Disparos.

## Lista (`/broadcasts`)

- **Novo disparo** fica desabilitado enquanto houver disparo ativo; passar o
  mouse ou focar mostra o motivo (no celular o motivo aparece embaixo do botão).
- **Disparo em andamento** (`.ad-card.is-live`): selo com ponto pulsando
  (`StatusBadge live`), trecho da mensagem e público, "128 de 300 pessoas",
  barra segmentada (enviadas em verde, falhas em vermelho), contagem de enviadas,
  falhas e fila, e o anel de espera com "Próximo envio em…" e o término previsto.
  A lista não recebe a espera sorteada da próxima pessoa; o anel usa o meio da
  janela como referência. O leitor de tela ouve o progresso a cada envio, nunca a
  cada segundo.
- **Histórico** (`AppDataTable`): criado em + quem criou, mensagem e público,
  resultado (falhas em vermelho), espera e situação. Vazio explica para que serve
  o disparo e oferece **Criar primeiro disparo**.

## Permissões

- `super admin` e `admin`: criam, pausam, retomam e cancelam.
- `suporte`: só acompanha (vê um aviso explicando isso e não vê os botões).

## Criar um disparo

1. **Mensagem**: texto com contador (até 4.096). O campo cresce sozinho. Abaixo,
   a prévia num balão de WhatsApp (*negrito*, _itálico_ e ~riscado~ como no app;
   o texto é escapado antes, `whatsappHtml`).
2. **Quem recebe**: cartões de múltipla escolha com nome, dica e o número de donos
   com telefone (Ativas e Pagamento atrasado vêm marcadas). Grupos com zero ficam
   esmaecidos e desabilitados.
3. **Janela de tempo**: espera mínima e máxima em segundos, com atalhos
   *Cauteloso 60–180 s*, *Equilibrado 45–120 s* (padrão) e *Rápido 25–60 s*.
   Abaixo de 45 s aparece um aviso de risco.
4. **Prévia do disparo** (atualiza 400 ms depois de cada mudança; enquanto
   recalcula, o conteúdo anterior fica esmaecido com "Atualizando prévia"):
   pessoas, duração estimada (faixa), início, término previsto, uma **régua** em
   que a distância entre os pontos é a espera de cada uma das 10 primeiras
   pessoas, e a lista delas com a espera sorteada (barra proporcional). **Sortear de novo** pede
   outro sorteio. Clínicas sem telefone e telefones repetidos são informados.
5. **Revisar disparo** abre a confirmação com a mensagem e a estimativa.
   **Iniciar disparo** envia com `idempotency-key` (clique duplo não cria dois)
   e abre o acompanhamento.

Erros de campo aparecem no próprio campo (local e `fields` da API). Falhas sem
campo (WhatsApp desconectado, disparo já em andamento, sem conexão) aparecem no
`AppAlert` no rodapé do drawer, acima dos botões, sem apagar o que foi digitado. O botão **Novo disparo**
fica desabilitado enquanto houver um disparo ativo.

## Acompanhar

- Aviso de situação no topo: pausado por alguém (com **Retomar disparo**),
  pausado porque o WhatsApp desconectou (**Abrir WhatsApp**, "Nenhuma mensagem
  foi perdida"), concluído com falhas (**Ver as N falhas** filtra a tabela),
  concluído sem falhas e cancelado (`AppAlert tone=neutral`, **Ver não enviadas**).
- Progresso: selo, "N de M pessoas", barra segmentada e contadores grandes:
  enviadas (verde), com falha (vermelho, com **Ver falhas**), na fila e não
  enviadas.
- **Agora** (`.ad-card.is-live` enquanto ativo): anel grande com a contagem
  regressiva no centro, a próxima pessoa e a espera sorteada desta vez, quem está
  recebendo (spinner) e a última enviada ou falha.
- **Tempo**: início, tempo decorrido, próximo envio, término previsto com o
  tempo restante, quem criou e quem cancelou.
- Mensagem enviada, dentro do cartão Tempo.
- Tabela de pessoas com filtro (Todas, Na fila, Enviadas, Falhas, Não
  enviadas): clínica, dono, telefone mascarado, situação (inclui Entregue/Lida
  do webhook), motivo da falha, horário enviado ou previsto e espera antes.
- Ações: **Pausar**, **Retomar**, **Cancelar disparo** (modal de tom `danger`
  com quantas pessoas ainda não receberam; o foco abre em **Manter disparo**).
  Falha na ação aparece em `AppAlert` no topo, não em toast.

No celular (até 720 px) uma barra com o anel, a contagem e "128/300" fica presa
no topo enquanto a página rola, os contadores viram grade 2×2 e as tabelas viram
cartões. Animações (ponto do selo, anel, spinner) respeitam "reduzir movimento".

A contagem regressiva usa a hora do servidor (`serverTime`) para não pular.
A tela consulta a API a cada 5 s só enquanto o disparo está ativo e a aba está
visível; para ao sair da tela. A lista atualiza o card do disparo ativo a cada
10 s. O envio roda no servidor: fechar a página não interrompe nada.

## Como verificar

1. `npm run build` no `crm-clinica-admin`.
2. API local com o worker (`npm run dev` em `api-clinic`) e WhatsApp do admin
   conectado em `/whatsapp`.
3. Em `/broadcasts`, crie um disparo com um público pequeno e janela
   *Rápido*. Confira a prévia, a confirmação e o redirecionamento.
4. No acompanhamento, veja a primeira pessoa enviada, o anel e a contagem
   regressiva da próxima, pause, retome e cancele. Confira também em 390 px.
5. Testes da API: `npm run test:admin-broadcasts` em `api-clinic`.
