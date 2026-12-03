# 0020 · Dados pessoais cifrados na aplicação, com índice cego para o e-mail

Status: proposta
Data: 2026-12-03

## Contexto
Com o cadastro de alunos (0019), o banco passa a guardar e-mail e nome de pessoas de fora da equipe. As senhas já usam hash scrypt (0004), mas o e-mail ficava em texto claro na tabela `users` e no `audit_log`. Um backup vazado ou um acesso indevido ao banco exporia esses dados (LGPD, art. 46). O e-mail ainda precisa servir para o login e para impedir cadastro repetido.

## Decisão
- E-mail e nome cifrados pela aplicação com AES-256-GCM (NIST SP 800-38D), IV aleatório de 96 bits por valor e a coluna como dado autenticado (AAD): um valor copiado para outra coluna não decifra. Formato `v1.<id da chave>.<iv>.<tag>.<cifrado>`.
- Índice cego do e-mail: HMAC-SHA-256 do e-mail normalizado (minúsculas, sem espaços) em `email_hash`, com `UNIQUE`. O login e a checagem de duplicidade usam só o índice.
- Uma variável, `PERSONAL_DATA_SECRET` (32+ caracteres aleatórios), da qual saem as duas chaves por HKDF-SHA-256 (RFC 5869) com rótulos distintos. API e setup não sobem sem ela. No Render, `generateValue: true`.
- A cifragem fica no repositório (`PgUserRepository`): domínio e casos de uso veem texto claro.
- O `audit_log` não guarda dado pessoal: a criação de usuário registra nome de usuário e perfil. A migration 0009 cifra os e-mails existentes e remove o e-mail das entradas antigas do histórico, única alteração feita nele, pelo dono do schema.
- Nome de usuário não é cifrado: é público por definição (0019).

## Consequências
+ backup ou cópia da tabela sem a chave não revela e-mail nem nome
+ adulteração de um valor cifrado é detectada (a decifragem falha)
+ sem extensão nem dependência nova: `node:crypto`
- perder ou trocar `PERSONAL_DATA_SECRET` torna e-mails e nomes ilegíveis e impede o login por e-mail: guardar como a senha do banco e incluir no plano de backup
- rotação de chave ainda não automatizada: o formato já leva o id da chave, mas recifrar exige um comando a criar; o índice cego depende do segredo e também teria de ser recalculado
- não dá para buscar ou ordenar por e-mail ou nome no SQL; a lista de usuários é ordenada pelo nome de usuário
- o rollback da 0009 decifra os e-mails, mas não devolve o e-mail ao histórico, e é recusado se já houver alunos (usuários não são excluídos, 0007)
