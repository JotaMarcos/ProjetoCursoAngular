# Tarefas · Vitrine de cursos e matrícula gratuita

O delta já está aplicado em `openspec/specs/catalogo-de-cursos/spec.md` e na nova `openspec/specs/matriculas/spec.md`.

## 1. Dados
- [x] 1.1 Migration 0011: `categories`, nível, instrutor, subtítulo, `enrollments`, cursos de exemplo · evidência: `migrations.test.ts` (16 cursos, 8 categorias, nenhum curso sem categoria, reversão completa); banco de desenvolvimento migrado

## 2. Negócio e API
- [x] 2.1 Regra `effectiveSort` e filtros · evidência: `course-service.test.ts`
- [x] 2.2 `EnrollmentService` (idempotência, isolamento por pessoa, conclusão) · evidência: `enrollment-service.test.ts`
- [x] 2.3 Rotas de vitrine, categorias e matrículas · evidência: `catalog-api.test.ts` (13 testes)

## 3. Interface
- [x] 3.1 Vitrine com cartões, categorias, nível, ordem e filtros na URL · evidência: `catalog.component.spec.ts`
- [x] 3.2 Página do curso com matrícula · evidência: `course-detail.component.spec.ts`
- [x] 3.3 Meus cursos · evidência: `my-courses.component.spec.ts`
- [x] 3.4 Gerenciar cursos, formulário e navegação · evidência: specs do formulário e da navegação
- [x] 3.5 Conferência visual em 1366 px e 520 px (vitrine e página do curso) · evidência: capturas do Edge sem interface contra o `ng serve` e a API local

## 4. Integração
- [x] 4.1 Suítes, build e `arch` · evidência: API 132 unitários e 83 de integração, front 88 testes, lint, typecheck, builds e `npm run arch` sem violações
- [x] 4.2 Aceite da ADR 0023 pelo usuário · evidência: aceite em 2026-12-03
