# Tarefas · Login com Google, Microsoft e GitHub

O delta já está aplicado em `openspec/specs/autenticacao/spec.md`.

## 1. Dados
- [x] 1.1 Migration 0010: `user_identities` e `password_hash` opcional · evidência: `migrations.test.ts` (reversão completa)

## 2. Negócio e API
- [x] 2.1 `ExternalLoginService` (PKCE, state, ligação por e-mail verificado, equipe de fora) · evidência: `external-login-service.test.ts`
- [x] 2.2 Adaptadores Google, Microsoft e GitHub com `fetch` simulado (iss, aud, exp, nonce, tenant, e-mail principal verificado) · evidência: `identity-providers.test.ts` (os dois arquivos: 28 testes)
- [x] 2.3 Rotas `start` e `callback`, cookie da transação, `options.providers` · evidência: `oauth-api.test.ts` (9 testes do fluxo completo)
- [x] 2.4 Variáveis validadas na inicialização · evidência: `env.test.ts`

## 3. Interface
- [x] 3.1 Botões "Continuar com ..." e mensagens de falha · evidência: `login.component.spec.ts`
- [x] 3.2 Ida ao provedor atravessa o proxy do `ng serve` como navegação · evidência: `curl` em `http://localhost:4200/api/auth/oauth/google/start` respondeu 302 para `accounts.google.com` com PKCE e cookie `HttpOnly; SameSite=Lax`

## 4. Integração
- [x] 4.1 Suítes: API 121 unitários e 70 de integração, front 70 testes, build, `arch`
- [ ] 4.2 Registrar os apps nos três provedores e testar a entrada real em desenvolvimento e na homologação (usuário; `docs/login-social.md`)
- [x] 4.3 Aceite da ADR 0022 pelo usuário · evidência: aceite em 2026-12-03
