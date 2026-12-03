# Painéis do administrador e do aluno

## Por quê
O administrador acompanhava o sistema só pela lista de usuários e de cursos. O aluno não tinha um ponto de partida que dissesse onde parou e o que estudar em seguida.

## O quê
- Painel do administrador com período (7, 30, 90 dias), indicadores, série diária interativa, matrículas por categoria, cursos mais procurados e atividade recente.
- Painel do aluno com números, "continue de onde parou" e sugestões.
- Gráficos próprios, acessíveis e validados para os temas claro e escuro.
- Correções de resiliência: cartão de curso tolera resposta incompleta da API; falta de `DEMO_STUDENT_PASSWORD` não derruba mais o deploy.

## Fora do escopo
- Exportar relatórios (CSV ou PDF).
- Métricas de acesso e tempo de estudo.
- Cache das consultas agregadas.

## ADRs relacionadas
- 0024 (painéis)
