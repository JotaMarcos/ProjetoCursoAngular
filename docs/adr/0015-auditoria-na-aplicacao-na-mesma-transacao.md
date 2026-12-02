# 0015 · Auditoria gravada pela aplicação, na mesma transação

Status: proposta
Substitui: 0009
Data: 2026-12-02

## Contexto
A 0009 previa o `audit_log` preenchido por trigger do banco. O código implementado grava a auditoria na aplicação: os repositórios chamam `recordAudit` dentro da transação da alteração. A trigger existente só impede `UPDATE` e `DELETE` no histórico. A ADR precisa descrever o que o sistema faz.

## Decisão
A API grava o `audit_log` na mesma transação da alteração, com o autor, o diff campo a campo e o `X-Request-Id`. O banco garante que o histórico aceite só inserção. Senha, hash e token nunca entram no registro.

## Consequências
+ o registro traz o contexto da requisição (autor e `X-Request-Id`) sem `SET LOCAL` a cada transação
+ o diff e o que fica de fora (senha, hash) são definidos e testados em TypeScript
- alterações feitas direto no banco, fora da API, não são auditadas
- cada caminho novo de escrita precisa chamar `recordAudit`; os testes de integração conferem a auditoria de cada operação
