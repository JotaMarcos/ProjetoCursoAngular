# Tarefas · Busca textual, limite de 3 s e design system

O delta já está aplicado em `openspec/specs/catalogo-de-cursos/spec.md` (listagem paginada, busca textual, tempo de resposta).

## 1. Dados
- [x] 1.1 Migration 0008: `unaccent`, `mb_portugues`, `mb_simples`, `search_vector` gerado, índice GIN · evidência: `migrations.test.ts` (reversão completa e plano com `courses_search_idx`)

## 2. Negócio e API
- [x] 2.1 Regra `searchTerms` e limites de página no domínio · evidência: `course-service.test.ts` (3 testes de `searchTerms`)
- [x] 2.2 `GET /api/courses?q=&page=&pageSize=` com validação na borda · evidência: `courses-api.test.ts` (prefixo, acento, radical, código, edição, paginação, operadores, limites)
- [x] 2.3 Busca de imagem até 2 s; `statement_timeout` 2,5 s (migrations 60 s) · evidência: medição no README, máximo de 1604 ms com a Wikipedia real

## 3. Interface
- [x] 3.1 Lista com busca no servidor, debounce, paginação, estados e cartões no celular · evidência: `course-list.component.spec.ts` (9 testes)
- [x] 3.2 Formulário completo com rótulos e erros associados · evidência: `course-info.component.spec.ts` (6 testes)
- [x] 3.3 Design system, tema claro e escuro, link de pular conteúdo · evidência: `docs/design-system.md` (contraste medido), `app.component.spec.ts`

## 4. Integração
- [x] 4.1 Suítes: API 109 testes, front 54 testes, build · evidência: `npm run test:server`, `npm test`, `npm run build`
- [x] 4.2 Teste de fumaça contra a API local · evidência: `scripts/smoke-test.sh` 38/38 (três execuções; uma execução anterior falhou sem o login chegar à API e não se repetiu)
- [x] 4.3 Verificação arquitetural determinística · evidência: `npm run arch`
- [x] 4.4 Aceite das ADRs 0016 e 0017 pelo usuário · evidência: aceite em 2026-12-02
