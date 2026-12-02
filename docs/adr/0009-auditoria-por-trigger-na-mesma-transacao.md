# 0009 · Auditoria por trigger no banco, na mesma transação

Status: substituída
Substituída por: 0015
Data: 2026-12-02

## Contexto
Toda criação, edição e exclusão de cursos e usuários precisa ficar registrada com autor, alterações e id da requisição. Sem consumidor externo, um outbox com publicador adicionaria uma fila a operar sem benefício para o porte atual.

## Decisão
A tabela `audit_log` aceita só inserção e é preenchida por trigger do banco, na mesma transação da alteração. Senha, hash e token nunca entram no registro.

## Consequências
+ não existe alteração sem registro: a trigger roda dentro da transação
+ nenhuma fila ou publicador para manter
- as regras de auditoria ficam no banco, fora do código TypeScript; testá-las exige PostgreSQL real, como já ocorre nos testes de integração
- se surgir um consumidor externo, esta decisão deve ser revista e um outbox passa a ser necessário
