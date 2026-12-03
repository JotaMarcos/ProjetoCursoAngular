# 0024 · Painéis do administrador e do aluno, com gráficos próprios em HTML e SVG

Status: proposta
Data: 2026-12-03

## Contexto
O administrador precisa acompanhar alunos, matrículas, conclusões e o que a equipe alterou, sem consultar o banco. O aluno precisa ver, de relance, o que está fazendo e o que estudar em seguida. A interface atende pessoas com qualquer nível de experiência, no celular e com leitor de tela, nos temas claro e escuro, sob uma CSP que só aceita scripts do próprio site.

## Decisão
- Módulo novo `reports`, só de leitura: `GET /api/dashboard/admin?days=7|30|90`, restrito a admin, com totais, números do período, série diária (cadastros de alunos, matrículas e conclusões, um ponto por dia, inclusive os zerados), matrículas por categoria, 5 cursos mais procurados com taxa de conclusão e as 8 últimas alterações do histórico. Lê as tabelas de outros módulos só por SQL agregado, sem importar código deles (0012), e sem dado pessoal cifrado.
- Dias no horário de Brasília (`America/Sao_Paulo`). A conta demo não conta como aluno. A taxa de conclusão é regra do domínio (`completionRate`).
- Painel do aluno no módulo de cursos (`GET /api/enrollments/summary`): em andamento, concluídos, progresso médio, "continue de onde parou" (o curso em andamento mexido por último) e 4 recomendações, primeiro das categorias que a pessoa já cursa, depois as mais populares, nunca um curso já matriculado.
- Gráficos sem biblioteca, em HTML e SVG: uma série por gráfico (sem legenda; o título diz o que é), cor índigo validada contra as superfícies (`#4338ca` no claro e `#818cf8` no escuro), linhas de grade finas, colunas de até 24 px com topo arredondado, valor escrito na ponta das barras, leitura por mouse, toque e setas do teclado anunciada em texto, e tabela com todos os valores.

## Consequências
+ indicadores e tendências para quem administra, sem acesso ao banco
+ o aluno sabe onde parou e o que fazer a seguir
+ nenhuma dependência nova no bundle e nada que a CSP bloqueie
+ gráficos acessíveis: valores em texto, teclado e tabela, não só cor e forma
- consultas agregadas a cada visita, sem cache; reavaliar com volume real (nenhum número de desempenho sem medição)
- o painel conta o que o banco registra: progresso informado pelo aluno, sem acesso nem tempo de estudo
- gráficos próprios exigem manutenção própria; se surgirem muitos tipos de gráfico, reavaliar uma biblioteca
