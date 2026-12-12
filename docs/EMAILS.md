# E-mails (gestão centralizada no painel)

Rota `/emails`, no grupo **Comunicação** da sidebar. Contrato da API, catálogo,
elegibilidade e variáveis: [api-agendadoutor/docs/EMAIL.md](../../api-agendadoutor/docs/EMAIL.md).

## O que a tela entrega

- **Catálogo de tipos de e-mail** em `AppDataTable`: nome, tipo interno,
  descrição e finalidade, categoria (Segurança e acesso, Ações da conta,
  Operacionais, Comunicados), configuração (Obrigatório / Configurável / Em
  preparo), estado global e ações.
- **Estado global por tipo**: os opcionais podem ser ativados/desativados por
  `admin` e `super admin` (botão na linha, com confirmação visual do estado).
  Obrigatórios (recuperação, códigos, avisos de segurança) não têm toggle —
  fazem parte da segurança da conta. Tipos "Em preparo" (novo acesso e login
  por código) ainda não têm fluxo acoplado.
- **Prévia**: modal com o assunto, o HTML real do template renderizado com
  dados de exemplo e a versão em texto simples.
- **Disparo de teste**: envia o template com dados de exemplo para um endereço
  autorizado — o e-mail do próprio admin (preenchido por padrão) ou um endereço
  da variável `EMAIL_TEST_RECIPIENTS`. Qualquer outro destino é recusado.

## Regras de permissão

| Ação | Quem |
| --- | --- |
| Ler catálogo e prévia | super admin, admin, suporte |
| Ativar/desativar tipo e enviar teste | super admin, admin |

`suporte` vê a tela em leitura: os botões de alteração ficam escondidos.

## Auditoria e observabilidade

- Toda alteração de estado global gera `EMAIL_TYPE_SETTING_CHANGED` no `AuditLog`
  (com `actorType: 'ADMIN'`), e todo disparo de teste gera `EMAIL_TEST_SEND`.
- Erros aparecem em toast com a mensagem amigável da API (ex.: provedor
  indisponível, tipo não configurável, endereço não autorizado).

## Verificação

`npx vitest run tests/email-admin-routes.spec.js` confere as URLs montadas com
o prefixo `/admin` já presente em `VITE_API_BASE_URL`. O store usa caminhos
relativos como `/emails/catalog`.

`npm run build` no painel e conferir manualmente: prévia de cada tipo, toggle
recusado para obrigatórios/futuros, teste apenas para endereço autorizado.
