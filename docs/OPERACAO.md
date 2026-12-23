# Operação

Menu com três telas, para super admin, admin e suporte (suporte só lê):

- **Leads** (`/operation/leads`): quadro por etapa e lista. Arrastar o cartão ou abrir e escolher a etapa.
- **Atendimentos** (`/operation/conversations`): responsável de cada conversa e quem está esperando. Parada = 10 minutos ou mais.
- **Protocolos** (`/operation/protocols`): o que foi encaminhado e quem assumiu.

As três usam `GET /operation` (`useOperation`, renovado a cada 20 s com a aba visível).
"Em teste" e "Assinou" seguem a conta do cliente; a API recusa a escolha manual. "Perdido" exige motivo.
Erro de um campo aparece abaixo dele (`fields` da API) e some ao editar; falha geral vai no topo do painel lateral,
sempre com o motivo (`failureMessage` em `utils/operation.js`). Telefone repetido oferece abrir o lead que já existe.
O texto das conversas não vem para o painel. Regras das etapas: `docs/OPERACAO_AGENTES.md` da API.
