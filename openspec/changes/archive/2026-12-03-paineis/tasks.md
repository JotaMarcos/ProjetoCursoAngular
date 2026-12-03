# Tarefas · Painéis do administrador e do aluno

O delta já está aplicado na nova `openspec/specs/paineis/spec.md`.

## 1. Negócio e API
- [x] 1.1 Regras `completionRate` e `summarize` · evidência: `report-service.test.ts`, `enrollment-service.test.ts`
- [x] 1.2 `GET /api/dashboard/admin` e `GET /api/enrollments/summary` · evidência: `dashboard-api.test.ts` (10 testes; um deles achou e fixou a ordem de recomendação com curso sem categoria)
- [x] 1.3 Setup não falha sem `DEMO_STUDENT_PASSWORD` · evidência: `env.test.ts`

## 2. Interface
- [x] 2.1 Gráficos (colunas com teclado e tabela; barras com valor) · evidência: `charts.spec.ts`
- [x] 2.2 Painéis do administrador e do aluno · evidência: `dashboard.spec.ts`
- [x] 2.3 Cartão tolera curso sem campos novos · evidência: `catalog.component.spec.ts`
- [x] 2.4 Cores dos gráficos validadas (claro e escuro) · evidência: validador de paleta da visualização de dados, todas as verificações aprovadas para `#4338ca` sobre `#ffffff` e `#818cf8` sobre `#111827`
- [x] 2.5 Conferência visual com login real (admin e aluno demo, 1366 px e 390 px) · evidência: capturas via DevTools Protocol contra o `ng serve` e a API local

## 3. Integração
- [x] 3.1 Suítes, builds e `arch` · evidência: API 140 unitários e 93 de integração, front 107 testes, lint, typecheck, builds e `npm run arch` sem violações
- [x] 3.2 Aceite das ADRs 0023 e 0024 pelo usuário · evidência: aceite em 2026-12-03; homologação conferida com a API nova (`/api/auth/options` 200, 16 cursos com categoria)
