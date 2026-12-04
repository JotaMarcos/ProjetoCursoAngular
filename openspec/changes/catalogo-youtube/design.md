# Design · Catálogo a partir do YouTube

Decisão em [ADR 0026](../../../docs/adr/0026-catalogo-a-partir-de-playlists-do-youtube.md). Este documento descreve como funciona, os números que sustentam o desenho e o que revisar quando o sistema crescer.

## 1. Requisitos

**Funcionais**
- RF1. Cada playlist pública e completa de um canal aprovado vira um curso gratuito, com categoria e nível.
- RF2. O curso credita o autor (canal, link do canal e da playlist).
- RF3. As aulas tocam no player do YouTube, abertas a qualquer pessoa.
- RF4. O que o autor apaga, esconde ou esvazia sai do catálogo sem ação manual.
- RF5. Matrícula e progresso funcionam como nos cursos da plataforma.

**Não funcionais**
- RNF1. Política do YouTube: dados guardados no máximo 30 dias sem atualização; vídeo sem cobrança e sem outra ação além do play; origem visível.
- RNF2. Nenhuma resposta passa de 3 s (ADR 0017): a sincronização nunca roda dentro de uma requisição.
- RNF3. Cota gratuita da YouTube Data API: 10.000 unidades por dia; cada chamada de listagem custa 1 unidade por página de até 50 itens.
- RNF4. Hospedagem de homologação: Render gratuito (512 MB, sem tarefa agendada, hiberna após 15 min) e PostgreSQL de 1 GB.

**Restrições**
- Monólito modular hexagonal; o módulo `courses` não importa outros módulos (ADR 0012).
- Uma instância da API.

## 2. Visão geral

```
 youtube-channels.ts (canais aprovados, versionado)
          |
          v
 +------------------- API (processo único) -------------------+
 |  catalog-scheduler  --(a cada 6 h: passou de 7 dias?)-->   |
 |  CatalogSyncService (application, regras do domínio)       |
 |     | porta YoutubeCatalog        | porta CatalogRepository |
 |     v                             v                         |
 |  YoutubeDataApi (fetch)     PgCatalogRepository (Kysely)    |
 +-----|-----------------------------|-------------------------+
       v                             v
 YouTube Data API v3           PostgreSQL: youtube_channels,
 (channels, playlists,         courses (+ origem), lessons,
  playlistItems, videos)       audit_log
                                     ^
 Navegador --GET /api/courses, /:id, /:id/lessons-- vitrine e página
     |
     +--iframe--> www.youtube-nocookie.com/embed/<videoId>  (o vídeo nunca passa pela API)
```

Fluxo de uma rodada, por canal: resolve o canal (1 unidade), lista as playlists (1 por página), filtra candidatas (`isCourseCandidate`), lista os vídeos de cada candidata e confere duração, privacidade e incorporação (2 ou mais unidades por playlist), grava curso e aulas numa transação e, ao fim do canal, retira o que não veio.

## 3. Detalhes

**Modelo de dados (migration 0012)**

| Tabela | Chave | Observação |
|---|---|---|
| `youtube_channels` | `id`; `channel_id` único (`UC` + 22) | `synced_at` da última leitura completa |
| `courses` (novas colunas) | `youtube_playlist_id` único | `youtube_channel_id`, `synced_at`, `available`; CHECK garante as três juntas; `rating` aceita nulo |
| `lessons` | (`course_id`, `position`) | `youtube_video_id` com 11 caracteres; cascata ao excluir o curso |

Visibilidade em um único lugar, `visibleCourse` (`course-row.ts`): `available` e, se veio do YouTube, `synced_at` com menos de 30 dias. Usada na vitrine, nas categorias, nas recomendações, na matrícula e no detalhe.

**Contratos da API**

| Rota | Mudança |
|---|---|
| `GET /api/courses`, `GET /api/courses/:id` | `rating` pode ser `null`; `source` novo (`null` ou `{ kind, channel, channelUrl, playlistUrl, available }`) |
| `GET /api/courses/:id/lessons` | Nova, pública: `[{ position, videoId, title, duration }]` |
| `PUT` e `DELETE /api/courses/:id` | `409` para curso do YouTube |
| `PUT /api/enrollments/:id` | `404` para curso retirado, salvo matrícula já existente |

