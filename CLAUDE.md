# Master Bareh

Catálogo de cursos: Angular 22 (NgModules) em `src/`, API Node.js/TypeScript (Express 5, Kysely, PostgreSQL 18) em `master-bareh-server/`, Docker Compose e Nginx em `deploy/`.

## Como este projeto é construído
- Decisões: docs/adr/ (índice em docs/adr/README.md). Respeitar ADRs com status aceita; decisão nova vira ADR `proposta` (skill nova-adr).
- Mudanças: memória do sistema em openspec/specs/; histórico em openspec/changes/archive/.
- Design system: docs/design-system.md; tokens em src/design-system.css. Cor nova só com contraste WCAG AA medido.
- Não marcar ADR nem mudança como aceita sem o usuário. Merge e push são do usuário (comandos para o Git Bash).

## Comandos
- Front: `npm run lint`, `npm run build`, `npm test -- --watch=false`, `npm start` (proxy para a API em 127.0.0.1:3100).
- API (em master-bareh-server/): `npm run lint`, `npm run typecheck`, `npm run test:unit`, `npm run test:integration` (Docker), `npm run arch`.
- Banco local: `npm run db:up` (raiz); API local: `npm run server`; teste de fumaça: `bash scripts/smoke-test.sh`.

## Regras
- Camadas da API: http (rota, valida com zod) -> application (caso de uso) -> domain (regras); infraestrutura implementa as portas. Módulos não se importam (ADR 0012).
- Nenhuma resposta da API acima de 3 s (ADR 0017). Nenhum número de desempenho sem medição.
- Textos em português, sem travessão; nomes de código em inglês.
