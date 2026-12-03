# 0025 · Conta de demonstração sempre disponível quando ligada

Status: proposta
Data: 2026-12-03
Complementa: [0021](0021-conta-de-demonstracao-do-aluno.md)

## Contexto
Pela 0021, o setup só cria a conta de demonstração se `DEMO_STUDENT_PASSWORD` existir, e nunca muda a senha depois. Na homologação a variável ficou fora do painel do Render: o botão "Experimentar como aluno" aparecia (`DEMO_ACCOUNTS=on`), mas respondia "não disponível" porque a conta não existia. O botão não usa senha; ela só serve para quem prefere digitar.

## Decisão
- Com `DEMO_ACCOUNTS=on`, o setup sempre garante a conta. Sem `DEMO_STUDENT_PASSWORD`, ela nasce com uma senha aleatória que ninguém conhece: o botão funciona e o login digitado não.
- Com `DEMO_STUDENT_PASSWORD`, a senha da conta passa a ser essa a cada deploy. Trocar a variável troca a senha; pela API, a senha da demo continua fixa (0021).
- Se o nome de usuário da demo já pertencer a uma conta comum, o setup não mexe nela: registra um erro no log pedindo outro `DEMO_STUDENT_USERNAME` e o deploy segue.

## Consequências
+ o botão da demo funciona com uma única variável (`DEMO_ACCOUNTS=on`)
+ a senha da demo é ajustada pelo operador sem acesso ao banco
- quem define `DEMO_STUDENT_PASSWORD` precisa saber que ela vale a partir do próximo deploy, inclusive para uma conta já existente
