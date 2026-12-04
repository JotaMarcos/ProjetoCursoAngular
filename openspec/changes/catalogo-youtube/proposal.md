# Catálogo a partir de playlists do YouTube

## Por quê
O catálogo precisa de mais de mil cursos reais e gratuitos em português, voltados a habilidades de mercado, dando crédito e visibilidade aos autores. Canais brasileiros publicam cursos completos em playlists públicas, e o autor precisa continuar no controle: apagar ou esconder a playlist tira o curso da plataforma.

## O quê
- Importação pela YouTube Data API v3 das playlists dos canais aprovados (lista em `canais-candidatos.md`), com sincronização automática a cada 7 dias e comando `sync:youtube` para rodar na hora.
- Curso gratuito por playlist, com categoria e nível pelo título, crédito ao canal e aulas no player incorporado (`youtube-nocookie.com`), abertas sem login.
- Retirada automática do que o autor removeu e do que passar de 30 dias sem atualização (política do YouTube).
- Avaliação passa a ser opcional: curso importado não ganha nota inventada.
- CSP com `frame-src` do player e imagens de `i.ytimg.com`.
- ADR 0026 (proposta).

## Fora do escopo
- Revisão manual de categoria pelo admin e bloqueio de playlists específicas.
- Venda de cursos (exige conteúdo próprio: etapa da área do professor).
- Canais de dados, design, marketing, produtividade e finanças ainda não levantados.
