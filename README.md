<div align="center">

# 🎓 Master Bareh

**Aplicação full stack para gerenciamento de cursos: Angular 22 no frontend e API REST em Node.js, TypeScript e PostgreSQL, implantada com Docker Compose e Nginx com HTTPS.**

[![Angular](https://img.shields.io/badge/Angular-22.3-DD0031?logo=angular&logoColor=white)](https://angular.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0_|_5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Node.js](https://img.shields.io/badge/Node.js-22.22%2B%20%7C%2024.15%2B-5FA04E?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-5.3-000000?logo=express&logoColor=white)](https://expressjs.com)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Docker](https://img.shields.io/badge/Docker_Compose-2496ED?logo=docker&logoColor=white)](https://docs.docker.com/compose/)
[![Vitest](https://img.shields.io/badge/tested_with-Vitest_4-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev)

[Funcionalidades](#-funcionalidades) •
[Arquitetura](#-arquitetura) •
[Como executar](#-como-executar) •
[API](#-api-rest) •
[Segurança](#-segurança) •
[Testes](#-testes) •
[Operação](#-operação)

</div>

---

## 📸 Telas

| Lista de cursos | Cadastro de curso |
|:---:|:---:|
| ![Lista de cursos com imagem, preço, código, data e avaliação](docs/lista-de-cursos.png) | ![Formulário de cadastro com aviso de busca automática de imagem](docs/cadastro-de-curso.png) |

---

## ✨ Funcionalidades

- **Listagem de cursos paginada** com imagem, preço em reais, código, data de lançamento e avaliação em estrelas (com meia estrela): tabela no computador e cartões no celular.
- **Busca textual no servidor** por nome, código e descrição, sem diferenciar acentos, pelo começo das palavras e pelo radical (*"cursos"* encontra *"curso"*), ordenada por relevância. Consulta 300 ms após a última tecla.
- **Acessibilidade (WCAG AA):** link "Pular para o conteúdo", rótulo em todo campo, erros associados ao campo, resultado da busca anunciado ao leitor de tela, foco visível, tema claro e escuro conforme o sistema. Ver o [design system](docs/design-system.md).
- **Vitrine de cursos**: cartões com capa, categoria, instrutor, avaliação, alunos, duração, nível e preço; busca, 8 categorias, filtro por nível e ordens (populares, avaliação, recentes, menor preço, nome), com os filtros na URL.
- **Matrícula gratuita** na página do curso e **Meus cursos** com progresso, conclusão e cancelamento ([ADR 0023](docs/adr/0023-vitrine-de-cursos-e-matricula-gratuita.md)).
- **Painel do administrador** (7, 30 ou 90 dias): alunos, matrículas, taxa de conclusão, gráfico diário interativo (mouse, toque e teclado), matrículas por categoria, cursos mais procurados e atividade recente da equipe. **Painel do aluno**: andamento, progresso médio, "continue de onde parou" e sugestões ([ADR 0024](docs/adr/0024-paineis-do-administrador-e-do-aluno.md)).
- **Ajuda para iniciantes**: glossário com busca (`/glossario`), que explica em linguagem simples os termos do site e de tecnologia (API, HTTP, JSON, front-end, back-end, banco de dados, autenticação), com exemplos do próprio Master Bareh.
- **Acessibilidade conferida**: axe-core sem violações (WCAG 2.2 AA) em 11 telas, nos temas claro e escuro, sem rolagem horizontal em 320 px e com foco visível pelo teclado ([detalhes](docs/design-system.md#auditoria)).
- **Gerenciar cursos** (equipe) e **cadastro de cursos** com validação de formulário (template-driven forms), categoria, nível, instrutor e subtítulo.
- **Busca automática de imagem**: ao cadastrar, a API encontra na Wikipedia uma imagem do assunto do curso (ex.: *"Python para Iniciantes"* recebe o logo do Python). Detalhes em [Imagem automática](#-imagem-automática-no-cadastro).
- **Edição e exclusão** de cursos, com dados persistidos no PostgreSQL.
- **Contas e perfis**: a lista é pública; o **aluno** cria a própria conta com qualquer e-mail (Gmail, Outlook e outros) e entra pelo e-mail ou pelo nome de usuário; **editor** cadastra e edita; **administrador** também exclui e gerencia usuários.
- **Entrar com Google, Microsoft (Outlook) ou GitHub**: um clique, sem senha nova; cada provedor aparece depois de configurado ([passo a passo](docs/login-social.md)).
- **Conta de demonstração** (homologação): botão *Experimentar como aluno* na tela de entrada, sem cadastro.
- **Dados pessoais cifrados**: e-mail e nome ficam cifrados no banco (AES-256-GCM); senhas com hash scrypt.
- **Tela de usuários** (administrador): criar, mudar perfil, desativar e redefinir senha. Desativar ou trocar a senha encerra as sessões abertas na hora.
- **Auditoria**: toda criação, edição e exclusão fica registrada com autor, alterações e id da requisição.
- **Página 404** para rotas inexistentes e redirecionamento da raiz para a lista.
- **Layout responsivo** com menu colapsável em telas pequenas.

---

## 🛠 Tecnologias

### Frontend

| Tecnologia | Versão | Uso |
|---|---|---|
| [Angular](https://angular.dev) | 22.3 | Framework SPA: NgModules, Router, Forms, HttpClient |
| [TypeScript](https://www.typescriptlang.org) | 6.0 | Linguagem, com `strict` e `strictTemplates` habilitados |
| [RxJS](https://rxjs.dev) | 7.8 | Programação reativa nas chamadas HTTP |
| [Bootstrap](https://getbootstrap.com) | 5.3 | Layout e componentes visuais |
| [Font Awesome Free](https://fontawesome.com) | 7.3 | Ícones |
| [Angular CLI / `@angular/build`](https://angular.dev/tools/cli) | 22.3 | Build com esbuild e dev server com proxy para `/api` |

### Backend

| Tecnologia | Versão | Uso |
|---|---|---|
| [Node.js](https://nodejs.org) | 22.12+ / 24+ | Runtime (a imagem Docker usa Node 24 LTS) |
| [Express](https://expressjs.com) | 5.3 | Camada HTTP |
| [PostgreSQL](https://www.postgresql.org) | 18 | Banco de dados |
| [Kysely](https://kysely.dev) | 0.29 | Query builder tipado e migrations versionadas |
| [Zod](https://zod.dev) | 4 | Validação da entrada HTTP e das variáveis de ambiente |
| [Pino](https://getpino.io) | 10 | Logs estruturados em JSON, com id de requisição |
| [Helmet](https://helmetjs.github.io) | 8.3 | Cabeçalhos HTTP de segurança |
| [express-rate-limit](https://github.com/express-rate-limit/express-rate-limit) | 8.7 | Limite de requisições por IP |
| [Wikipedia API](https://www.mediawiki.org/wiki/API:Main_page) | pública | Busca de imagens, sem chave |

### Infraestrutura e qualidade

| Tecnologia | Uso |
|---|---|
| [Docker Compose](https://docs.docker.com/compose/) | Sobe banco, migrations, API e Nginx com um comando |
| [Nginx (unprivileged)](https://hub.docker.com/r/nginxinc/nginx-unprivileged) | HTTPS, cabeçalhos de segurança, arquivos do SPA e proxy para a API |
| [Vitest](https://vitest.dev) | Testes do frontend (jsdom) e da API |
| [Testcontainers](https://testcontainers.com) | Testes de integração da API contra um PostgreSQL real |

> **Versões do Node e do TypeScript:** o frontend (Angular 22) exige Node `^22.22.3 || ^24.15.0 || >=26.0.0` e TypeScript 6.0; a API continua no TypeScript 5.9. A imagem Docker usa Node 24 LTS. A decisão está na [ADR 0014](docs/adr/0014-angular-22-no-frontend.md).

---

## 🏗 Arquitetura

```mermaid
flowchart LR
    U([Usuário]) -- HTTPS --> NG

    subgraph Web["web · Nginx · :443"]
        NG[TLS · HSTS · CSP<br/>arquivos do SPA] -- /api --> API
    end

    subgraph Back["rede backend (interna)"]
        API[api · Express 5<br/>http → aplicação → domínio] --> DB[(db · PostgreSQL 18)]
        MIG[migrate<br/>roda uma vez] --> DB
    end

    API -- HTTPS --> WP[(Wikipedia<br/>pt · en)]
```

### Backend: monólito modular hexagonal

```text
master-bareh-server/src/
├── config/env.ts                  # Variáveis de ambiente validadas com Zod (falha rápida)
├── modules/
│   ├── courses/
│   │   ├── domain/                # Tipos e erros do curso, sem dependências externas
│   │   ├── application/           # CourseService e portas (CourseRepository, ImageFinder)
│   │   ├── infrastructure/        # Adaptadores: PostgreSQL (Kysely) e Wikipedia
│   │   └── http/                  # Rotas Express e schemas Zod
│   ├── auth/                      # Login, sessão, perfis, usuários (mesmas camadas)
│   └── health/                    # /api/health/live e /api/health/ready
├── shared/
│   ├── db/                        # Conexão, schema tipado e migrations 0001 a 0005
│   └── http/                      # Validação e tratamento central de erros
├── cli/setup.ts                   # Aplica (ou desfaz) migrations; usado pelo serviço migrate
├── app.ts                         # Composição: injeta os adaptadores nas rotas
└── main.ts                        # Ponto de entrada e encerramento gracioso
```

### Decisões

As decisões com contexto e consequências estão em [`docs/adr/`](docs/adr/README.md). Resumo:

| Decisão | Motivo |
|---|---|
| Monólito modular com portas e adaptadores | Um único domínio e porte pequeno não justificam serviços separados; o domínio é testado com dublês, sem banco. |
| PostgreSQL com dois usuários | O dono do schema (`POSTGRES_USER`) só roda migrations; a API usa `APP_DB_USER`, com permissão apenas de `SELECT`, `INSERT`, `UPDATE` e `DELETE`. |
| Migrations versionadas, sem sincronização automática | Cada mudança de schema é revisável e reversível (`setup.js down`). |
| Restrições no banco iguais às da API | `CHECK`, `UNIQUE` e tipos repetem a validação: o banco é a última barreira. |
| Front e API na mesma origem | Em produção pelo Nginx e em desenvolvimento pelo [`proxy.conf.json`](proxy.conf.json); dispensa CORS e prepara o cookie de sessão `SameSite=Strict`. |
| Containers somente leitura, sem capabilities e sem root | Reduz o impacto de uma eventual invasão. |
| Sessão no servidor com cookie, em vez de JWT ([0003](docs/adr/0003-sessao-no-servidor-com-cookie.md)) | Logout, desativação e troca de senha cortam o acesso na hora; o token não fica acessível ao JavaScript. |
| Senha com scrypt nativo ([0004](docs/adr/0004-hash-de-senha-com-scrypt.md)) | Aceito pela OWASP e sem dependência compilada, o que mantém a imagem portável. |
| Auditoria por trigger, na mesma transação ([0009](docs/adr/0009-auditoria-por-trigger-na-mesma-transacao.md)) | Nenhuma alteração fica sem registro, e não há fila a operar. |
| Módulos sem dependência direta ([0012](docs/adr/0012-modulos-sem-dependencia-direta.md)) | `courses` recebe autorização por parâmetro; `npm run arch` impede a regressão. |

### Premissas de capacidade

Porte pequeno: até 100 usuários simultâneos e disponibilidade de 99,5% em uma única VPS (metas de projeto, sem teste de carga concorrente). Requisito do negócio: **nenhuma resposta acima de 3 s** ([ADR 0017](docs/adr/0017-limite-de-3-segundos-por-resposta.md)).

**Medição de latência** (2026-12-02, máquina de desenvolvimento, API local em modo dev, PostgreSQL 18 no Docker, 5 cursos, requisições em sequência):

| Rota | n | p50 | p95 | máx. |
|---|---:|---:|---:|---:|
| `GET /courses` (1ª página) | 200 | 2,1 ms | 3,6 ms | 6,6 ms |
| `GET /courses?q=angul` (busca textual) | 200 | 1,9 ms | 3,2 ms | 3,8 ms |
| `GET /courses?q=modulo recursos` | 200 | 1,8 ms | 3,4 ms | 4,7 ms |
| `GET /courses/1` | 200 | 1,4 ms | 2,2 ms | 3,0 ms |
| `POST /courses` com `imageUrl` | 20 | 8,8 ms | 11,4 ms | 16,8 ms |
| `POST /courses` sem `imageUrl` (Wikipedia real) | 10 | 1307 ms | 1604 ms | 1604 ms |

Todas abaixo de 3 s. O cadastro sem imagem depende da Wikipedia e é limitado a 2 s pela busca. Com poucos cursos, o planejador pode preferir ler a tabela inteira; o teste `migrations.test.ts` confere que a consulta de busca consegue usar o índice GIN. Repetir a medição com volume e concorrência reais antes de publicar números de capacidade.

---

## 🚀 Como executar

### Pré-requisitos

- **Docker** com Compose v2 (Docker Desktop no Windows ou macOS)
- **Node.js** `22.12+` ou `24+` e **npm** `10+` (somente para desenvolvimento)
- **Git**

### Opção A: tudo no Docker (produção ou demonstração)

```bash
git clone https://github.com/JotaMarcos/master-bareh.git
cd master-bareh
cp .env.example .env        # troque todas as senhas marcadas com "troque"
docker compose up -d --build --wait
```

Acesse **https://localhost**. No primeiro start o Nginx gera um certificado autoassinado, por isso o navegador exibe um aviso; na VPS, monte o certificado real (ex.: Let's Encrypt) no volume `certs`. Para encerrar: `docker compose down` (os dados ficam no volume `db-data`).

> Se as portas 80 e 443 estiverem ocupadas, defina `HTTP_PORT` e `HTTPS_PORT` no `.env`.

**Primeiro acesso:** o serviço `migrate` cria o administrador com `ADMIN_EMAIL`, `ADMIN_USERNAME` e `ADMIN_PASSWORD` do `.env` (só se ele ainda não existir; trocar a senha no `.env` depois não altera a senha). Entre em **Entrar** com o nome de usuário (ex.: `master-bareh-admin`) ou o e-mail e crie os editores em **Usuários**. Para redefinir a senha do admin inicial para o `ADMIN_PASSWORD` atual: `docker compose run --rm migrate node dist/cli/setup.js reset-admin`. Com `DEMO_ACCOUNTS=on`, a conta `aluno-master-bareh` também é criada.

### Opção B: desenvolvimento (API e Angular fora do Docker)

```bash
npm ci
cd master-bareh-server && npm ci && cd ..
cp .env.example .env
cp master-bareh-server/.env.example master-bareh-server/.env

npm run db:up        # PostgreSQL em 127.0.0.1, migrations e administrador inicial
npm run server       # Terminal 1: API em http://127.0.0.1:3100 (recarrega ao salvar)
npm start            # Terminal 2: app em http://localhost:4200 (proxy de /api para a API)
```

> Já tem um PostgreSQL instalado na porta 5432? Defina `DEV_DB_PORT=5433` no `.env` da raiz e `PGPORT=5433` em `master-bareh-server/.env`.

### Opção C: homologação no Netlify (front) e no Render (API e banco)

Decisão e limites na [ADR 0018](docs/adr/0018-homologacao-no-netlify-e-render.md). Toda a configuração está versionada: [`render.yaml`](render.yaml) (API, PostgreSQL 18, comandos e variáveis) e [`netlify.toml`](netlify.toml) (build, Node, proxy de `/api` e cabeçalhos de segurança).

1. **Render:** *New > Blueprint*, escolha este repositório e a branch `main`. O Render lê o `render.yaml` e cria o banco `master-bareh-db` e o serviço `master-bareh` (endereço `https://master-bareh.onrender.com`). Pede `ADMIN_EMAIL`, `ADMIN_PASSWORD` (12+ caracteres) e `DEMO_STUDENT_PASSWORD` (8+), que não ficam no repositório; `PERSONAL_DATA_SECRET` é gerada pelo próprio Render. Sem `DEMO_STUDENT_PASSWORD`, a conta de demonstração existe do mesmo jeito e entra só pelo botão "Experimentar como aluno"; com ela, também por usuário e senha. Daí em diante, cada commit na `main` publica de novo.
2. **Netlify:** *Add new site > Import an existing project*, escolha este repositório. Tudo vem do `netlify.toml`; o site fica em `https://master-bareh.netlify.app`.
3. Valide pelo endereço do Netlify (a primeira chamada pode levar cerca de 1 minuto, porque a API gratuita hiberna):
   ```bash
   API_URL=https://master-bareh.netlify.app/api/courses SMOKE_EMAIL=<admin> SMOKE_PASSWORD=<senha> bash scripts/smoke-test.sh
   ```

> ⚠️ O Render só aplica o `render.yaml` a serviços criados pelo Blueprint. Um serviço criado à mão a partir da raiz roda `npm run start`, que é o `ng serve` (servidor de desenvolvimento do Angular), e estoura os 512 MB do plano gratuito.

> ⚠️ O PostgreSQL gratuito do Render **expira 30 dias após a criação** (14 dias de carência para upgrade) e não tem backup. Use para homologação, não para dados reais.

### Scripts disponíveis

| Comando | Descrição |
|---|---|
| `npm start` | Servidor de desenvolvimento do Angular |
| `npm run server` | API em modo de desenvolvimento (`tsx --watch`) |
| `npm run db:up` / `npm run db:down` | Sobe ou derruba o banco de desenvolvimento |
| `npm run build` | Build de produção do frontend em `dist/master-bareh` |
| `npm test -- --watch=false` | Testes do frontend |
| `npm run lint` | ESLint do frontend (TypeScript, templates e regras de acessibilidade do angular-eslint) |
| `npm --prefix master-bareh-server run lint` | ESLint da API (typescript-eslint) |
| `npm run test:server` | Testes da API (unitários e de integração; exige Docker) |

### Variáveis de ambiente

Documentadas em [`.env.example`](.env.example) (Docker Compose) e [`master-bareh-server/.env.example`](master-bareh-server/.env.example) (API em desenvolvimento). A API valida tudo na inicialização e não sobe com configuração inválida.

| Variável | Padrão | Descrição |
|---|---|---|
| `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD` | porta `5432` | Conexão com o PostgreSQL (obrigatórias) |
| `HOST` / `PORT` | `127.0.0.1` / `3100` | Interface e porta da API |
| `TRUST_PROXY` | `0` | Proxies confiáveis à frente da API (no Compose, `1`) |
| `DATABASE_URL` | | Alternativa às `PG*`, no formato `postgresql://usuario:senha@host:porta/banco` (Render). As `PG*` explícitas têm prioridade |
| `ALLOWED_ORIGINS` | vazio | Domínios de um proxy confiável em outro host que podem enviar escritas (ex.: `master-bareh.netlify.app`), sem `https://`, separados por vírgula |
| `LOG_LEVEL` | `info` | `fatal` a `trace`, ou `silent` |
| `RATE_LIMIT_PER_MINUTE` | `300` | Requisições por IP por minuto |
| `IMAGE_SEARCH` | `on` | `off` desliga a busca de imagem na web |
| `YOUTUBE_API_KEY` | (vazio) | Chave da YouTube Data API v3: importa os cursos das playlists dos canais aprovados e sincroniza a cada 7 dias (ADR 0026). Para sincronizar já: `npm --prefix master-bareh-server run sync:youtube` |
| `SESSION_TTL_HOURS` | `8` | Validade da sessão sem atividade, em horas (1 a 168) |
| `LOGIN_MAX_ATTEMPTS` / `LOGIN_LOCK_MINUTES` | `5` / `15` | Falhas seguidas até bloquear a conta e duração do bloqueio |
| `COOKIE_SECURE` | `true` em produção | Cookie só por HTTPS, com prefixo `__Host-`; em desenvolvimento (HTTP) fica `false` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | | Primeiro administrador, criado pelo `migrate` (senha com 12+ caracteres) |
| `ADMIN_USERNAME` / `ADMIN_NAME` | `admin` / `Administrador` | Nome de usuário (neste projeto, `master-bareh-admin`) e nome do primeiro administrador |
| `PERSONAL_DATA_SECRET` | | Obrigatória na API e no setup: 32+ caracteres aleatórios, chave de e-mail e nome cifrados ([0020](docs/adr/0020-dados-pessoais-cifrados-na-aplicacao.md)). Perder ou trocar torna os dados ilegíveis |
| `DEMO_ACCOUNTS` | `off` | `on` cria e oferece a conta de demonstração do aluno ([0021](docs/adr/0021-conta-de-demonstracao-do-aluno.md)); nunca em produção |
| `DEMO_STUDENT_USERNAME` / `DEMO_STUDENT_PASSWORD` | `aluno-master-bareh` / | Conta de demonstração (senha com 8+ caracteres, exceção só desta conta; sem ela, só o botão entra) |
| `PUBLIC_URL` | | Endereço público do site, sem barra no fim; obrigatório com provedor de login. O retorno é `<PUBLIC_URL>/api/auth/oauth/<provedor>/callback` ([0022](docs/adr/0022-login-com-google-microsoft-e-github.md)) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | | Liga "Continuar com Google" ([como obter](docs/login-social.md)) |
| `MICROSOFT_CLIENT_ID` / `MICROSOFT_CLIENT_SECRET` / `MICROSOFT_TENANT` | / / `consumers` | Liga "Continuar com Microsoft"; `consumers` aceita só contas pessoais (Outlook.com, Hotmail) |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | | Liga "Continuar com GitHub" |

---

## 📡 API REST

Base: `/api` (em desenvolvimento, `http://127.0.0.1:3100/api`).

| Método | Rota | Acesso | Descrição | Sucesso | Erros |
|---|---|---|---|---|---|
| `GET` | `/courses?q=&category=&level=&sort=&page=&pageSize=` | público | Vitrine paginada; `q` busca por texto, `category` (slug) e `level` filtram, `sort` ordena (`relevancia`, `populares`, `avaliacao`, `recentes`, `menor-preco`, `nome`). Responde `{ items, total, page, pageSize }` | `200` | `400` parâmetro fora dos limites |
| `GET` | `/categories` | público | Categorias com ícone e quantidade de cursos | `200` | |
| `GET` | `/enrollments` | logado | Matrículas da pessoa logada, com o curso | `200` | `401` |
| `GET` | `/enrollments/summary` | logado | Painel do aluno: em andamento, concluídos, progresso médio, `continueWith` e 4 recomendações | `200` | `401` |
| `GET` | `/dashboard/admin?days=7\|30\|90` | admin | Painel: `totals`, `inPeriod`, `daily`, `byCategory`, `topCourses`, `recentActivity` (dias no horário de Brasília) | `200` | `400` · `401` · `403` |
| `PUT` | `/enrollments/:courseId` | logado | Matrícula gratuita, idempotente | `201` nova · `200` já existia | `401` · `404` |
| `PATCH` | `/enrollments/:courseId` | logado | `{ progress }` de 0 a 100; 100 conclui | `200` | `400` · `401` · `404` |
| `DELETE` | `/enrollments/:courseId` | logado | Cancela a matrícula | `204` | `401` · `404` |
| `GET` | `/courses/:id` | público | Busca um curso | `200` | `400` id inválido · `404` |
| `POST` | `/courses` | editor, admin | Cria um curso (busca imagem se `imageUrl` for omitida) | `201` + `Location` | `400` · `401` · `403` · `409` código repetido · `413` |
| `PUT` | `/courses/:id` | editor, admin | Atualiza um curso (o `id` sempre vem da URL) | `200` | `400` · `401` · `403` · `404` · `409` |
| `DELETE` | `/courses/:id` | admin | Remove um curso | `204` | `401` · `403` · `404` |
| `GET` | `/auth/options` | público | `{ registration, demo, providers }`: o que a tela de entrada oferece | `200` | |
| `GET` | `/auth/oauth/:provedor/start?returnUrl=` | público | Navegação: leva ao Google, Microsoft ou GitHub (PKCE, `state`, `nonce`) | `302` | `302` para `/login?erro=` |
| `GET` | `/auth/oauth/:provedor/callback` | público | Volta do provedor: abre a sessão e redireciona ao caminho pedido | `302` | `302` para `/login?erro=<motivo>` |
| `POST` | `/auth/login` | público | `{ login, password }`, com `login` igual ao e-mail ou ao nome de usuário; devolve o usuário e grava o cookie de sessão | `200` | `400` · `401` · `429` |
| `POST` | `/auth/register` | público | `{ name, username, email, password }`; cria um aluno e já entra | `201` | `400` · `409` e-mail ou usuário em uso · `429` |
| `POST` | `/auth/demo` | público | Entra na conta de demonstração, sem senha (com `DEMO_ACCOUNTS=on`) | `200` | `404` · `429` |
| `POST` | `/auth/logout` | público | Encerra a sessão e apaga o cookie | `204` | |
| `GET` | `/auth/me` | logado | Usuário da sessão atual | `200` | `401` |
| `GET` | `/users` | admin | Lista os usuários | `200` | `401` · `403` |
| `POST` | `/users` | admin | `{ name, username, email, password, role }` com `role` igual a `admin`, `editor` ou `student` | `201` | `400` · `409` e-mail ou usuário repetido |
| `PATCH` | `/users/:id` | admin | Qualquer combinação de `{ role, active, password }` | `200` | `400` · `404` · `409` alterar o próprio acesso, ou perfil e senha da conta demo |
| `GET` | `/health/live` | público | O processo responde | `200` | |
| `GET` | `/health/ready` | público | O banco também responde | `200` | `503` + `Retry-After` |

`401` significa sem login (ou sessão vencida); `403`, perfil sem permissão ou `Origin` de outro site. O login responde sempre a mesma mensagem genérica para conta inexistente, senha errada, conta bloqueada ou desativada. Toda resposta traz `X-Request-Id`, o mesmo registrado nos logs do Nginx e da API.

### Listagem e busca

| Parâmetro | Padrão | Regras |
|---|---|---|
| `q` | vazio (todos) | Até 200 caracteres. Só letras e números contam como termo (até 8); pontuação e operadores são ignorados. Todos os termos precisam aparecer |
| `page` | `1` | Inteiro a partir de 1 |
| `pageSize` | `12` | Inteiro de 1 a 50 |
| `category` | todas | Slug da categoria (ex.: `dados`); inexistente devolve lista vazia |
| `level` | todos | `iniciante`, `intermediario`, `avancado` ou `todos` |
| `sort` | relevância com `q`; populares sem `q` | `relevancia`, `populares`, `avaliacao`, `recentes`, `menor-preco` ou `nome` |

Com `q`, a relevância pesa mais nome e código que a descrição ([ADR 0016](docs/adr/0016-busca-textual-no-postgresql.md)). "Populares" ordena por alunos matriculados e depois pela avaliação; o desempate final é nome e id ([ADR 0023](docs/adr/0023-vitrine-de-cursos-e-matricula-gratuita.md)).

### Modelo de curso

| Campo | Tipo | Obrigatório | Regras |
|---|---|:---:|---|
| `id` | number | | Gerado pelo banco; um `id` no corpo é ignorado |
| `name` | string | ✅ | 1 a 120 caracteres |
| `description` | string | ✅ | 1 a 2000 caracteres |
| `price` | number | ✅ | 0 a 100000 |
| `rating` | number | ✅ | 0 a 5 |
| `duration` | number \| null | | Minutos, inteiro de 0 a 100000 |
| `code` | string \| null | | Até 20 caracteres (letras, números e `-`), único sem diferenciar maiúsculas |
| `releaseDate` | string \| null | | Data ISO `AAAA-MM-DD` |
| `imageUrl` | string | | `/assets/...` ou `https://...`, até 300 caracteres |

Campos fora dessa lista são descartados. Campo opcional enviado como `""` é tratado como ausente.

### Exemplo

```bash
# Login: o cookie de sessão fica em cookies.txt (-c grava, -b envia)
curl -c cookies.txt -X POST http://127.0.0.1:3100/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"login":"master-bareh-admin","password":"<ADMIN_PASSWORD do .env>"}'

curl -b cookies.txt -X POST http://127.0.0.1:3100/api/courses \
  -H "Content-Type: application/json" \
  -d '{"name":"Python para Iniciantes","description":"Fundamentos de Python","price":29.9,"rating":5}'
```

```json
{
  "id": 6,
  "name": "Python para Iniciantes",
  "description": "Fundamentos de Python",
  "price": 29.9,
  "rating": 5,
  "duration": null,
  "code": null,
  "releaseDate": null,
  "imageUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c3/Python-logo-notext.svg/250px-Python-logo-notext.svg.png"
}
```

Erros de validação retornam a lista de problemas; os demais, uma mensagem genérica:

```json
{ "errors": ["Campo \"description\": ...", "Campo \"price\": ..."] }
{ "error": "Curso 99 não encontrado." }
```

---

## 🖼 Imagem automática no cadastro

Quando um curso é criado sem `imageUrl`, a API ([`wikipedia-image-finder.ts`](master-bareh-server/src/modules/courses/infrastructure/wikipedia-image-finder.ts)) consulta a Wikipedia em português e em inglês:

1. **Termos tentados em ordem:** nome completo, depois a tecnologia principal (antes do `:`), depois a primeira palavra.
   *"Angular: Signals"* tenta `Angular Signals` e depois `Angular`. Palavras genéricas de nome de curso (*introdução, curso, fundamentos, iniciantes, de, ao*…) são ignoradas: *"Introdução ao Python"* vira `Python`.
2. **Filtro de relevância:** o título do artigo precisa ser o *assunto* do curso. *"Spring Boot"* é aceito para *"Java Spring Boot"*; *"Monty Python"* e *"Python (gênero)"* (a cobra) são descartados para *"Python"*.
3. **Prioridade para tecnologia:** desambiguações como *"(programming language)"* ou *"(software)"* vencem.
4. **Fallback seguro:** sem resultado relevante, sem internet ou com a Wikipedia indisponível, o curso é salvo com [`default-course.svg`](src/assets/images/default-course.svg). O cadastro **nunca falha** por causa da imagem.

A busca inteira tem **até 2 segundos**; esgotado o tempo, vale o fallback, e o cadastro responde em menos de 3 s ([ADR 0017](docs/adr/0017-limite-de-3-segundos-por-resposta.md)). Só imagens **HTTPS da Wikimedia** são aceitas, as consultas têm cache, e o cliente se identifica via `User-Agent`, conforme a [política da Wikimedia](https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits). Para trocar o provedor (ex.: Pexels), basta outro adaptador da porta `ImageFinder`.

---

## 🗄 Dados

PostgreSQL 18, com o schema versionado em migrations Kysely em [`master-bareh-server/src/shared/db/migrations/`](master-bareh-server/src/shared/db/migrations/). Cada migration tem `up` e `down`, e a suíte de integração executa a reversão.

| Tabela | Função | Restrições e índices |
|---|---|---|
| `users` | Usuários e perfis (`admin`, `editor`) | e-mail `citext` único; `failed_attempts` não negativo; `updated_at` mantido por trigger; trigger recusa `DELETE` (usuários são desativados) |
| `sessions` | Sessões, guardando só o SHA-256 do token | chave pelo hash; índices em `user_id` (revogação) e `expires_at` (limpeza) |
| `courses` | Cursos | `CHECK` com os limites do modelo; código único sem diferenciar maiúsculas (índice parcial); `search_vector` gerado com índice GIN para a busca textual |
| `audit_log` | Auditoria, somente inserção | índices em `(entity, entity_id)` e `at`; trigger recusa `UPDATE` e `DELETE` |

| Nº | Mudança |
|---|---|
| 0001 | Extensões `citext` e `pg_trgm`; função `set_updated_at` |
| 0002 | Tabelas `users` e `sessions` |
| 0003 | Tabela `courses` |
| 0004 | Tabela `audit_log`, somente inserção |
| 0005 | Cursos de exemplo |
| 0006 | Remove o índice trigram de `courses`, sem uso: a busca por nome é feita no navegador |
| 0007 | Trigger que recusa `DELETE` em `users`: a autoria depende de o usuário continuar existindo |
| 0008 | Busca textual: extensão `unaccent`, configurações `mb_portugues` (radical) e `mb_simples` (prefixo), coluna gerada `search_vector` e índice GIN |

O schema está na 3ª forma normal: cada fato fica em uma tabela só, e `courses` guarda apenas o id do autor, não seus dados. O `search_vector` é derivado, mas mantido pelo próprio banco (coluna gerada), então não há como ficar inconsistente. O `changes` da auditoria guarda um retrato histórico, não um dado a manter atualizado.

---

## 🔒 Segurança

Controles mapeados para o [OWASP Top 10:2025](https://owasp.org/Top10/2025/) e a [CWE](https://cwe.mitre.org).

| Controle | Implementação | Referência |
|---|---|---|
| **Controle de acesso** | Leitura pública; escrita exige sessão; exclusão e usuários só para admin; regras centralizadas em `permissions` e verificadas na API (o frontend só esconde botões) | A01 Broken Access Control · CWE-285, CWE-862 |
| **Dados pessoais** | E-mail e nome cifrados com AES-256-GCM (chaves por HKDF de `PERSONAL_DATA_SECRET`); e-mail localizado por índice cego HMAC-SHA-256; auditoria sem dado pessoal | A04 Cryptographic Failures · CWE-311, CWE-312 · LGPD art. 46 |
| **Login com provedores** | Código de autorização com PKCE S256, `state` e `nonce` num cookie `HttpOnly` de uso único; troca do código só no servidor; `iss`, `aud`, `exp` e `nonce` do `id_token` conferidos; só e-mail verificado; contas da equipe ficam de fora; nenhum token do provedor guardado | A07 · CWE-352, CWE-345, CWE-287 · RFC 9700 |
| **Cadastro** | Perfil sempre aluno, qualquer que seja o corpo; validação com whitelist; 10 cadastros por IP por hora | A01 · CWE-269, CWE-915 |
| **Autenticação** | Senha com scrypt (12+ caracteres; só a conta demo aceita 8), mensagem genérica e hash calculado mesmo para conta inexistente, bloqueio após 5 falhas, 20 tentativas por IP a cada 15 min | A07 Authentication Failures · CWE-204, CWE-307, CWE-916 |
| **Sessão** | Token de 256 bits em cookie `HttpOnly`, `SameSite=Strict`, `Secure` com `__Host-`; só o SHA-256 no banco; revogada em logout, desativação e troca de senha | A07 · CWE-384, CWE-613, CWE-1004 |
| **CSRF** | `SameSite=Strict`, corpo só JSON e `Origin` de outro host recusado em métodos de escrita | A01 · CWE-352 |
| **Redirecionamento após login** | `returnUrl` aceita só caminho interno | A01 · CWE-601 |
| **Validação de entrada** | Schemas Zod com lista de campos permitidos; restrições repetidas no banco | A05 Injection · CWE-20, CWE-915, CWE-1321 |
| **SQL parametrizado** | Kysely gera consultas com parâmetros; sem concatenação de SQL | A05 · CWE-89 |
| **Menor privilégio no banco** | API sem permissão de DDL; banco e API em rede interna sem portas publicadas | A01 Broken Access Control · CWE-250 |
| **HTTPS e cabeçalhos** | HSTS, CSP restritiva, `nosniff`, `frame-ancestors 'none'`; Helmet na API; `X-Powered-By` removido | A02 Security Misconfiguration · CWE-319, CWE-1021 |
| **Rate limiting** | 300 req/min por IP, com o IP real vindo do Nginx (`TRUST_PROXY=1`) | CWE-770 |
| **Limite de payload** | Corpo JSON até 10 KB (`413` acima disso) | CWE-400 |
| **Erros sem vazamento** | Respostas genéricas, sem stack trace; detalhes só no log | A10 Mishandling of Exceptional Conditions · CWE-209 |
| **URLs de imagem** | Apenas `/assets/` ou `https://`; `javascript:` e `data:` rejeitados | CWE-79 |
| **Segredos** | Somente em variáveis de ambiente; `.env` fora do Git; `.env.example` versionado | A04 Cryptographic Failures · CWE-798 |
| **Containers** | Imagens multi-stage, usuário não root, sistema de arquivos somente leitura, `cap_drop: ALL`, `no-new-privileges` | CWE-250 |
| **Trilha de auditoria** | `audit_log` somente inserção (trigger): autor, alterações e `X-Request-Id` de cada criação, edição e exclusão de cursos e usuários, na mesma transação; nunca senha, hash ou token | A09 Logging and Alerting Failures |
| **Dependências** | `npm audit --omit=dev` da API: 0 vulnerabilidades; alertas restantes só em ferramentas de desenvolvimento (ver [Limitações](#️-limitações-conhecidas)) | A03 Software Supply Chain Failures |

Para reportar uma vulnerabilidade, veja [SECURITY.md](SECURITY.md).

---

## 🧪 Testes

🧭 Comandos do dia a dia, arquitetura e armadilhas conhecidas: **[Guia de desenvolvimento](docs/desenvolvimento.md)**.

```bash
npm test -- --watch=false   # Frontend: 123 testes (Vitest + jsdom)
npm run test:server         # API: 182 unitários + 102 de integração (PostgreSQL via Testcontainers)
npm run arch                 # API: dependências entre camadas e módulos (dependency-cruiser)
bash scripts/smoke-test.sh  # 38 verificações na API em execução, com login (Git Bash, Linux ou macOS)

# Um arquivo só (a partir de master-bareh-server/):
npx vitest run test/unit/auth-service.test.ts
# Smoke test pela pilha Docker em HTTPS (certificado autoassinado):
API_URL=https://localhost/api/courses INSECURE=1 bash scripts/smoke-test.sh
```

📋 Para uma validação guiada, siga o **[Roteiro de testes no Git Bash](docs/ROTEIRO-DE-TESTES.md)**.

| Suíte | O que cobre |
|---|---|
| **Frontend** | `AppComponent` com o `AppModule` real · vitrine (filtros na URL, cartões, resposta antiga da API) · página do curso e matrícula · Meus cursos · gestão de cursos por perfil · formulário · navbar por perfil · `AuthService` · guards e `returnUrl` seguro · interceptor · entrada (usuário ou e-mail, mostrar senha, Caps Lock, demo, provedores) · cadastro · usuários · painéis e gráficos (teclado, tabela) · glossário |
| **API, unitários** | Schemas, `CourseService` e regras da vitrine, `AuthService` (login por usuário ou e-mail, mensagem genérica, bloqueio, sessão, demo), `UserService` (admin inicial, cadastro de aluno, conta demo, `reset-admin`), login externo (PKCE, `state`, `nonce`, e-mail verificado), adaptadores Google/Microsoft/GitHub, criptografia de dados pessoais, matrículas e painéis, permissões, scrypt, busca de imagem |
| **API, integração** | CRUD contra PostgreSQL real, cadastro e dados cifrados no banco, conta demo, fluxo OAuth completo com provedor simulado, vitrine e matrículas, painéis, atributos do cookie, token só em hash, bloqueio da conta, permissões por perfil, autoria e `audit_log`, CSRF por `Origin`, restrições do banco, migrations para cima e para baixo |

---

## 🩺 Operação

| Tema | Como funciona |
|---|---|
| **Logs** | JSON no stdout (`docker compose logs api`), com `X-Request-Id` para correlacionar Nginx e API. Registram método, URL e status; não registram corpo de requisição nem dados pessoais. Retenção definida pelo driver de log do Docker na VPS. |
| **Saúde** | `/api/health/live` e `/api/health/ready`; o Compose só libera o Nginx depois que a API está saudável. |
| **Backup** | `docker compose exec db pg_dump -U <POSTGRES_USER> <POSTGRES_DB> > backup.sql` |
| **Rollback de schema** | `docker compose run --rm migrate node dist/cli/setup.js down` desfaz a última migration. |
| **Atualização** | `git pull && docker compose up -d --build --wait`; as migrations pendentes rodam antes da API subir. |
| **LGPD** | Dados pessoais: nome e e-mail dos usuários, cifrados no banco (o `audit_log` guarda só nome de usuário e perfil), e hash de senha. Os logs mascaram `email`, `password` e cookies. Usuários são desativados, não excluídos, para manter a autoria; a base legal e o prazo de retenção devem ser definidos pelo controlador dos dados. |
| **Senha esquecida** | Não há recuperação por e-mail: o administrador redefine a senha em **Usuários**, o que também desbloqueia a conta. |

### Solução de problemas

<details>
<summary><b>Homologação: a vitrine abre com cartões vazios ou sem categorias</b></summary>

O front no Netlify foi atualizado, mas a API no Render continua numa versão anterior: um deploy do Render falhou e ele manteve a última versão que funcionava. Para confirmar, abra `https://master-bareh.netlify.app/api/auth/options`: 404 indica a API antiga. No painel do Render, serviço `master-bareh`, veja **Events** e os **Logs** do deploy com falha; a linha `Configuração inválida nas variáveis de ambiente` diz qual falta. As mais comuns: `PERSONAL_DATA_SECRET` (sincronize o Blueprint, que a gera sozinho, ou informe 32+ caracteres aleatórios e nunca mais troque) e `DEMO_STUDENT_PASSWORD` (sem ela, desde a etapa dos painéis, o setup só avisa e não cria a conta demo). Depois, **Manual Deploy > Deploy latest commit**.
</details>

<details>
<summary><b>A lista abre vazia</b></summary>

A API não está rodando ou o banco não subiu. Confira `npm run db:up`, depois `npm run server`, e abra http://127.0.0.1:3100/api/health/ready.
</details>

<details>
<summary><b><code>ports are not available: ... 5432</code> no <code>npm run db:up</code></b></summary>

Já existe um PostgreSQL instalado na máquina. Use `DEV_DB_PORT=5433` no `.env` da raiz e `PGPORT=5433` em `master-bareh-server/.env`.
</details>

<details>
<summary><b>Erro <code>EADDRINUSE</code> / porta já em uso</b></summary>

Algum processo antigo ocupa a porta. No PowerShell (troque `4200` por `3100` se for a API):

```powershell
Get-NetTCPConnection -LocalPort 4200 | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```
</details>

<details>
<summary><b><code>npm install</code> falha com <code>Cannot read properties of null (reading 'edgesOut')</code></b></summary>

Bug do npm 10 ao resolver os *peer deps* opcionais do Vitest quando o `package-lock.json` é gerado do zero. Use `npm ci` (com o lockfile do repositório) ou gere o lockfile com `npx npm@11 install`.
</details>

---

## ⚠️ Limitações conhecidas

- **Sem segundo fator (MFA) e sem recuperação de senha por e-mail:** quem esquece a senha depende do administrador.
- **Limite de login por IP em memória:** com mais de uma instância da API, cada uma conta separadamente; o bloqueio por conta, que fica no banco, continua valendo.
- **Sessões vencidas** são apagadas a cada login, não por rotina agendada.
- **Versões forçadas em dependência de teste da API:** o `@testcontainers/postgresql`, usado só nos testes de integração, puxa pelo `archiver` versões vulneráveis de `glob` e `minimatch`. O `master-bareh-server/package.json` força versões corrigidas com `overrides` (`glob` 15 e `minimatch` 11), acima das que o `archiver` declara. O `npm audit` dá 0 no frontend e na API. Remover os `overrides` quando o Testcontainers publicar versão com as dependências corrigidas.
- **Chaves estrangeiras sem índice:** `courses.created_by`, `courses.updated_by` e `audit_log.actor_id` não têm índice. Não há impacto, porque nenhuma consulta filtra por essas colunas e o banco recusa `DELETE` em `users` (migration 0007); revisar se uma tela passar a filtrar por autor.
- **Auditoria feita pela aplicação:** o `audit_log` é gravado pela API, na mesma transação da alteração ([ADR 0015](docs/adr/0015-auditoria-na-aplicacao-na-mesma-transacao.md)). Alterações feitas direto no banco, fora da API, não ficam registradas.
- **Desempenho medido só em sequência e com poucos dados:** ver [Premissas de capacidade](#premissas-de-capacidade). Falta teste de carga com usuários simultâneos.
- **Imagem padrão quando a Wikipedia demora:** a busca de imagem tem até 2 s; nomes que levariam mais ficam com a imagem padrão, que pode ser trocada na edição.
- **Imagens genéricas:** nomes fora de tecnologia (ex.: *"Culinária Italiana"*) podem receber a imagem do artigo geral do tema.

---

## 🧭 Como este projeto é construído

- **Decisões:** [`docs/adr/`](docs/adr/README.md). Cada decisão tem um arquivo próprio. ADRs aceitas não são reescritas: uma nova substitui a antiga, com referência cruzada.
- **Camadas:** `domain` (regras, sem dependências externas), `application` (casos de uso e portas), `infrastructure` (adaptadores) e `http` (rotas). Veja a [ADR 0002](docs/adr/0002-monolito-modular-hexagonal-com-postgresql.md).
- **Comunicação entre módulos:** por parâmetro ou porta, nunca por import direto ([ADR 0012](docs/adr/0012-modulos-sem-dependencia-direta.md)).
- **Especificações:** [`openspec/specs/`](openspec/specs/) descreve, por capacidade, como o sistema funciona hoje. Mudanças de comportamento devem atualizar a especificação correspondente.
- **Antes de integrar uma mudança:** em `master-bareh-server/`, rode `npm run lint`, `npm run typecheck`, `npm run test:unit`, `npm run test:integration` e `npm run arch`. Na raiz, rode `npm run lint`, `npm test -- --watch=false` e `npm run build`.

---

## 🤝 Contribuindo

1. Crie uma branch a partir da `main`: `git checkout -b feat/minha-melhoria`
2. Garanta que tudo passa:
   ```bash
   npm run lint && npm --prefix master-bareh-server run lint && npm test -- --watch=false && npm run test:server && npm run build
   ```
3. Use [Conventional Commits](https://www.conventionalcommits.org/pt-br/) (`feat:`, `fix:`, `chore:`, `docs:`)
4. Abra um Pull Request descrevendo o que mudou e como testar

---

## 👤 Autor

**João Marcos Aires Duarte** · [@JotaMarcos](https://github.com/JotaMarcos)

Projeto desenvolvido como estudo prático de Angular: componentes, módulos, rotas, formulários, pipes, serviços HTTP e integração com uma API REST, evoluído para uma implantação de produção com PostgreSQL e Docker.
