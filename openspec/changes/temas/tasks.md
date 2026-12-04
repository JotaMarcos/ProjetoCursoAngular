# Tarefas · Temas

Decisão: [ADR 0027](../../../docs/adr/0027-temas-claro-escuro-do-dispositivo-e-personalizado.md), aceita em 2026-12-04. Spec aplicada em `openspec/specs/aparencia/spec.md`.

- [x] 1. `src/assets/theme-init.js` no `<head>` antes do CSS · evidência: build de produção sem script inline (0 scripts sem `src` no `index.html` gerado)
- [x] 2. `ThemeService` (modo, paleta, armazenamento, troca do sistema, navegador sem armazenamento) · evidência: `theme.service.spec.ts` (5 testes)
- [x] 3. Painel "Aparência" na navegação, com legendas, anúncio e Esc · evidência: `appearance-menu.component.spec.ts` (3 testes)
- [x] 4. Paletas em `src/design-system.css` e contraste em `docs/design-system.md` · evidência: medição das 4 paletas nos 2 modos, todas acima do mínimo
- [ ] 5. Auditoria axe e conferência visual de cada paleta nos dois modos, e reflow em 320 px com o painel aberto
