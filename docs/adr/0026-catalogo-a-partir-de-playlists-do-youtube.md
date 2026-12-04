# 0026 · Catálogo a partir de playlists públicas do YouTube

Status: proposta
Data: 2026-12-04

## Contexto
O catálogo precisa de mais de mil cursos reais e gratuitos, em português, com foco em habilidades de mercado, dando crédito e visibilidade a quem produziu. Canais brasileiros como DevDojo e Loiane Groner publicam cursos completos em playlists públicas. A YouTube Data API v3 lista playlists e vídeos com uma chave de API, e a política de desenvolvedores do YouTube impõe regras: dados guardados por no máximo 30 dias sem atualização (III.E.4), nada de cobrar nem condicionar o vídeo incorporado a outra ação além do play (III.F.3) e deixar claro que o conteúdo vem do YouTube (III.F.2).

## Decisão
- Canais aprovados ficam numa lista versionada (`youtube-channels.ts`), cada um com a categoria padrão. Entrar ou sair da lista é decisão do responsável pelo projeto.
- Cada playlist pública com ao menos 5 vídeos públicos e incorporáveis vira um curso gratuito; lives, podcasts e shorts ficam de fora. Categoria e nível vêm de palavras do título, com a categoria do canal como padrão.
- O curso credita o canal (nome, link do canal e da playlist), não tem avaliação (`rating` passa a aceitar nulo, sem nota inventada) e não pode ser editado nem excluído pela plataforma: a playlist do autor é a fonte.
- As aulas tocam no player incorporado do YouTube em modo de privacidade reforçada (`youtube-nocookie.com`), abertas a qualquer pessoa, sem login. A matrícula só guarda o curso e o progresso.
- A API sincroniza sozinha a cada 7 dias (o plano gratuito do Render não tem tarefa agendada), em segundo plano. Playlist apagada, privada ou com poucas aulas sai do catálogo na rodada seguinte; curso sem atualização há mais de 30 dias deixa de aparecer. Canal com erro não retira nada; cota esgotada interrompe a rodada.
- A CSP passa a liberar `frame-src https://www.youtube-nocookie.com` e imagens de `https://i.ytimg.com`.

## Consequências
+ catálogo grande e real sem copiar conteúdo: o vídeo continua no canal do autor, que recebe as visualizações
+ o autor controla o conteúdo: apagar ou esconder a playlist tira o curso daqui em até 7 dias
+ sem chave configurada nada muda; os cursos cadastrados na plataforma seguem como antes
- depende da cota gratuita da API (10.000 unidades por dia); uma sincronização gasta cerca de 2 a 4 unidades por playlist
- a classificação por palavras erra em títulos ambíguos; o ajuste é pela categoria do canal ou por nova regra
- cursos do YouTube não podem ser vendidos: o curso pago de professor exige conteúdo próprio (etapa da área do professor)
