# 0005 · Perfis admin e editor, com leitura pública

Status: substituída
Substituída por: 0019
Data: 2026-12-01

## Contexto
A lista de cursos funciona como catálogo. Excluir é a operação de maior risco, e alguém precisa gerir os acessos.

## Decisão
Leitura de cursos sem login. Editor cadastra e edita; admin também exclui e gere usuários (criar, mudar perfil, desativar, redefinir senha). O admin não altera o próprio acesso. O primeiro admin é criado na implantação a partir de `ADMIN_EMAIL` e `ADMIN_PASSWORD`. Toda alteração vai para o `audit_log` com autor e `X-Request-Id`.

## Consequências
+ perda acidental de dados restrita a quem tem perfil de admin
+ o sistema nunca fica sem administrador por engano
+ trilha de auditoria de quem mudou o quê
- usuários são desativados, não excluídos (preserva a autoria), o que exige política de retenção (LGPD)
