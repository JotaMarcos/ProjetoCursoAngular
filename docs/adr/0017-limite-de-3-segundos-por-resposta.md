# 0017 · Limite de 3 segundos por resposta da API

Status: proposta
Substitui: 0011
Data: 2026-12-02

## Contexto
Requisito do negócio: nenhuma resposta da API pode passar de 3 segundos. A 0011 manteve a busca de imagem síncrona com timeout de 6 s, então um cadastro sem `imageUrl` podia esperar até 6 s pela Wikipedia. A medição registrada na 0013 deu p95 de 2061 ms para essa busca.

## Decisão
Orçamento fixo por etapa: a busca de imagem tem até 2 s no total e, esgotado o tempo, o curso recebe a imagem padrão; toda consulta da API tem `statement_timeout` de 2,5 s. O serviço `migrate` usa 60 s, porque migrations podem reescrever tabelas. A 0013 (busca em segundo plano) continua como proposta para quando o orçamento de 2 s cortar imagens demais.

## Consequências
+ o cadastro responde em menos de 3 s mesmo com a Wikipedia lenta ou fora do ar
+ uma consulta lenta falha rápido em vez de segurar a conexão
- nomes cuja busca levaria mais de 2 s ficam com a imagem padrão; a imagem pode ser trocada na edição
- o limite precisa ser medido de novo quando o volume crescer (README, "Premissas de capacidade")
