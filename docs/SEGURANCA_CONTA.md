# Segurança da conta

## Verificação em duas etapas (`/security`)

Tela `src/views/SecurityView.vue`, no menu do avatar > **Segurança**. Contrato em
[Duas etapas do painel (API)](../../api-clinic/docs/auth/TWO_FACTOR.md#painel-admin).

- **Ativar:** senha atual → QR code (ou chave manual) → código → 10 códigos de recuperação, mostrados uma única vez.
- **Desativar:** pede um código do aplicativo ou de recuperação.
- **Login:** com a verificação ativa, a senha leva a uma segunda etapa no mesmo cartão. O desafio fica só na memória;
  a sessão é gravada depois do código. Desafio vencido volta para a senha com o motivo.
- **Perdeu o celular e os códigos:** um super admin desliga pela [Equipe](GESTAO_EQUIPE.md).

## Sessão

Fica em cookies que o JavaScript não lê ([contrato](../../api-clinic/docs/SESSAO_EM_COOKIE.md#painel-admin)). O navegador
guarda só o perfil (`admin_user`) e a marca de senha provisória, usados para montar a tela.

- Toda chamada passa por `src/utils/api.js`, que envia o cookie e renova a sessão no 401. **Não use `axios` direto nas
  stores:** sem a renovação, a pessoa sairia da conta a cada 15 minutos.
- Renovação recusada leva ao login. Sistema fora do ar não encerra a sessão.
- **Sair** encerra no servidor antes de limpar a tela; se falhar, avisa e a pessoa continua logada.
- O endereço do painel precisa estar em `ADMIN_ALLOWED_ORIGINS` na API (produção já está incluída).

## Proteções do navegador

`security-headers.conf` (nginx, beta) e `vercel.json` precisam ficar iguais. O nginx descarta cabeçalhos do `server`
quando o `location` declara os seus, por isso o arquivo é incluído em cada um. Script novo de terceiros precisa entrar
no `script-src`.

## Testes

`npx vitest run tests/two-factor.spec.js tests/session.spec.js`