**Escrita idempotente:** o curso é localizado pela playlist (`FOR UPDATE`), atualizado ou criado; as aulas são trocadas inteiras na mesma transação. Repetir a rodada não duplica nada. A auditoria registra só transições (criado, retirado, de volta), com `actor` nulo.

**Erros e novas tentativas**

| Falha | Tratamento |
|---|---|
| Rede ou 5xx | Até 3 tentativas com espera de 1 s e 2 s |
| 404 da API | Lista vazia: a playlist sumiu e o curso cai por falta de aulas |
| Cota (403 `quotaExceeded`) | Interrompe a rodada; nada é retirado do canal atual |
| Qualquer erro num canal | Registra no log e segue para o próximo; o canal não retira cursos |
| Rodada já em andamento | A segunda chamada não faz nada |

A chave da API nunca aparece em mensagem de erro nem no log.

**Segurança no navegador:** a CSP libera só `frame-src https://www.youtube-nocookie.com` e imagens de `https://i.ytimg.com`; a miniatura é validada no domínio (`safeThumbnail`) e o `videoId` no front (`^[A-Za-z0-9_-]{11}$`) antes de virar endereço do player. O iframe tem `sandbox` sem `allow-top-navigation`: o player toca e abre o YouTube em outra aba, mas não navega a página do site.

## 4. Escala e confiabilidade

**Estimativa** (premissas, ainda sem medição):

| Item | Valor estimado |
|---|---|
| Canais | 28 |
| Playlists que viram curso | cerca de 1.000 |
| Aulas | 20 a 40 por curso, ou seja, 20 mil a 40 mil linhas em `lessons` |
| Cota por rodada | cerca de 3 unidades por playlist, mais as listas dos canais: 3 mil a 4 mil das 10.000 diárias |
| Espaço no banco | poucos MB, longe do 1 GB do plano |

Os números reais entram em "Premissas de capacidade" do README depois da primeira sincronização com a chave.

**Confiabilidade**
- O agendador roda dentro da API e só enquanto ela está acordada. Se ninguém acessar o site por mais de 30 dias, o catálogo do YouTube se esconde sozinho até a próxima rodada; é o comportamento correto diante da política.
- Reinício no meio de uma rodada não corrompe nada (cada curso é uma transação) e não retira cursos (a retirada só acontece no fim de um canal lido por completo).
- Monitoramento: uma linha de log por rodada com canais, criados, atualizados, retirados e ignorados; erro de cota em nível `error`.

## 5. Trocas

| Escolha | Ganho | Custo | Alternativa descartada |
|---|---|---|---|
| Agendador dentro da API | Funciona no Render gratuito, sem serviço extra | Depende da API acordada; não serve para várias instâncias | Cron do Render (pago) ou GitHub Actions chamando uma rota protegida |
| Lista de canais no código | Revisão por PR, histórico no Git | Mudar canal exige deploy | Tabela editável pelo admin (futuro) |
| Classificação por palavras do título | Previsível e testável | Erra em títulos ambíguos | Classificador por IA ou revisão manual de cada curso |
| Aulas trocadas inteiras a cada rodada | Simples e sempre fiel à playlist | Mais escrita que um diff | Comparar aula a aula |
| Player do YouTube, sem cópia do vídeo | Respeita autor e política; custo zero de banda | Depende do YouTube no ar | Hospedar vídeo próprio (só para conteúdo do professor) |
| `rating` nulo | Nenhuma nota inventada | Telas e ordens tratam o nulo | Nota 0 (enganaria o aluno) |

## 6. O que revisar quando crescer

1. **Mais de uma instância da API:** trocar a trava em memória por `pg_try_advisory_lock`, ou mover a sincronização para um worker separado com agendamento próprio.
2. **Mais canais ou cota apertada:** usar `ETag` nas listagens (resposta 304 não gasta itens), sincronizar canais em dias alternados ou pedir aumento de cota ao Google.
3. **Curadoria:** tabela de canais e bloqueio de playlist pelo painel do admin, com auditoria.
4. **Busca com dezenas de milhares de cursos:** medir `EXPLAIN ANALYZE` da vitrine; o índice GIN de `search_vector` já existe, mas a contagem total pode pedir estimativa.
5. **Progresso por aula:** hoje o progresso é um percentual informado; com `lessons`, pode virar "aulas assistidas".
6. **Área do professor:** cursos pagos com vídeo próprio exigem armazenamento e entrega de vídeo, decisão separada.
