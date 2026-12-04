# Tarefas · Catálogo a partir do YouTube

O delta já está aplicado em `openspec/specs/catalogo-de-cursos/spec.md`.

## 1. Dados e domínio
- [x] 1.1 Migration 0012: `youtube_channels`, `lessons`, origem e disponibilidade do curso, `rating` opcional · evidência: `migrations.test.ts` (aplica e desfaz todas)
- [x] 1.2 Regras puras: categoria, nível, candidata a curso, duração ISO 8601, miniatura segura · evidência: `youtube-catalog.test.ts`

## 2. Sincronização
- [x] 2.1 `CatalogSyncService`: cria, atualiza, retira; canal com erro não retira; cota interrompe; intervalo de 7 dias · evidência: `youtube-catalog.test.ts`
- [x] 2.2 Adaptador da YouTube Data API: só vídeos públicos e incorporáveis, cota, chave fora das mensagens · evidência: `youtube-catalog.test.ts`
- [x] 2.3 Repositório e visibilidade (retirado, 30 dias), aulas públicas, curso só leitura, matrícula recusada em curso retirado · evidência: `test/integration/youtube-catalog.test.ts`
- [x] 2.4 Rodada automática na API e comando `npm run sync:youtube`

## 3. Interface
- [x] 3.1 Página do curso: crédito ao canal, player `youtube-nocookie`, lista de aulas · evidência: `course-detail.component.spec.ts`
- [x] 3.2 Cartão e estrelas sem avaliação; gestão sem editar e excluir curso do YouTube
- [x] 3.3 CSP no Netlify e no Nginx

## 4. Integração
- [x] 4.1 Suítes: API 176 unitários e 101 de integração, lint, typecheck e arch; front 115 testes, lint e build
- [x] 4.2 Aceite da ADR 0026 · evidência: aceite em 2026-12-04
- [ ] 4.3 Chave `YOUTUBE_API_KEY` no Render e primeira sincronização; contar os cursos importados
- [x] 4.4 Levantar canais de dados, design, marketing, produtividade e finanças; filtro de título para canal de conteúdo misto · evidência: `youtube-catalog.test.ts` (filtro e aulas não buscadas)
- [ ] 4.6 Primeira sincronização: conferir no log os canais da ampliação que falharem e corrigir o endereço
- [ ] 4.5 Conferência visual e axe na página do curso com player, claro e escuro
