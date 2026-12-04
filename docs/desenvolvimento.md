# Guia de desenvolvimento

Para quem vai mexer no código: comandos do dia a dia, a arquitetura em visão geral e as armadilhas já encontradas. Como instalar e publicar está no [README](../README.md); as decisões e seus motivos, em [docs/adr](adr/README.md).

Textos de interface e documentação em português (Brasil), sem travessão; nomes de código em inglês.

## Comandos

### Front (raiz do repositório)

| Comando | Para quê |
|---|---|
| `npm start` | `ng serve` em http://localhost:4200, com `/api` repassado para `127.0.0.1:3100` (`proxy.conf.json`). Só desenvolvimento |
| `npm run build` | Build de produção em `dist/master-bareh/browser` |
| `npm run lint` · `npm test -- --watch=false` | Lint e testes (Vitest com jsdom) |
| `npx ng test --watch=false --include src/app/courses/course.service.spec.ts` | Um arquivo de teste |
| `npm run db:up` · `npm run db:down` | PostgreSQL de desenvolvimento no Docker e serviço `migrate` (migrations, admin inicial, conta demo) |
| `docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build migrate` | Reaplicar migrations novas no banco de desenvolvimento |
| `npm run server` | API em modo de desenvolvimento, lendo `master-bareh-server/.env` |
| `npm run hooks` | Uma vez por clone: liga os ganchos de `.githooks/`, que bloqueiam commit (arquivos ou mensagem) com valor secreto dos `.env` locais |
| `npm run check:secrets` | Procura os valores secretos dos `.env` locais em todos os arquivos versionados |

- `master-bareh-server/.env` precisa do mesmo `PERSONAL_DATA_SECRET` do `.env` da raiz: o setup cifrou os dados com ele.
- Com um PostgreSQL já na porta 5432: `DEV_DB_PORT=5433` no `.env` da raiz e `PGPORT=5433` em `master-bareh-server/.env`.
- No Windows, `npm ci` falha com `EPERM` no `esbuild.exe` se `npm start` ou `npm run server` estiverem rodando.

### API (dentro de `master-bareh-server/`)

| Comando | Para quê |
|---|---|
| `npm run lint` · `npm run typecheck` · `npm run build` | Qualidade e build |
| `npm run arch` | Regras de camadas e de módulos (dependency-cruiser) |
| `npm run test:unit` | Testes unitários |
| `npm run test:integration` | Integração com PostgreSQL 18 próprio via Testcontainers (exige Docker; não usa o banco de desenvolvimento) |
| `npx vitest run test/unit/course-service.test.ts -t "searchTerms"` | Um arquivo ou um teste |
| `npm run sync:youtube` | Sincroniza já o catálogo do YouTube (exige `YOUTUBE_API_KEY`; a API também sincroniza sozinha a cada 7 dias) |
| `node dist/cli/setup.js reset-admin` | Redefine a senha do admin inicial para o `ADMIN_PASSWORD` atual (no Compose: `docker compose run --rm migrate node dist/cli/setup.js reset-admin`) |

Teste de fumaça contra a API rodando (Git Bash): `bash scripts/smoke-test.sh`; outra URL com `API_URL=...`. Login por `SMOKE_EMAIL`/`SMOKE_PASSWORD` (aceita nome de usuário) ou pelo admin do `.env` da raiz.

Antes de abrir um PR: lint, typecheck, testes e `arch` na API; lint, testes e build no front.

## Arquitetura

### Mesma origem como premissa de segurança ([0010](adr/0010-front-e-api-na-mesma-origem.md))

O cookie de sessão é `SameSite=Strict` (`__Host-` sob HTTPS), e a API recusa escritas com `Origin` de outro host (`sameOriginOnly`, em `modules/auth/http/session.ts`). O front sempre chama `/api` relativo: no desenvolvimento pelo proxy do `ng serve`, no Compose pelo Nginx, na homologação pelo proxy do Netlify. Proxy em outro domínio entra em `ALLOWED_ORIGINS`, lista explícita sem curinga.

### API: monólito modular hexagonal ([0002](adr/0002-monolito-modular-hexagonal-com-postgresql.md), [0012](adr/0012-modulos-sem-dependencia-direta.md))

