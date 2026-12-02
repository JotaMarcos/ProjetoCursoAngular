# 0016 · Busca textual no PostgreSQL, com listagem paginada

Status: proposta
Data: 2026-12-02

## Contexto
`GET /api/courses` devolvia todos os cursos, e o filtro por nome rodava no navegador (a 0006 removeu o índice trigram por falta de uso). Com o catálogo crescendo, o volume transferido e o trabalho no navegador crescem junto, e a busca não alcançava código nem descrição.

## Decisão
Busca textual nativa do PostgreSQL: coluna `search_vector` gerada (nome e código com peso A, descrição com peso B) e índice GIN. Duas configurações sem acento: `mb_portugues` (radical) e `mb_simples` (palavra inteira, para o prefixo enquanto se digita). `GET /api/courses?q=&page=&pageSize=` responde `{ items, total, page, pageSize }`, ordenado por relevância com termo e por nome sem termo. O domínio trata os termos (só letras e números, até 8); o front espera 300 ms após a última tecla.

## Consequências
+ a busca usa índice e devolve só a página pedida (12 por padrão, até 50)
+ encontra por nome, código e descrição, sem diferenciar acentos, com prefixo e radical
+ o banco mantém o vetor sozinho em todo INSERT e UPDATE, sem trigger nem código na API
- muda o contrato de `GET /api/courses` (de array para objeto paginado); o front foi ajustado no mesmo commit
- a contagem total é uma segunda consulta por página; revisar se o catálogo passar de dezenas de milhares de cursos
