# 0007 · Angular 21 LTS para o frontend

Status: substituída
Substituída por: 0014
Data: 2026-12-02

## Contexto
O frontend é uma SPA com formulários, rotas protegidas por perfil e chamadas HTTP à API. O Angular 21 é a versão LTS, com suporte até maio de 2027. O Angular 22 exige Node `^22.22.3` ou `^24.15` e TypeScript 6, sem ganho funcional para este porte.

## Decisão
Manter o Angular 21.2 com NgModules, Router, Forms e HttpClient, `strictTemplates` ativo e build com esbuild. Reavaliar a migração quando o ambiente estiver no Node 24 LTS.

## Consequências
+ suporte LTS até maio de 2027
+ `strictTemplates` detecta, no build, template que não bate com o modelo
- a migração para a versão seguinte exige Node e TypeScript atualizados ao mesmo tempo
- NgModules é o modelo anterior ao standalone; novas telas seguem o padrão já adotado no projeto
