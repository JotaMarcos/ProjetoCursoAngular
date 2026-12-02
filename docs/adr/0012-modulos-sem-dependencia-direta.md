# 0012 · Módulos sem dependência direta entre si

Status: aceita
Data: 2026-12-02

## Contexto
As rotas de `courses` importam permissões e sessão do módulo `auth` (`course-routes.ts:4-5`). A regra de arquitetura do projeto diz que módulos se comunicam só por porta, parâmetro ou evento, e essa dependência viola a regra na camada HTTP.

## Decisão
O middleware de autorização é montado em `app.ts` e entregue às rotas de `courses` por parâmetro. O módulo `courses` deixa de importar `auth`. A tabela de perfis e permissões continua em `auth`.

## Consequências
+ `courses` pode ser testado sem o módulo de autenticação
+ a regra de perfis continua em um único lugar
- `app.ts` ganha mais uma injeção
- sem verificação automática, a dependência volta na primeira alteração; a regra precisa de ferramenta determinística (dependency-cruiser ou equivalente)
