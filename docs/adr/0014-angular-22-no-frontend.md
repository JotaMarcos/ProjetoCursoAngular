# 0014 · Angular 22 para o frontend

Status: proposta
Substitui: 0007
Data: 2026-12-02

## Contexto
A 0007 manteve o Angular 21 LTS até o ambiente chegar ao Node 24. O ambiente já está nele: a imagem de build usa `node:24-alpine`. O Dependabot subiu o `@angular/cli` para 22 com o framework em 21, e as duas versões principais ficaram misturadas. Os alertas de `tar` e `glob` no frontend só são corrigidos na linha 22.

## Decisão
Atualizar o frontend para o Angular 22.3 com `ng update`, junto com o TypeScript 6.0 que ele exige, e manter as migrações automáticas, que preservam o comportamento da 21. Os erros do `strict`, ativo por padrão no TypeScript 6, são corrigidos no código, sem desligar a opção. NgModules, `strictTemplates` e o build com esbuild continuam.

## Consequências
+ CLI e framework na mesma versão principal; `npm audit` do frontend sem vulnerabilidades
+ suporte da versão `latest`, lançada em junho de 2026, conforme a política de versões do Angular
+ TypeScript em modo `strict` também no frontend
- Node mínimo passa a `^22.22.3 || ^24.15.0 || >=26.0.0`
- componentes com `ChangeDetectionStrategy.Eager` explícito, inserido pela migração para manter o comportamento anterior
