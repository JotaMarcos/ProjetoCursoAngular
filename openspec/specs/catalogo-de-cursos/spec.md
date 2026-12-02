# Catálogo de cursos

Como o sistema funciona hoje. Mudanças entram como delta em `openspec/changes/`.

### Requisito: listagem pública
A API lista todos os cursos para qualquer visitante, ordenados por `id`, sem paginação.

#### Cenário: visitante lista os cursos
- Dado que não há sessão
- Quando faz `GET /api/courses`
- Então recebe `200` com a lista de cursos

### Requisito: cadastro e edição por editor ou admin
Editor e admin criam e editam cursos. Os limites dos campos são os do modelo (nome de 1 a 120 caracteres, descrição de 1 a 2000, preço de 0 a 100000, avaliação de 0 a 5). Código único sem diferenciar maiúsculas. Campos fora do modelo são descartados.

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

### Requisito: filtro por nome no navegador
O filtro em tempo real é feito no navegador, sobre a lista já carregada. A API não filtra por nome.
