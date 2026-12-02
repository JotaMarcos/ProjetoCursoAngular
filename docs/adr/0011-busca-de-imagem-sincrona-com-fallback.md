# 0011 · Busca de imagem síncrona na criação, com fallback

Status: substituída
Substituída por: 0017
Data: 2026-12-02

## Contexto
Sem `imageUrl`, `POST /courses` espera a busca na Wikipedia antes de responder (`course-service.ts:25`). A busca faz até 6 requisições em sequência, sob um único timeout de 6 s. Falha ou timeout cai na imagem padrão, sem guardar o resultado negativo. A meta de p95 da API é de 300 ms, e a latência dessa busca não foi medida.

## Decisão
Manter a busca síncrona nesta versão, atrás da porta `ImageFinder`. Medir `POST /courses` com e sem `imageUrl` antes de qualquer mudança. Se o p95 com busca ultrapassar a meta, escolher pela medição entre: cache de falhas com TTL curto, circuit breaker ou busca em segundo plano com worker.

## Consequências
+ código simples, sem fila nem worker para o porte atual
+ a falha da Wikipedia nunca impede o cadastro
- durante uma indisponibilidade, cada cadastro sem imagem espera até 6 s
- sem circuit breaker, a Wikipedia continua sendo chamada mesmo fora do ar
- o p95 de 300 ms não está garantido para cadastros sem `imageUrl`
