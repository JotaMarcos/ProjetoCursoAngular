# 0013 · Busca de imagem em segundo plano

Status: proposta
Data: 2026-12-02

## Contexto
A ADR 0011 mandou medir antes de otimizar. Medição de 2026-12-02, com o adaptador da Wikipedia, 16 chamadas sem cache e a partir de uma máquina de desenvolvimento: p50 de 707 ms, p95 de 2061 ms. Dois de 16 nomes caíram na imagem padrão, em 608 ms e 1320 ms. A meta de p95 da API é de 300 ms.

## Decisão
Proposta: `POST /courses` salva o curso com a imagem padrão (ou com a `imageUrl` informada), responde 201 e dispara a busca em segundo plano, que atualiza a imagem depois. A atualização é registrada na auditoria como alteração feita pelo sistema. Não está implementada: muda o que quem cadastra vê logo após salvar, por isso depende de aceite.

## Consequências
+ o cadastro deixa de esperar pela Wikipedia; o ganho de latência deve ser medido após a mudança
+ a Wikipedia indisponível não afeta a resposta do cadastro
- quem cadastra vê a imagem padrão até a busca terminar e a página ser recarregada
- um reinício do processo interrompe a busca; o curso fica com a imagem padrão, sem perda de dados
- exige teste de integração para a atualização posterior e para o registro na auditoria

Alternativas descartadas nesta etapa: cache de falhas por exceção (timeout ou erro HTTP) com circuit breaker protege contra indisponibilidade, mas não reduz a latência normal; manter o síncrono aceita p95 acima da meta.
