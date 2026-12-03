# 0022 · Login com Google, Microsoft e GitHub (OAuth 2.0 com PKCE)

Status: proposta
Data: 2026-12-03

## Contexto
Boa parte do público já tem conta no Gmail, no Outlook ou no GitHub e tem dificuldade para criar e guardar mais uma senha. O cadastro com e-mail e senha (0019) continua, mas entrar com uma conta existente é mais simples e não cria senha nova. A sessão é um cookie `SameSite=Strict` na mesma origem (0003, 0010) e nenhuma resposta passa de 3 s (0017).

## Decisão
- Fluxo de código de autorização do OAuth 2.0 com PKCE S256 (RFC 7636), `state` contra CSRF no login e, no OpenID Connect, `nonce` contra reuso do `id_token`. A troca do código acontece só no servidor, com o segredo do cliente. Nenhum token do provedor é guardado.
- Google e Microsoft por OpenID Connect: o `id_token` vem direto do token endpoint, por TLS; a assinatura é dispensada (OpenID Connect Core 1.0, 3.1.3.7) e `iss`, `aud`, `exp` e `nonce` são conferidos. GitHub por OAuth 2.0: id e e-mail principal verificado pela API.
- Microsoft com tenant `consumers` por padrão: só contas pessoais (Outlook.com, Hotmail, Live), cujo e-mail conta como verificado. Em tenants de organização o e-mail não é tratado como verificado (o administrador do tenant pode editá-lo: ataque "nOAuth").
- Tabela `user_identities` (provedor, id no provedor, usuário). Na primeira entrada: se já existe aluno com o mesmo e-mail verificado, a conta do provedor é ligada a ele; senão, nasce um aluno sem senha (`password_hash` nulo). Sem e-mail verificado, a entrada é recusada.
- Contas da equipe (admin, editor) e a conta demo não entram por provedor: só com usuário e senha.
- Rotas `GET /api/auth/oauth/<provedor>/start` e `/callback`, navegações de página. O `state`, o `nonce` e o `code_verifier` ficam num cookie `HttpOnly`, `SameSite=Lax` (a volta vem do site do provedor), com `__Host-` sob HTTPS, 10 minutos e uso único. Falhas voltam para `/login?erro=<motivo>`.
- Chamadas ao provedor com orçamento total de 2,5 s (0017). Cada provedor liga quando tem ID e segredo; `PUBLIC_URL` monta o endereço de retorno.

## Consequências
+ entrada com um clique para quem já tem Gmail, Outlook ou GitHub, sem senha nova
+ sem biblioteca de OAuth: `fetch` e `node:crypto`, com testes do fluxo inteiro
+ um provedor fora do ar não afeta o login com senha
- quem configura precisa registrar um app em cada provedor e manter os segredos (docs/login-social.md); o GitHub aceita um único endereço de retorno por app, então desenvolvimento e homologação usam apps separados
- o app do Google fica em modo de teste (só usuários cadastrados) até ser publicado no console
- contas de organização Microsoft (trabalho ou escola) ficam de fora com o tenant padrão
- sem a verificação da assinatura do `id_token`, a segurança depende do TLS até o token endpoint, como prevê a especificação
- a primeira entrada com o mesmo e-mail em dois provedores liga os dois à mesma conta de aluno: é a mesma pessoa, segundo os provedores
