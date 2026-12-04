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

### Requisito: login com Google, Microsoft e GitHub
Com ID e segredo configurados, `GET /api/auth/options` lista o provedor em `providers` e a tela mostra "Continuar com ...". `GET /api/auth/oauth/<provedor>/start` leva ao provedor (código de autorização com PKCE S256, `state` e, no OpenID Connect, `nonce`) e grava esses valores num cookie `HttpOnly`, `SameSite=Lax`, de 10 minutos. A volta (`/callback`) confere o `state`, troca o código no servidor em até 2,5 s, abre a sessão e redireciona ao caminho interno pedido. Nenhum token do provedor é guardado.

#### Cenário: primeira entrada
- Dado um provedor que confirma o e-mail `maria@gmail.com` e nenhuma conta com esse e-mail
- Quando a pessoa volta do provedor com `state` válido
- Então nasce um aluno sem senha, ligado à conta do provedor, e a sessão é aberta

#### Cenário: aluno que já tinha conta
- Dado um aluno com o mesmo e-mail
- Quando entra pelo provedor com e-mail verificado
- Então a conta do provedor é ligada a esse aluno, sem conta nova

#### Cenário: senha anterior deixa de valer (ADR 0028)
- Dado um aluno com senha, criada pelo cadastro próprio, que não confirma o e-mail
- Quando o provedor é ligado à conta pela primeira vez
- Então a senha deixa de valer, as sessões abertas terminam e a auditoria registra `passwordRevoked: true`; daí em diante a pessoa entra pelo provedor

#### Cenário: falhas
- Quando o `state` não confere ou o cookie falta, a pessoa cancela, o e-mail não é verificado, o e-mail é de admin, editor ou da conta demo, a conta está desativada ou o provedor falha
- Então volta para `/login?erro=<motivo>` (`expirado`, `cancelado`, `email-nao-verificado`, `conta-da-equipe`, `conta-desativada`, `provedor-indisponivel`) sem sessão

#### Cenário: conta sem senha tenta entrar com senha
- Dado um aluno criado pelo provedor
- Quando faz login com e-mail e qualquer senha
- Então recebe a mesma resposta `401` genérica

### Requisito: bloqueio por tentativas
Cinco falhas seguidas bloqueiam a conta por 15 minutos (`LOGIN_MAX_ATTEMPTS` e `LOGIN_LOCK_MINUTES`). Além disso, 20 tentativas por IP a cada 15 minutos.

#### Cenário: bloqueio da conta
- Dado uma conta com 4 falhas seguidas
- Quando ocorre a quinta falha
- Então a conta fica bloqueada por 15 minutos

### Requisito: sessão no servidor com cookie
A sessão usa um token de 256 bits em cookie `HttpOnly`, `SameSite=Strict`, com `Secure` e prefixo `__Host-` quando há HTTPS. Só o SHA-256 do token é guardado no banco. A sessão vence após 8 horas sem atividade (`SESSION_TTL_HOURS`, de 1 a 168) e é renovada a cada uso, mas nunca passa de 7 dias desde o login (ADR 0028). Respostas da API têm `Cache-Control: no-store`.

#### Cenário: limite absoluto
- Dado uma sessão usada a cada poucas horas desde o login
- Quando se completam 7 dias do login
- Então a próxima requisição recebe `401` e é preciso entrar de novo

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
