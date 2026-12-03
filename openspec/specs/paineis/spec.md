# Painéis

Como o sistema funciona hoje. Mudanças entram como delta em `openspec/changes/`.

### Requisito: painel do administrador
`GET /api/dashboard/admin?days=` aceita 7, 30 ou 90 (padrão 30) e responde só a administradores (`401` sem login, `403` para outros perfis, `400` para outro período). Traz totais (alunos sem a conta demo, equipe, cursos, matrículas, conclusões e taxa de conclusão com uma casa decimal), números do período, uma linha por dia do período (cadastros de alunos, matrículas e conclusões, zerados quando não houve movimento), matrículas por categoria, os 5 cursos com mais alunos e as 8 últimas alterações do histórico com autor e rótulo. Os dias seguem o horário de Brasília. Nenhum e-mail ou nome aparece.

#### Cenário: dia sem movimento
- Dado um período de 30 dias com matrículas só hoje
- Quando o admin consulta o painel
- Então a série tem 30 dias, os 29 primeiros zerados

#### Cenário: curso excluído na atividade
- Dado um curso criado, renomeado e excluído
- Quando o admin consulta o painel
- Então a atividade mostra o último nome do curso, não o conteúdo bruto do histórico

### Requisito: painel do aluno
`GET /api/enrollments/summary` responde à pessoa logada com: cursos em andamento, concluídos, progresso médio (inteiro), o curso em andamento alterado por último e 4 recomendações. As recomendações nunca incluem curso já matriculado; vêm primeiro as das categorias que a pessoa já cursa e depois as mais populares.

#### Cenário: recomendação pela categoria
- Dado um aluno matriculado em um curso de dados
- Quando consulta o resumo
- Então o outro curso de dados vem antes dos demais nas recomendações
