# Prompt de design: Disparos de WhatsApp (painel admin)

Copie o bloco abaixo inteiro para a ferramenta de design (ou para quem vai
desenhar). Ele descreve o que a tela faz hoje, os dados reais que existem e o
que precisa ser melhorado. Comportamento atual:
[DISPAROS.md](DISPAROS.md). Contrato da API:
[ADMIN_DISPAROS.md](../../api-clinic/docs/ADMIN_DISPAROS.md).

---

```text
Você vai redesenhar a área "Disparos" do painel administrativo do Agenda Doutor,
um CRM para clínicas de estética e saúde no Brasil. Todo o texto da interface é
em português do Brasil.

## Contexto

O Agenda Doutor tem um número de WhatsApp da plataforma. Pela área "Disparos" a
equipe interna (admin e super admin; o perfil "suporte" só acompanha) manda a
mesma mensagem para os donos das clínicas clientes: avisos de novidade,
manutenção, cobrança, convite para eventos.

O maior risco é o WhatsApp bloquear o número por parecer robô. Por isso o
sistema nunca envia tudo de uma vez: envia UMA pessoa por vez e, entre cada
envio, espera um tempo SORTEADO dentro de uma "janela de tempo" (ex.: entre 45 e
120 segundos). Os tempos nunca se repetem. Um disparo para 300 pessoas pode
levar de 4 a 10 horas e roda no servidor; a pessoa pode fechar a página.

Só existe UM disparo ativo por vez. Ele pode ser pausado, retomado e cancelado.
Se o WhatsApp do admin desconectar, o disparo pausa sozinho.

## Quem usa e o que precisa sentir

- Usuário: operador interno, no notebook (1280–1600 px), às vezes no celular
  para conferir o andamento.
- Perguntas que a tela precisa responder em 2 segundos:
  1. Tem algo sendo enviado agora? Para quem?
  2. Quanto falta e quando termina?
  3. Deu problema com alguém? Por quê?
  4. Como paro isso agora?
- Sensação: controle e segurança. Nada de visual de "marketing explosivo".
  Calmo, claro, confiável, com o ritmo lento dos envios visível como algo
  intencional e protetor, não como lentidão.

## Linguagem visual existente (respeitar)

- Painel claro, fundo cinza muito claro, cartões brancos com borda fina cinza,
  raio 16 px nos cartões, 12 px em campos e botões, sombras quase inexistentes.
- Azul principal da marca para ação primária, foco e progresso; verde para
  sucesso; âmbar para atenção/pausa; vermelho para erro e ação destrutiva;
  cinza para neutro.
- Fonte sem serifa da interface, números tabulares. Títulos de cartão 15 px
  semibold, textos 13–14 px, dicas 12–13 px cinza.
- Componentes que já existem e devem ser reaproveitados (pode propor variações
  visuais, mas não criar componentes paralelos):
  - Cabeçalho de página: título, subtítulo e ações à direita.
  - Cartão com cabeçalho (título + subtítulo + ação) e corpo.
  - Tabela padrão com área de filtros, paginação, estado de carregamento em
    esqueleto, vazio e erro com "Tentar de novo".
  - Selo de status sempre com palavra + cor (Enviando, Pausado, Concluído,
    Cancelado, Falhou, Entregue, Lida, Na fila).
  - Aviso na página (info, atenção, erro, sucesso) com ação opcional.
  - Painel lateral (drawer) à direita, 640 px, para o formulário longo.
  - Modal de confirmação; modal de tom vermelho para ação destrutiva.
  - Barra de progresso fina (8 px), chips de atalho, controle segmentado.
  - Campos de 42 px de altura; erro aparece embaixo do campo, em vermelho, com
    ícone. Toast só para sucesso de ação.
- Ícones de linha (estilo Lucide), 16–20 px.

## Telas a desenhar

### 1. Lista de disparos (/broadcasts)

- Cabeçalho "Disparos" + subtítulo + botão primário "Novo disparo"
  (desabilitado, com explicação no hover, quando já há disparo ativo).
- Destaque do disparo ativo no topo (quando existir): trecho da mensagem,
  selo de status, "128 de 300 pessoas", barra de progresso com %, "Próximo
  envio em 1 min 12 s", "Término previsto 08/12 às 18:40" e botão "Acompanhar
  disparo". Deve parecer vivo (algo acontecendo) sem animação chamativa.
- Histórico em tabela: Criado em (data + quem criou), Mensagem e público
  (trecho + "Ativas, Pagamento atrasado"), Resultado ("298 enviadas de 300",
  "2 com falha" em vermelho), Espera ("45–120 s"), Situação. Linha clicável.
- Estados: carregando (esqueleto), vazio ("Nenhum disparo ainda" + texto do
  porquê e botão para criar), erro ao carregar ("Tentar de novo"), perfil
  suporte (aviso informando que só acompanha, sem botão de criar).

### 2. Novo disparo (drawer lateral)

Seções, de cima para baixo:
1. Mensagem: área de texto que cresce sozinha, contador "0 de 4096
   caracteres". Desejável: prévia de como a mensagem aparece num balão de
   WhatsApp.
2. Quem recebe: opções de múltipla escolha por situação de assinatura, cada uma
   com nome, dica e quantidade de donos com telefone: Ativas (212), Pagamento
   atrasado (18), Em teste grátis (64), Vitalícias (5), Inadimplentes (7),
   Assinatura incompleta (3), Incompleta expirada (11), Canceladas (140).
   Opções com zero ficam esmaecidas.
3. Janela de tempo entre as pessoas: atalhos "Cauteloso 60–180 s",
   "Equilibrado 45–120 s" (padrão), "Rápido 25–60 s" e dois campos (espera
   mínima e máxima em segundos; mínimo 20 s, máximo 900 s, diferença mínima de
   10 s). Aviso de risco quando a mínima for menor que 45 s. Explicar em uma
   frase por que os tempos são sorteados.
4. Prévia do disparo (o coração do formulário, atualiza sozinha ao mudar
   público ou janela): pessoas (230), duração estimada ("2 h 52 min a
   7 h 39 min"), início ("Assim que criar"), término previsto ("entre 17:10 e
   22:00"), avisos de "12 clínicas sem telefone ficam de fora" e "3 telefones
   repetidos recebem uma vez só", e uma LINHA DO TEMPO das primeiras 10
   pessoas: "agora — Clínica Bella Pele (Ana Souza)", "+1 min 12 s — Studio
   Lumière (Carla Dias), espera 1 min 12 s", "+2 min 55 s — …", e "e mais 220
   pessoas". Botão "Sortear de novo". Essa linha do tempo deve deixar óbvio que
   os intervalos são diferentes entre si (ex.: visual em régua/timeline com
   espaçamentos proporcionais à espera).
5. Rodapé fixo: "Cancelar" e "Revisar disparo".
- Confirmação (modal de atenção): mensagem completa, público, janela, duração
  estimada, aviso de que roda no servidor e pode ser pausado ou cancelado;
  botões "Voltar" e "Iniciar disparo" (com estado "Criando…").
- Estados: carregando público (esqueleto), erro ao carregar público, prévia
  calculando (conteúdo anterior esmaecido), erro na prévia com "Tentar de novo",
  erros por campo, erro geral no rodapé do drawer ("Não foi possível criar o
  disparo porque o WhatsApp do admin está desconectado. Conecte o número em
  Comunicação → WhatsApp da plataforma e tente de novo.").

### 3. Acompanhar disparo (/broadcasts/:id)

- Cabeçalho "Acompanhar disparo", subtítulo "Criado em 08/12 às 10:02 por
  Marina · 300 pessoas", ações: voltar para Disparos, Pausar / Retomar,
  Cancelar disparo (vermelho contorno).
- Progresso: selo de status, "128 de 300 pessoas", barra, contadores grandes
  (Enviadas 126 em verde, Com falha 2 em vermelho, Na fila 172, Não enviadas 0).
- "Agora": cartão com quem está recebendo neste instante (spinner discreto),
  a próxima pessoa com CONTAGEM REGRESSIVA grande ("em 1 min 12 s",
  atualizando a cada segundo) e a última enviada (ou que falhou). Pense em como
  mostrar o ritmo (ex.: anel/arco de espera que esvazia até o próximo envio).
- "Tempo": início, tempo decorrido, próximo envio, término previsto com "faltam
  cerca de 4 h 10 min", quem criou, quem cancelou.
- Mensagem enviada (texto completo).
- Tabela de pessoas com filtro segmentado (Todas, Na fila, Enviadas, Falhas,
  Não enviadas): #, clínica + dono + telefone mascarado "(11) •••••-4321",
  situação (Na fila, Enviando agora, Enviada, Entregue, Lida, Falhou, Não
  enviada) com o motivo da falha em texto ("O WhatsApp recusou o envio para
  este número. Confira se o telefone do dono da clínica está correto."),
  horário (enviado ou "previsto 14:32"), espera antes ("1 min 12 s", "na hora").
- Estados de situação, cada um com tratamento próprio no topo:
  - Enviando (normal, vivo).
  - Pausado manualmente (aviso âmbar: quem pausou e quando; botão Retomar em
    destaque).
  - Pausado porque o WhatsApp desconectou (aviso âmbar com ação "Abrir
    WhatsApp"; "Nenhuma mensagem foi perdida").
  - Concluído (resumo final; se houve falhas, destacar e facilitar filtrar).
  - Cancelado (quantos não foram enviados, quem cancelou).
  - Erro ao carregar (estado vazio de erro com "Tentar de novo") e erro ao
    atualizar em segundo plano (aviso discreto, mantém os dados na tela).
- Modal de cancelar (vermelho): "Cancelar este disparo?", "172 pessoas ainda
  não receberam", explicação de que não dá para desfazer; botões "Manter
  disparo" e "Cancelar disparo".

## Requisitos gerais

- Responsivo: a partir de 360 px. No celular o drawer ocupa a tela toda, os
  contadores viram grade 2×2, a tabela vira lista de cartões e a contagem
  regressiva continua visível no topo.
- Acessibilidade: contraste AA, status nunca só por cor, foco visível, alvo de
  toque ≥ 44 px, barra de progresso e contagem anunciadas para leitor de tela
  sem repetir a cada segundo.
- Textos sem jargão técnico (nada de "erro 500", "timeout", "payload", IDs).
  Mensagens dizem o que aconteceu, o porquê e o próximo passo.
- Números com separador brasileiro, datas "08/12 às 14:32", durações "1 h 30
  min", "1 min 12 s".
- Movimento: sutil e com propósito (contagem, progresso avançando, item
  "enviando agora"); respeitar "reduzir movimento".

## Entregáveis

1. As 3 telas em desktop (1440 px) e celular (390 px).
2. Todos os estados listados acima.
3. A linha do tempo da prévia e o bloco "Agora" com a contagem regressiva em
   detalhe, com 2 ou 3 alternativas de visual.
4. Lista dos componentes usados e de qualquer variação nova proposta para eles
   (cor, espaçamento, raio), para atualizar o Design System do admin.
```
