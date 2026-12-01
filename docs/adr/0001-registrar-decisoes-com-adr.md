# 0001 · Registrar decisões com ADR

Status: aceita
Data: 2026-12-01

## Contexto
Decisões de arquitetura precisam de registro curto, versionado junto do código e fácil de consultar por quem chega ao projeto.

## Decisão
Cada decisão relevante é registrada em `docs/adr/NNNN-titulo-da-decisao.md`, com Status, Contexto, Decisão e Consequências. ADRs não são reescritas: uma nova substitui a antiga, com referência cruzada nas duas.

## Consequências
+ histórico completo das decisões e dos motivos
+ base para revisar se uma mudança respeita o que foi decidido
- exige disciplina para registrar cada decisão
