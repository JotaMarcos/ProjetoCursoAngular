# Autenticação

Como o sistema funciona hoje. Mudanças entram como delta em `openspec/changes/`.

### Requisito: login com mensagem genérica
O login recebe e-mail e senha. Falhas de e-mail inexistente, senha errada, conta bloqueada ou desativada recebem a mesma resposta.

#### Cenário: e-mail inexistente e senha errada
- Quando o login falha por qualquer motivo
- Então a resposta é `401` com a mensagem genérica
- E o hash da senha é calculado mesmo para e-mail inexistente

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
