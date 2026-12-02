# 0010 · Front e API na mesma origem

Status: aceita
Data: 2026-12-02

## Contexto
O cookie de sessão é `SameSite=Strict` e usa o prefixo `__Host-`, e a proteção contra CSRF depende dele (ADR 0006). Sem mesma origem seria preciso liberar CORS, o que amplia a superfície de ataque.

## Decisão
O Nginx serve o SPA e faz proxy de `/api` para a API. Em desenvolvimento, o `proxy.conf.json` do Angular faz o mesmo. Nenhuma origem externa é liberada por CORS.

## Consequências
+ sem CORS, sem exceções de cabeçalho
+ o cookie de sessão é enviado sem exceção dentro do mesmo site
- um novo front em outro domínio, como um app móvel ou outro site, exige nova decisão
- rodar o Angular fora do proxy quebra o login; o `proxy.conf.json` é obrigatório no desenvolvimento