`src/app.ts` é a composição raiz: segurança, sessão, rotas e injeção dos adaptadores. Cada módulo em `src/modules/<modulo>/` tem `http` (rotas finas, validação zod na borda), `application` (casos de uso e `ports.ts`), `domain` (tipos, regras, `DomainError`) e `infrastructure` (adaptadores). Módulos não se importam: autorização e identidade chegam por parâmetro (`canEdit`, `canEnroll`, `canView`, `actorOf`), e `npm run arch` falha se isso regredir.

| Módulo | Responsabilidade |
|---|---|
| `auth` | Perfis `admin`, `editor`, `student` (permissões só em `domain/user.ts`); login `{ login, password }` (com "@" é e-mail); cadastro próprio sempre como aluno; conta demo; Google, Microsoft e GitHub (`oauth-routes.ts`, `external-login-service.ts`, `identity-providers.ts`); ligar um provedor revoga a senha anterior e a sessão dura no máximo 7 dias ([0028](adr/0028-endurecimento-da-autenticacao.md)) |
| `courses` | Catálogo, categorias, vitrine (`category`, `level`, `sort`) e matrículas; `infrastructure/course-row.ts` é a consulta base, com a regra `visibleCourse`. Cursos do YouTube ([0026](adr/0026-catalogo-a-partir-de-playlists-do-youtube.md)): canais em `youtube-channels.ts`, sincronização em `catalog-sync-service.ts`, `npm run sync:youtube` para rodar na hora |
| `reports` | Painel do administrador, só leitura, por SQL agregado sobre as tabelas dos outros módulos |

Regras ficam no domínio como funções puras testadas com dublês (`searchTerms`, `effectiveSort`, `summarize`, `completionRate`). Erros de domínio viram HTTP em `shared/http/error-handler.ts`; falhas do login externo viram redirecionamento para `/login?erro=<motivo>`.

### Dados pessoais cifrados ([0020](adr/0020-dados-pessoais-cifrados-na-aplicacao.md))

E-mail e nome ficam em `users.email_encrypted` e `users.name_encrypted` (AES-256-GCM); o e-mail tem índice cego `email_hash` (HMAC) para login e unicidade. Não existe coluna de e-mail em texto. `PersonalDataCipher` (`shared/crypto`) deriva as chaves de `PERSONAL_DATA_SECRET` e só o repositório cifra e decifra. O histórico (`audit_log`) nunca recebe e-mail nem nome. Perder ou trocar o segredo torna os dados ilegíveis.

### Banco

- Migrations Kysely em `src/shared/db/migrations/`, registradas explicitamente e em ordem em `src/shared/db/migrator.ts`: a nova entra no fim do mapa. `createMigrator(db, cipher)` recebe o cifrador porque a 0009 cifra dados existentes. Toda migration tem `down`, e o teste de integração desfaz todas.
- `src/cli/setup.ts` aplica migrations, garante o admin inicial (a senha nunca é trocada depois) e, com `DEMO_ACCOUNTS=on`, a conta demo. `src/cli/start.ts` roda o setup e sobe a API no mesmo processo.
- Auditoria na mesma transação da escrita ([0015](adr/0015-auditoria-na-aplicacao-na-mesma-transacao.md)). `audit_log` só aceita INSERT e `users` recusa DELETE: usuários são desativados.
- Busca textual ([0016](adr/0016-busca-textual-no-postgresql.md)) pela coluna gerada `courses.search_vector`, sem acento, por prefixo e radical.

### Limite de 3 s por resposta ([0017](adr/0017-limite-de-3-segundos-por-resposta.md))

`statement_timeout` de 2,5 s; busca de imagem na Wikipedia com 2 s; provedores de login com 2,5 s no total. Chamada externa nova precisa caber nesse orçamento.

### Configuração

`src/config/env.ts` valida tudo na inicialização. Aceita `PG*` ou `DATABASE_URL`. `PERSONAL_DATA_SECRET` é obrigatória. Cada provedor de login liga com ID e segredo juntos e exige `PUBLIC_URL` ([passo a passo](login-social.md)). Variável vazia conta como ausente.

### Front

