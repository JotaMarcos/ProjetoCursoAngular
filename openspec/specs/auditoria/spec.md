# Auditoria

Como o sistema funciona hoje. Mudanças entram como delta em `openspec/changes/`. A decisão está na ADR 0009.

### Requisito: registro de toda alteração
Cada criação, edição e exclusão de curso e de usuário gera uma linha em `audit_log`, com autor, alterações e id da requisição (`X-Request-Id`).

#### Cenário: edição de curso
- Dado um editor autenticado
- Quando ele altera o preço de um curso
- Então `audit_log` ganha uma linha `update` com o autor, as alterações e o id da requisição

### Requisito: mesma transação
O registro é gravado na mesma transação da alteração. Se a alteração falha, nenhuma linha de auditoria fica para trás.

### Requisito: nada sensível no registro
Senha, hash e token nunca entram em `audit_log`. Os logs da API também mascaram `email`, `password` e cookies.

### Requisito: somente inserção
`audit_log` aceita somente `INSERT`. Um `UPDATE` ou `DELETE` é recusado pelo banco, inclusive para operadores.

#### Cenário: tentativa de apagar o histórico
- Quando alguém executa `DELETE FROM audit_log`
- Então o banco recusa a operação com a exceção "audit_log aceita somente INSERT"
