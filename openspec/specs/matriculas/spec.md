# Matrículas

Como o sistema funciona hoje. Mudanças entram como delta em `openspec/changes/`.

### Requisito: matrícula gratuita da pessoa logada
Qualquer pessoa logada se matricula em qualquer curso, sem cobrança; o preço do curso é só referência. A pessoa é sempre a da sessão: não existe rota para ver ou alterar a matrícula de outra pessoa.

#### Cenário: sem login
- Quando um visitante faz `GET /api/enrollments` ou `PUT /api/enrollments/:courseId`
- Então recebe `401`

#### Cenário: matricular duas vezes
- Quando a pessoa faz `PUT /api/enrollments/:courseId` duas vezes
- Então recebe `201` na primeira e `200` na segunda, com a mesma matrícula

#### Cenário: curso inexistente
- Quando faz `PUT /api/enrollments/99999`
- Então recebe `404`

### Requisito: progresso informado pelo aluno
`PATCH /api/enrollments/:courseId` recebe `{ progress }` inteiro de 0 a 100. Em 100 o curso fica concluído com a data de conclusão; abaixo de 100 volta a ficar em andamento. O banco garante que a data de conclusão existe se e só se o progresso é 100.

#### Cenário: valor fora da faixa
- Quando envia `{ "progress": 101 }` ou `{ "progress": 12.5 }`
- Então recebe `400`

### Requisito: listar e cancelar
`GET /api/enrollments` lista as matrículas da pessoa, da atualização mais recente para a mais antiga, com o curso completo. `DELETE /api/enrollments/:courseId` cancela e responde `204`; sem matrícula, `404`.

#### Cenário: outra pessoa tenta alterar
- Dado que Maria está matriculada no curso 1
- Quando João faz `PATCH` ou `DELETE` em `/api/enrollments/1`
- Então recebe `404` e a matrícula de Maria não muda
