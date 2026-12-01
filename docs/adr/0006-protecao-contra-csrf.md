# 0006 · Proteção contra CSRF sem token sincronizado

Status: aceita
Data: 2026-12-01

## Contexto
Com sessão em cookie (ADR 0003), um site malicioso poderia tentar disparar requisições em nome do usuário logado.

## Decisão
Três camadas, conforme a OWASP CSRF Prevention Cheat Sheet: cookie `SameSite=Strict`; corpo só em JSON (formulário HTML de outro site não envia `application/json` sem preflight); requisições POST, PUT, PATCH e DELETE com `Origin` de outro host recebem 403.

## Consequências
+ sem token extra no frontend nem estado adicional no servidor
+ o teste de fumaça e os testes de integração verificam o bloqueio
- depende de navegadores que enviam `Origin` e respeitam `SameSite`; navegadores muito antigos ficam só com a regra do JSON
