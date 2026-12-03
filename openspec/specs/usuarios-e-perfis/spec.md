# Usuários e perfis

Como o sistema funciona hoje. Mudanças entram como delta em `openspec/changes/`.

### Requisito: perfis e permissões
Há três perfis: `admin` (exclui cursos e gerencia usuários), `editor` (cadastra e edita cursos) e `student` (aluno). Visitantes e alunos só leem o catálogo. As permissões ficam centralizadas no módulo de autenticação.

#### Cenário: editor tenta gerenciar usuários
- Dado uma sessão de editor
- Quando faz `GET /api/users`
- Então recebe `403`

#### Cenário: aluno tenta cadastrar curso
- Dado uma sessão de aluno
- Quando faz `POST /api/courses`
- Então recebe `403`

### Requisito: gestão de usuários pelo admin
O admin lista, cria (qualquer perfil, com nome, nome de usuário, e-mail e senha) e altera perfil, ativação e senha de usuários.

#### Cenário: e-mail ou nome de usuário repetido
- Quando o admin cria um usuário com e-mail ou nome de usuário já cadastrado
- Então recebe `409`

#### Cenário: alterar o próprio acesso
- Quando o admin tenta desativar a própria conta ou trocar o próprio perfil
- Então recebe `409`

### Requisito: dados pessoais cifrados
E-mail e nome ficam cifrados com AES-256-GCM; o e-mail tem índice cego (HMAC-SHA-256) para login e unicidade. A chave vem de `PERSONAL_DATA_SECRET`; sem ela, API e setup não sobem. O `audit_log` não guarda e-mail nem nome.

#### Cenário: leitura direta do banco
- Quando alguém lê a tabela `users` ou o `audit_log`
- Então não encontra e-mail nem nome em texto claro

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
O setup cria o primeiro admin com `ADMIN_EMAIL`, `ADMIN_USERNAME`, `ADMIN_NAME` e `ADMIN_PASSWORD`, somente se o e-mail ainda não existir. Se existir com outro nome de usuário, só o nome muda. Trocar a senha nas variáveis não altera a senha, exceto com `setup.js reset-admin`, executado pelo operador.

### Requisito: conta de demonstração
Com `DEMO_ACCOUNTS=on`, o setup garante a conta `DEMO_STUDENT_USERNAME`, perfil aluno e `demo = true` (ADR 0025). A senha é `DEMO_STUDENT_PASSWORD` (mínimo de 8, exceção só desta conta), atualizada a cada deploy; sem ela, a conta nasce com senha aleatória e só o botão "Experimentar como aluno" entra. Nome de usuário já usado por conta comum não é tomado: o setup registra o erro e segue. O banco recusa conta demo com outro perfil; a API recusa trocar perfil ou senha dela (`409`). O admin pode desativá-la.

### Requisito: recuperação de senha
Não há recuperação por e-mail. O admin redefine a senha, o que também desbloqueia a conta. A senha do admin inicial pode ser redefinida pelo operador com `setup.js reset-admin`.
