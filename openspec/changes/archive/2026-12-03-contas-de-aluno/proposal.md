# Contas de aluno, login por usuário e dados pessoais cifrados

## Por quê
O catálogo passa a atender alunos com qualquer nível de familiaridade com tecnologia. Hoje só a equipe tem conta, criada pelo admin, e o login é só por e-mail. O e-mail fica em texto claro no banco e no histórico.

## O quê
- Perfil `student`, cadastro próprio (`POST /api/auth/register`) e login por nome de usuário ou e-mail.
- Admin inicial com nome de usuário (`master-bareh-admin`) e recuperação da senha pelo operador (`setup.js reset-admin`).
- Conta de demonstração do aluno (`aluno-master-bareh`) com botão "Experimentar como aluno", só com `DEMO_ACCOUNTS=on`.
- E-mail e nome cifrados (AES-256-GCM) com índice cego para o e-mail; histórico sem dado pessoal.
- Front: telas de entrada e de cadastro novas (mostrar senha, aviso de Caps Lock, sugestão de nome de usuário, contagem de caracteres da senha), saudação pelo primeiro nome, gestão de usuários com nome e perfil aluno.

## Fora do escopo (próximas mudanças)
- Entrar com Google, Microsoft (Outlook) e GitHub.
- Catálogo em formato de vitrine (categorias, nível, instrutor) e matrícula.
- Painéis do aluno e do administrador.
- Rotação automática da chave de dados pessoais.

## ADRs relacionadas
- 0019 (perfil aluno e login por usuário, substitui 0005), 0020 (dados pessoais cifrados), 0021 (conta de demonstração)
