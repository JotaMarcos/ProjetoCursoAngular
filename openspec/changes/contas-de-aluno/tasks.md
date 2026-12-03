# Tarefas · Contas de aluno, login por usuário e dados pessoais cifrados

O delta já está aplicado em `openspec/specs/autenticacao/spec.md` e `openspec/specs/usuarios-e-perfis/spec.md`.

## 1. Dados
- [x] 1.1 Migration 0009: perfil `student`, `username`, `name_encrypted`, `email_encrypted`, `email_hash`, `demo`; cifra os e-mails existentes e tira o e-mail do `audit_log` · evidência: `migrations.test.ts` (cifragem, nomes de usuário sem colisão, histórico limpo, down devolve o e-mail, down recusado com aluno); banco de desenvolvimento migrado com dados reais

## 2. Negócio e API
- [x] 2.1 `PersonalDataCipher` (AES-256-GCM, HKDF, índice HMAC) · evidência: `personal-data-cipher.test.ts` (5 testes)
- [x] 2.2 Login por usuário ou e-mail, cadastro, demo, `options` · evidência: `auth-service.test.ts`, `auth-api.test.ts` (cadastro, demo, cifragem no banco)
- [x] 2.3 Admin inicial com nome de usuário, `reset-admin`, regras da conta demo · evidência: `user-service.test.ts`, `env.test.ts`; setup executado no banco de desenvolvimento
- [x] 2.4 Compose, `render.yaml`, `.env.example` com `PERSONAL_DATA_SECRET`, `ADMIN_USERNAME`, `DEMO_*`

## 3. Interface
- [x] 3.1 Tela de entrada (usuário ou e-mail, mostrar senha, Caps Lock, demo) · evidência: `login.component.spec.ts` (8 testes)
- [x] 3.2 Tela de cadastro · evidência: `register.component.spec.ts` (5 testes)
- [x] 3.3 Navegação, guards (`isGuest`, aluno fora do cadastro de curso) e gestão de usuários · evidência: specs de nav-bar, guards e usuários
- [x] 3.4 Design system: `.mb-auth`, `.mb-password-toggle`, textos de aviso · evidência: `docs/design-system.md` (contraste medido)

## 4. Integração
- [x] 4.1 Suítes: API 91 unitários e 61 de integração, front 68 testes, build · evidência: `npm run test:unit`, `npm run test:integration`, `npm test`, `npm run build`
- [x] 4.2 Teste de fumaça contra a API local com `master-bareh-admin` · evidência: `scripts/smoke-test.sh` 38/38
- [x] 4.3 Verificação arquitetural determinística · evidência: `npm run arch`
- [ ] 4.4 Aceite das ADRs 0019, 0020 e 0021 pelo usuário; ao aceitar, 0005 passa a `substituída` e esta mudança vai para `archive/`
