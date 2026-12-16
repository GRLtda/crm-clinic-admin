
# Operação do Whatszu

Abra Plataforma › Comunicação › Operação do Whatszu. O menu desktop e o
menu Mais no celular mostram a opção após o servidor confirmar o acesso à
conta atual. O endereço direto é /whatsapp-operacao.

A página usa o login normal do Agenda e as permissões de super admin
verificadas pelo servidor. A operação tem uma lista própria de dois
operadores autorizados, reaplicada em cada consulta. O painel é somente
leitura e exibe destinos mascarados e eventos classificados. Dados
sensíveis da sessão e conteúdo das mensagens permanecem no Whatszu.

O resumo agrega as instâncias, a fila, os envios e as falhas. A lista
permite filtrar por nome, workspace ou estado da conexão. Use o drawer de
cada instância para alternar entre envios recentes e histórico de conexão.
O período de 6, 24 ou 72 horas também vale para o drawer. Os horários
são exibidos no fuso de Brasília.

A página reutiliza os componentes da [guia de estilo](STYLE_GUIDE.md)
e as rotas do serviço de operação em /admin/whatsapp/operacao. A conta
da plataforma e a tela de conexões por clínica ficam nas mesmas rotas.
