# 0002 · Monólito modular hexagonal com PostgreSQL

Status: aceita
Data: 2026-12-01

## Contexto
A API em memória perdia os dados a cada reinício. O porte é pequeno (até 100 usuários simultâneos, uma VPS) e há dois módulos de negócio: cursos e autenticação.

## Decisão
Uma única API Node.js/TypeScript, dividida em módulos (`courses`, `auth`) com camadas domínio, aplicação (casos de uso e portas), infraestrutura (adaptadores) e http. Persistência em PostgreSQL 18 com migrations Kysely versionadas e reversíveis.

## Consequências
+ regras testadas com dublês das portas, sem banco
+ um só deploy e uma só base, adequados ao porte
+ trocar um adaptador (ex.: provedor de imagem) não toca o domínio
- separar um módulo em serviço próprio exigiria extrair a comunicação hoje feita em processo
