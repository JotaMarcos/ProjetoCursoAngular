# 0023 · Vitrine de cursos com categorias e matrícula gratuita no módulo de cursos

Status: proposta
Data: 2026-12-03

## Contexto
O catálogo era uma tabela pensada para a equipe. Alunos com qualquer nível de experiência precisam descobrir cursos por tema e nível, entender rapidamente o que cada um oferece e se inscrever sem barreiras. A referência de formato são os marketplaces de cursos (cartões com imagem, categoria, instrutor, avaliação, alunos, duração e preço), sem copiar nenhum deles. Cobrança real exigiria gateway de pagamento, contrato e regras fiscais, fora do momento do projeto.

## Decisão
- Categorias em tabela própria (slug, nome, ícone, ordem), com 8 categorias iniciais. O curso ganha categoria (opcional), nível (`iniciante`, `intermediario`, `avancado`, `todos`), instrutor e subtítulo de uma linha.
- Vitrine pública em `GET /api/courses` com filtros `category` e `level` e ordem `sort` (`relevancia`, `populares`, `avaliacao`, `recentes`, `menor-preco`, `nome`). Sem pedido explícito: relevância com texto de busca, populares sem texto (regra `effectiveSort` no domínio).
- Matrícula gratuita: o preço aparece só como referência. Tabela `enrollments` (aluno, curso, progresso de 0 a 100, data de conclusão), `PUT` idempotente para matricular, `PATCH` para o progresso e `DELETE` para cancelar. O usuário vem sempre da sessão, nunca da URL ou do corpo.
- Catálogo e matrícula ficam no mesmo módulo (`courses`): andam juntos e não criam dependência entre módulos (0012). A quantidade de alunos é contada por subconsulta no índice `enrollments_course_id_idx`, sem coluna duplicada para manter.
- Excluir um curso remove as matrículas dele (`ON DELETE CASCADE`); a auditoria do curso excluído continua guardando o registro inteiro.
- No front, a vitrine é a página inicial; a tabela anterior vira "Gerenciar cursos", só para a equipe.

## Consequências
+ o aluno encontra, compara e se matricula em poucos cliques, também no celular
+ filtros na URL: o botão Voltar e links compartilhados preservam a busca
+ sem pagamento, nada de dado financeiro para proteger nesta fase
- o progresso é informado pelo próprio aluno: não há aulas nem medição real de conclusão
- a contagem de alunos por subconsulta custa uma leitura de índice por curso listado; reavaliar com muitos cursos por página ou muitas matrículas (nenhum número de desempenho sem medição)
- os cursos de exemplo da migration 0011 são removidos no rollback; cursos criados depois continuam, sem categoria nem nível
