# Busca textual, limite de 3 s e design system

## Por quê
A lista trazia todos os cursos e filtrava só pelo nome, no navegador. O cadastro podia esperar até 6 s pela Wikipedia, acima do requisito de 3 s. A interface misturava inglês e português, não era anunciada a leitores de tela e não tinha identidade visual própria.

## O quê
- Busca textual no PostgreSQL (nome, código e descrição; sem acento; prefixo e radical) com listagem paginada.
- Orçamento de tempo: busca de imagem até 2 s; `statement_timeout` de 2,5 s.
- Front: busca no servidor com debounce, paginação, cartões no celular, formulário completo, WCAG AA, tema claro e escuro, design system.

## Fora do escopo
- Teste de carga com usuários simultâneos.
- Busca de imagem em segundo plano (ADR 0013, proposta).
- Lint (ESLint) do front e da API.

## ADRs relacionadas
- 0016 (busca textual), 0017 (limite de 3 s, substitui 0011)
