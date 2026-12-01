# 0003 · Sessão no servidor com cookie, em vez de JWT

Status: aceita
Data: 2026-12-01

## Contexto
Escrever cursos e gerir usuários exige login. Desativar um usuário ou trocar a senha precisa cortar o acesso na hora, e front e API ficam na mesma origem.

## Decisão
Token aleatório de 256 bits num cookie `HttpOnly`, `SameSite=Strict` e, com HTTPS, `Secure` com prefixo `__Host-`. O banco guarda só o SHA-256 do token (tabela `sessions`). Validade de 8 h sem atividade, renovada a cada uso. Referência: OWASP Session Management Cheat Sheet.

## Consequências
+ logout, desativação e troca de senha revogam a sessão imediatamente
+ o JavaScript não lê o token, o que reduz o impacto de um XSS
+ vazamento da tabela `sessions` não permite usar as sessões
- cada requisição autenticada consulta o banco (aceitável no porte atual)
- exige front e API na mesma origem (Nginx em produção, proxy do `ng serve` em desenvolvimento)
