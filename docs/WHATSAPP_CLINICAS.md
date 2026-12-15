# WhatsApp das clínicas

Menu **Clínicas → WhatsApp das clínicas** (`/whatsapp-clinicas`, todos os
perfis do painel). Mostra a conexão de WhatsApp de cada clínica para o suporte
diagnosticar problemas. É dado de clínica e por isso fica na categoria Clínicas.
A tela **Comunicação → WhatsApp da plataforma** (`/whatsapp`) é o número da
plataforma, outro assunto: as duas nunca ficam na mesma categoria.

API, regras e limitações: [api-clinic/docs/ADMIN_WHATSAPP_CLINICAS.md](../../api-clinic/docs/ADMIN_WHATSAPP_CLINICAS.md).

## Arquivos

| Arquivo | Papel |
| --- | --- |
| `src/views/WhatsappClinicsView.vue` | Cartões de resumo + lista (`AppDataTable`, linha clicável) |
| `src/components/pages/whatsapp/WhatsappClinicDrawer.vue` | Painel lateral (`SideDrawer lg`) que embrulha o detalhe |
| `src/components/pages/whatsapp/WhatsappClinicDetail.vue` | Conteúdo do WhatsApp da clínica (painel e aba do detalhe), recebe dados por props |
| `src/composables/useWhatsappClinic.js` | Busca `GET /whatsapp/clinics/:id` e descarta respostas antigas |
| `src/utils/whatsappClinics.js` | Rótulos de status/eventos, formatação de data, tempo decorrido e telefone, mensagem de erro |

## Lista

- Cartões: Conectadas, Desconectadas (inclui suspensas), Aguardando QR e Envio pausado.
- Colunas: clínica (com "Envio pausado"), status (com mensagens aguardando reconexão),
  conta do WhatsApp + número, **Conectou em**, **Última desconexão** e falhas dos últimos 7 dias.
- Busca por nome (com atraso de 350 ms) e filtro de status; desconectadas vêm primeiro.
- Erro de carregamento usa o estado de erro da tabela com "Tentar de novo".

## Painel da clínica

Cada seção é um cartão padrão (`ad-card` com cabeçalho e corpo), igual às outras abas, tanto no painel quanto na aba. Destaque do status ("Conectado desde…" ou "Desconectado desde…") e avisos de envio
pausado, mensagens aguardando reconexão e falha recente do provedor. Seções: Conta do
WhatsApp (nome, número, tipo, datas de conexão/desconexão/sincronização), Últimos erros,
Mensagens dos últimos 7 dias, Histórico da conexão e Dados para depuração (ID da
instância com botão copiar, JID, último aviso do provedor, limites de envio, episódio de
desconexão). Link "Abrir clínica" leva a `/clinics/:id`.

## No detalhe da clínica

`/clinics/:id` reaproveita o mesmo conteúdo do painel (`WhatsappClinicDetail.vue`, sem o link "Abrir clínica"):

- aba **WhatsApp** (`?tab=whatsapp`);
- selo "WhatsApp · status" no cabeçalho (escondido enquanto carrega ou se a consulta falhar);
- cartão **WhatsApp** na Visão geral: status, número, conta, conectado desde (ou última conexão), última desconexão e falhas de 7 dias. Sem conexão cadastrada, mostra que a clínica ainda não conectou um número.

A busca fica em `src/composables/useWhatsappClinic.js` e é compartilhada pelo selo, pelo cartão e pela aba.

## Verificação

`npm run test:whatsapp`, `npm run test:sidebar` e `npm run build`. Conferir em desktop e
celular: lista sem rolagem da página, painel em tela cheia no celular.
