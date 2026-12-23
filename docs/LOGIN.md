# Tela de login do admin

Arquivo: `src/views/LoginView.vue` (rota `/login`, fora do layout do painel).

## Layout

- Fundo em tela cheia na cor `--azul-principal`.
- Cartão branco (`max-width: 420px`) centralizado na horizontal e na vertical com o
  logo, o título "Painel administrativo", os campos Usuário e Senha, o botão Entrar e o
  aviso de acesso restrito.
- Rodapé "Agenda Doutor · uso interno" na base da página.
- Não há mais painel azul separado com texto de apresentação: o formulário é sempre o
  elemento central, em qualquer largura de tela.

## Comportamento

- Usuário e senha são obrigatórios; o erro aparece abaixo do próprio campo e some quando a
  pessoa volta a digitar.
- Falha de autenticação vem de `authStore.error` e aparece no `AppAlert` acima dos campos.
- Com a verificação em duas etapas ativa, o cartão pede o código antes de entrar ([Segurança da conta](SEGURANCA_CONTA.md)).
- Os acessos ficam registrados na auditoria (veja [AUDITORIA.md](AUDITORIA.md)).
