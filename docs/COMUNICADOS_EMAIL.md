# Comunicados por e-mail (painel)

Rota `/comunicados`, no grupo **Comunicação** da sidebar. API, worker, modelo de
dados e regras: [api-agendadoutor/docs/EMAIL_COMUNICADOS.md](../../api-agendadoutor/docs/EMAIL_COMUNICADOS.md).

## Formulário de criação

- **Natureza**: Operacional (respeita o estado global do tipo e a preferência
  "Comunicados da plataforma") ou Promocional (exige, além disso, o consentimento
  de marketing de cada conta).
- **Título** (até 120 caracteres): o assunto do e-mail vira "Título — Agenda Doutor".
- **Conteúdo**: texto simples até 4000 caracteres; parágrafos separados por linha
  em branco; quebras simples viram espaço.
- **Botão de ação (opcional)**: rótulo curto + link `https://`.
- **Para quem**: todos os usuários elegíveis, clínicas selecionadas (busca,
  seleção múltipla e contagem de contas por clínica), grupos por perfil de acesso
  (com contagem) ou destinatários específicos (um e-mail por linha, apenas contas
  existentes).

## Fluxo obrigatório antes do disparo

1. **Prévia e contagem**: o backend devolve o HTML real com dados de exemplo, o
   número de destinatários elegíveis e as exclusões por motivo (estado global
   desativado, preferência individual, sem consentimento, fora da base,
   e-mails repetidos). Nada é gravado na prévia.
2. **Revisar envio**: abre a confirmação com a contagem final e o público.
   O disparo só entra na fila ao clicar em **Confirmar e enviar**.
   Depois disso, acompanhe o envio ou use as opções de pausa e cancelamento.
3. **Acompanhamento**: o histórico mostra título, natureza, situação
   (Em envio/Pausado/Concluído/Cancelado), barra de progresso com enviados,
   falhas e sem envio, criador e data. O detalhe lista os destinatários por
   situação (com filtro e paginação) e expõe Pausar / Retomar / Cancelar.

## Regras de permissão

| Ação | Quem |
| --- | --- |
| Ler histórico e detalhes | super admin, admin, suporte |
| Prévia, criação, pausar/retomar/cancelar | super admin, admin |

## Idempotência e proteção contra duplicidade

- O envio manda o header `idempotency-key` (gerado pelo frontend na criação):
  repetir a requisição devolve o disparo existente em vez de criar outro.
- Um comunicado ativo por vez: o backend recusa criar/retomar enquanto outro
  estiver `running` ou `paused`.
- Cada destinatário tem um evento lógico próprio; o registro único de entrega do
  serviço de e-mail impede envio duplo mesmo com restart do servidor.

## Verificação

`npx vitest run tests/email-admin-routes.spec.js` confere as URLs montadas com
o prefixo `/admin` já presente em `VITE_API_BASE_URL`. O store usa caminhos
relativos como `/email-broadcasts/preview`.

`npx vitest run tests/email-broadcast-review.spec.js` verifica a prévia, a
revisão e a confirmação com envio simulado.

`npm run build` no painel e conferir manualmente: contagem da prévia refletindo
preferências/consentimento, confirmação com contagem, progresso no histórico,
pausa/retomada/cancelamento e mensagens amigáveis por campo na validação.