NgModules com `standalone: false` e detecção de mudanças `Eager` ([0014](adr/0014-angular-22-no-frontend.md)). Módulos por funcionalidade: `auth`, `courses` (vitrine, curso, meus cursos, gestão), `dashboard`, `help` (glossário) e `users`. `CourseCardModule` permite reutilizar o cartão sem importar as rotas de cursos. A sessão fica no signal `user` de `auth/auth.service.ts`; os guards, em `auth/auth.guard.ts`. A vitrine guarda os filtros na URL em português (`?categoria=&nivel=&ordem=&pagina=`); a API usa `category`, `level`, `sort`.

Visual: tokens `--mb-*` em `src/design-system.css`, sobre o Bootstrap 5.3. Cor nova só com contraste medido em [design-system.md](design-system.md). Gráficos próprios em `shared/component/charts`, sem biblioteca.

## Armadilhas conhecidas

- **Segredos:** o repositório é público. Senha real (admin, conta demo, banco) e chaves ficam só nos `.env` locais e no painel do Render; em teste e em documentação, valor fictício. O gancho de `npm run hooks` confere isso a cada commit, sem mostrar o valor. Senhas de usuários vão para o banco só como hash `scrypt` (parâmetros da OWASP, sal aleatório), nunca em texto nem cifradas de forma reversível.
- **Testes da API:** depois da 0013 o banco começa sem cursos. Quem precisa dos 16 cursos de exemplo chama o `down` da 0013 (`restoreSampleCourses`) no `beforeAll`. `TRUNCATE users ... CASCADE` apaga também os cursos (chave `created_by`): crie os usuários uma vez no `beforeAll` e limpe só `enrollments` e `audit_log`.
- **SQL:** em `ORDER BY ... DESC`, `NULL` vem primeiro; use `coalesce` em expressões booleanas. Com join, qualifique as colunas (`courses.name`). Valor novo de enum não pode ser usado na mesma transação em que foi criado (compare com `::text`).
- **Angular:** espaço que fica só entre dois elementos some no template; use `&nbsp;` ou deixe o espaço dentro do texto.
- **Acessibilidade:** o cinza `#6c757d` do Bootstrap não tem contraste suficiente no tema escuro; botões secundários usam `--mb-text-muted`. `.visually-hidden` é absoluto: dentro de um contêiner com rolagem, o contêiner precisa de `position: relative`.
- **CSP:** `script-src 'self'` no Netlify e no Nginx; nada de script inline no `index.html`. Por isso `inlineCritical: false` no `angular.json`. Domínio externo novo (imagem, player) entra nos dois arquivos; hoje só Wikimedia, `i.ytimg.com` e o player `youtube-nocookie.com`.
- **Windows (PowerShell 5.1):** `Set-Content -Encoding utf8` grava BOM; prefira o editor ou `[IO.File]::WriteAllText` com `UTF8Encoding($false)`.

## Conferência de acessibilidade e visual

A auditoria registrada em [design-system.md](design-system.md#auditoria) usou axe-core injetado em cada tela pelo DevTools Protocol do navegador, nos temas claro e escuro, além de reflow em 320 px e foco por Tab (espere a transição de 150 ms dos campos antes de medir). O Edge em modo sem interface (`--headless=new --screenshot`) não desenha abaixo de 492 px de largura: para celular e para telas que exigem login, use o DevTools Protocol (`Emulation.setDeviceMetricsOverride` e `Network.setCookie` com o token de `/api/auth/login` ou `/api/auth/demo`).

## Homologação

Se a vitrine abrir com cartões vazios, o front novo do Netlify pode estar falando com uma API antiga do Render: um deploy do Render que falha mantém a versão anterior no ar. Confira `https://master-bareh.netlify.app/api/auth/options` (404 indica API antiga) e os Logs do Render. Detalhes na seção "Solução de problemas" do README.

## Como o projeto é conduzido

- Entregas em etapas, uma branch e um PR por etapa; o estado de cada etapa fica em `openspec/changes/<mudanca>/tasks.md`.
- Decisão nova vira ADR `proposta` e só entra em vigor com o aceite do responsável pelo projeto. Ao aceitar uma que substitui outra, a antiga passa a `substituída`; a mudança aceita vai para `openspec/changes/archive/`.
- `openspec/specs/` descreve como o sistema funciona hoje; mudança de comportamento atualiza a spec da capacidade.
- Nenhum número de desempenho sem medição.
- `main` é a branch de produção: toda mudança entra por branch e PR.
