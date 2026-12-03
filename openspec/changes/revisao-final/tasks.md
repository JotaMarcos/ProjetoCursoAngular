# Tarefas · Revisão final

O delta já está aplicado na nova `openspec/specs/ajuda/spec.md`.

## 1. Auditoria
- [x] 1.1 axe-core (WCAG 2.0, 2.1, 2.2 A e AA e boas práticas) em 11 telas, claro e escuro · evidência: antes, 7 ocorrências de contraste em `.btn-outline-secondary` (3,78:1 no escuro; 4,48:1 no claro); depois, zero violações
- [x] 1.2 Reflow em 320 px · evidência: antes, `/users` com rolagem horizontal (textos `.visually-hidden` fora do `.table-responsive`); depois, nenhuma tela com rolagem
- [x] 1.3 Teclado (Tab em cada tela) · evidência: chips sem foco visível corrigidos; cartões com contorno de 3 px por `:focus-within` conferido em captura
- [x] 1.4 Dependências · evidência: `npm audit` sem vulnerabilidades no front e na API (produção e desenvolvimento)

## 2. Ajuda
- [x] 2.1 Glossário com busca e link "Ajuda" · evidência: `glossary.component.spec.ts` (4 testes), axe sem violações em `/glossario`

## 3. Integração
- [x] 3.1 Suítes e build · evidência: front 111 testes, lint e build
- [x] 3.2 Aceite das ADRs 0023 e 0024 · evidência: aceite em 2026-12-03; `vitrine-de-cursos` e `paineis` arquivadas
