# Catálogo de cursos

Como o sistema funciona hoje. Mudanças entram como delta em `openspec/changes/`.

### Requisito: listagem pública paginada
A API lista os cursos para qualquer visitante, em páginas (`page` a partir de 1, `pageSize` de 1 a 50, padrão 12). A resposta é `{ items, total, page, pageSize }`. Cada curso traz categoria (`{ id, slug, name }` ou null), nível, instrutor, subtítulo e a quantidade de alunos matriculados.

#### Cenário: visitante lista os cursos
- Dado que não há sessão
- Quando faz `GET /api/courses`
- Então recebe `200` com a primeira página e o total de cursos

#### Cenário: parâmetros fora dos limites
- Quando faz `GET /api/courses?pageSize=51`
- Então recebe `400`

### Requisito: filtros e ordem da vitrine
`category` (slug) e `level` (`iniciante`, `intermediario`, `avancado`, `todos`) filtram e se combinam com `q`. `sort` aceita `relevancia`, `populares`, `avaliacao`, `recentes`, `menor-preco` e `nome`. Sem `sort`, a ordem é relevância quando há texto e populares (mais alunos, depois maior avaliação) quando não há; relevância sem texto vira populares. O desempate final é nome e id. Valor desconhecido em `level` ou `sort` responde `400`; categoria inexistente devolve lista vazia.

#### Cenário: gratuitos primeiro
- Quando faz `GET /api/courses?sort=menor-preco`
- Então os cursos de preço 0 vêm primeiro

#### Cenário: categoria e nível
- Quando faz `GET /api/courses?category=dados&level=iniciante`
- Então recebe só os cursos de dados para iniciantes

### Requisito: categorias
`GET /api/categories` é público e lista as categorias na ordem de exibição, com ícone e quantidade de cursos.

### Requisito: busca textual
Com `q`, a API busca em nome, código e descrição, sem diferenciar acentos, pelo começo das palavras e pelo radical em português. Todos os termos precisam aparecer. O resultado vem ordenado por relevância: nome e código pesam mais que a descrição. Pontuação e operadores digitados são ignorados.

#### Cenário: busca pelo começo da palavra e sem acento
- Dado o curso "Angular: Router", cuja descrição cita "módulo"
- Quando faz `GET /api/courses?q=rout` ou `GET /api/courses?q=modulo`
- Então o curso aparece no resultado

#### Cenário: texto com operadores
- Quando faz `GET /api/courses?q=' %26 | !`
- Então recebe `200` com todos os cursos, sem erro de sintaxe

### Requisito: tempo de resposta
Nenhuma resposta passa de 3 segundos. A busca de imagem no cadastro tem até 2 s; esgotado o tempo, o curso recebe a imagem padrão.

### Requisito: cadastro e edição por editor ou admin
Editor e admin criam e editam cursos. Os limites dos campos são os do modelo (nome de 1 a 120 caracteres, descrição de 1 a 2000, preço de 0 a 100000, avaliação de 0 a 5, subtítulo até 160, instrutor até 100). Categoria inexistente responde `404`. Código único sem diferenciar maiúsculas. Campos fora do modelo são descartados.

#### Cenário: visitante tenta cadastrar
- Dado que não há sessão
- Quando faz `POST /api/courses`
- Então recebe `401`

#### Cenário: código repetido
- Dado que já existe um curso com código `ABC-1`
- Quando um editor cadastra outro com código `abc-1`
- Então recebe `409`

#### Cenário: id no corpo
- Quando um editor envia `id` no corpo de `POST /api/courses`
- Então o `id` é ignorado e gerado pelo banco

### Requisito: exclusão somente por admin
Só o admin remove cursos.

#### Cenário: editor tenta excluir
- Dado uma sessão de editor
- Quando faz `DELETE /api/courses/:id`
- Então recebe `403` e o curso permanece

### Requisito: exclusão leva as matrículas
Excluir um curso remove as matrículas dele; a auditoria guarda o curso excluído sem a contagem de alunos.
