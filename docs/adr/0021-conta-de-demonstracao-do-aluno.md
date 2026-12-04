# 0021 · Conta de demonstração do aluno, só fora da produção

Status: aceita
Data: 2026-12-03

## Contexto
Quem avalia o sistema (banca, cliente, pessoa curiosa) precisa ver a experiência do aluno sem se cadastrar. A credencial pedida, `aluno-master-bareh` com uma senha curta definida em `DEMO_STUDENT_PASSWORD`, tem 8 caracteres, abaixo do mínimo de 12 da 0004. Uma credencial conhecida publicamente não pode abrir nada além do que um aluno comum vê.

## Decisão
- `DEMO_ACCOUNTS=on` liga a conta; o padrão é `off`. Ligada no `render.yaml` (homologação) e no `.env` de desenvolvimento; o Compose de produção usa `off` se a variável faltar.
- O setup cria a conta uma única vez, com `DEMO_STUDENT_USERNAME` (padrão `aluno-master-bareh`), `DEMO_STUDENT_PASSWORD` (mínimo de 8, exceção só desta conta) e e-mail no domínio reservado `.invalid` (RFC 2606).
- A conta tem `demo = true` e é sempre `student` (CHECK no banco). Ninguém troca o perfil nem a senha dela; o admin pode desativá-la.
- `POST /api/auth/demo` abre a sessão da conta demo sem senha, para o botão "Experimentar como aluno". `GET /api/auth/options` diz à tela se a demo está ligada. O login normal com usuário e senha também funciona.

## Consequências
+ qualquer pessoa experimenta a área do aluno com um clique, sem cadastro
+ a senha curta não vira regra: vale só para esta conta, criada pelo setup
+ o banco impede que a conta demo vire admin ou editor, mesmo por SQL
- quem usa a demo compartilha a mesma conta: o que um fizer (futuramente, matrículas e progresso) os outros veem
- esquecer `DEMO_ACCOUNTS=on` numa produção publicaria uma conta de senha conhecida; mitigado pelo padrão `off` e pelo perfil limitado
