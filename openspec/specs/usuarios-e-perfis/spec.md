# Usuários e perfis

Como o sistema funciona hoje. Mudanças entram como delta em `openspec/changes/`.

### Requisito: perfis e permissões
Há dois perfis: `admin` (exclui cursos e gerencia usuários) e `editor` (cadastra e edita cursos). Visitantes não autenticados só leem a lista pública. As permissões ficam centralizadas no módulo de autenticação.

#### Cenário: editor tenta gerenciar usuários
- Dado uma sessão de editor
- Quando faz `GET /api/users`
- Então recebe `403`

### Requisito: gestão de usuários pelo admin
O admin lista, cria (perfil `admin` ou `editor`) e altera perfil, ativação e senha de usuários.

#### Cenário: e-mail repetido
- Quando o admin cria um usuário com e-mail já cadastrado
- Então recebe `409`

#### Cenário: alterar o próprio acesso
- Quando o admin tenta desativar a própria conta ou mudar o próprio perfil
- Então recebe `409`

### Requisito: desativar não exclui
Usuários são desativados, nunca excluídos, para preservar a autoria na auditoria. Um usuário desativado não entra no sistema. O banco recusa `DELETE` em `users`, inclusive para operadores.

#### Cenário: exclusão direta no banco
- Quando alguém executa `DELETE FROM users`
- Então o banco recusa a operação

#### Cenário: usuário desativado tenta entrar
- Dado um usuário com `active = false`
- Quando faz login com a senha correta
- Então recebe a mesma mensagem genérica de falha de login

### Requisito: admin inicial
O serviço `migrate` cria o primeiro admin com `ADMIN_EMAIL` e `ADMIN_PASSWORD`, somente se ele ainda não existir. Trocar essas variáveis depois não altera a senha.

### Requisito: recuperação de senha
Não há recuperação por e-mail. O admin redefine a senha, o que também desbloqueia a conta.
