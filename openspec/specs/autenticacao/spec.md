# Autenticação

Como o sistema funciona hoje. Mudanças entram como delta em `openspec/changes/`.

### Requisito: login por nome de usuário ou e-mail, com mensagem genérica
O login recebe `{ login, password }`. Com "@", `login` é o e-mail (localizado pelo índice cego, sem diferenciar maiúsculas); sem "@", é o nome de usuário. Falhas de conta inexistente, senha errada, conta bloqueada ou desativada recebem a mesma resposta.

#### Cenário: entrar pelo nome de usuário
- Dado o admin `master-bareh-admin`
- Quando faz login com `master-bareh-admin` e a senha certa
- Então recebe `200` com o usuário e o cookie de sessão

#### Cenário: conta inexistente e senha errada
- Quando o login falha por qualquer motivo
- Então a resposta é `401` com "Usuário, e-mail ou senha inválidos."
- E o hash da senha é calculado mesmo para conta inexistente

### Requisito: cadastro próprio do aluno
`POST /api/auth/register` recebe nome (2 a 100), nome de usuário (3 a 40; minúsculas sem acento, números e hífen), e-mail de qualquer provedor e senha (12 a 200). Cria sempre o perfil aluno, mesmo que o corpo traga outro perfil, e já abre a sessão. Limite de 10 cadastros por IP por hora.

#### Cenário: cadastro válido
- Quando um visitante se cadastra com um e-mail do Gmail
- Então recebe `201` com o usuário de perfil `student` e o cookie de sessão

#### Cenário: e-mail ou nome de usuário em uso
- Quando o e-mail (sem diferenciar maiúsculas) ou o nome de usuário já existe
- Então recebe `409`

### Requisito: conta de demonstração
Com `DEMO_ACCOUNTS=on`, `GET /api/auth/options` responde `demo: true` e `POST /api/auth/demo` abre a sessão da conta demo sem senha. Com `off`, responde `demo: false` e `POST /api/auth/demo` retorna `404`.

#### Cenário: experimentar como aluno
- Dado `DEMO_ACCOUNTS=on` e a conta criada pelo setup
- Quando o visitante faz `POST /api/auth/demo`
- Então recebe `200` com o usuário `aluno-master-bareh`, perfil `student` e `demo: true`

### Requisito: bloqueio por tentativas
Cinco falhas seguidas bloqueiam a conta por 15 minutos (`LOGIN_MAX_ATTEMPTS` e `LOGIN_LOCK_MINUTES`). Além disso, 20 tentativas por IP a cada 15 minutos.

#### Cenário: bloqueio da conta
- Dado uma conta com 4 falhas seguidas
- Quando ocorre a quinta falha
- Então a conta fica bloqueada por 15 minutos

### Requisito: sessão no servidor com cookie
A sessão usa um token de 256 bits em cookie `HttpOnly`, `SameSite=Strict`, com `Secure` e prefixo `__Host-` quando há HTTPS. Só o SHA-256 do token é guardado no banco. A sessão vence após 8 horas sem atividade (`SESSION_TTL_HOURS`, de 1 a 168) e é renovada a cada uso.

#### Cenário: sessão vencida
- Dado uma sessão sem atividade há mais de 8 horas
- Quando o usuário faz qualquer requisição autenticada
- Então recebe `401` e o cookie é removido

### Requisito: logout e revogação
O logout encerra a sessão corrente. Desativar um usuário ou trocar sua senha revoga todas as sessões dele.

#### Cenário: logout
- Quando o usuário faz `POST /api/auth/logout`
- Então a sessão é encerrada, o cookie é apagado e a resposta é `204`

### Requisito: proteção contra CSRF
Em métodos que alteram dados, um cabeçalho `Origin` de outro host é recusado com `403`.

#### Cenário: origem de outro site
- Quando uma requisição `POST` chega com `Origin` de outro host
- Então a resposta é `403`
