# 0019 · Perfil aluno, cadastro próprio e login por nome de usuário ou e-mail

Status: proposta
Data: 2026-12-03
Substitui: 0005

## Contexto
O catálogo passa a atender alunos, além da equipe que mantém os cursos. O público inclui pessoas com pouca familiaridade com tecnologia: o cadastro precisa ser curto, aceitar qualquer provedor de e-mail (Gmail, Outlook e outros) e o acesso precisa de um identificador fácil de lembrar e de ditar. A 0005 só previa `admin` e `editor`, criados pelo administrador, e login por e-mail.

## Decisão
- Três perfis: `admin` (exclui cursos e gere usuários), `editor` (cadastra e edita cursos) e `student` (aluno). Leitura do catálogo continua pública. Permissões centralizadas em `modules/auth/domain/user.ts`.
- Cadastro próprio em `POST /api/auth/register` (nome, nome de usuário, e-mail, senha): sempre cria `student`, qualquer que seja o corpo, e já abre a sessão. Limite de 10 cadastros por IP por hora.
- Nome de usuário: 3 a 40 caracteres, minúsculas sem acento, números e hífen, sem hífen nas pontas; único sem diferenciar maiúsculas (`citext`). É público: aparece na interface.
- Login em `POST /api/auth/login` com `{ login, password }`: `login` com "@" é e-mail; sem "@", nome de usuário. A resposta de falha continua genérica (CWE-204).
- O admin inicial ganha `ADMIN_USERNAME` (padrão `admin`; neste projeto, `master-bareh-admin`). Se ele já existe, o setup só ajusta o nome de usuário, nunca a senha. `setup.js reset-admin` redefine a senha do admin inicial pelo operador.
- O admin cria usuários de qualquer perfil e troca o perfil de outros usuários; não altera o próprio acesso.

## Consequências
+ o aluno entra sozinho, sem depender da equipe, com o e-mail que já usa
+ nome de usuário curto e fácil de ditar; o e-mail continua aceito no mesmo campo
+ o perfil nunca vem do corpo do cadastro: não há escalada de privilégio pelo formulário
- o cadastro responde `409` para e-mail já usado, o que permite descobrir se um e-mail tem conta (mitigado pelo limite por IP; a alternativa sem vazamento exige confirmação por e-mail, ainda não existente)
- sem confirmação de e-mail, alguém pode cadastrar um e-mail que não é seu; tratar quando houver envio de e-mail ou login por provedor externo
