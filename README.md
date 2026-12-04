<div align="center">

# Master Bareh

**Plataforma de cursos online com vitrine pública, contas de aluno, matrícula gratuita com progresso e painéis de acompanhamento.**
Frontend em Angular 22, API REST em Node.js e TypeScript sobre PostgreSQL 18, implantação com Docker Compose e Nginx com HTTPS.

[![Angular](https://img.shields.io/badge/Angular-22.3-DD0031?logo=angular&logoColor=white)](https://angular.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0_|_5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Node.js](https://img.shields.io/badge/Node.js-22.22%2B%20%7C%2024.15%2B-5FA04E?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-5.3-000000?logo=express&logoColor=white)](https://expressjs.com)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Docker](https://img.shields.io/badge/Docker_Compose-2496ED?logo=docker&logoColor=white)](https://docs.docker.com/compose/)
[![Vitest](https://img.shields.io/badge/tested_with-Vitest_4-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev)
[![WCAG 2.2 AA](https://img.shields.io/badge/WCAG-2.2_AA-005A9C)](docs/design-system.md#auditoria)

**[Demonstração](https://master-bareh.netlify.app)** ·
[Funcionalidades](#funcionalidades) ·
[Arquitetura](#arquitetura) ·
[Como executar](#como-executar) ·
[API](#api-rest) ·
[Segurança](#segurança) ·
[Testes](#testes) ·
[Operação](#operação) ·
[Uso em aula](#uso-em-aula)

</div>

---

## Visão geral

O Master Bareh reúne em um só lugar cursos gratuitos e completos, com crédito aos autores, e oferece ao aluno uma experiência de acompanhamento: matrícula, progresso, conclusão e sugestões. A equipe gerencia o catálogo e os usuários; o administrador acompanha indicadores em um painel próprio.

| Destaque | Detalhe |
|---|---|
| **Catálogo** | Mais de 1.200 cursos importados de playlists públicas de canais brasileiros no YouTube, em 8 categorias (medição de 2026-12-04, homologação) |
| **Contas** | Cadastro próprio do aluno, entrada por e-mail ou nome de usuário e login com Google, Microsoft ou GitHub |
| **Acessibilidade** | WCAG 2.2 AA verificada com axe-core, temas claro, escuro e do dispositivo, quatro paletas de destaque |
| **Privacidade** | E-mail e nome cifrados no banco (AES-256-GCM); senhas apenas como hash scrypt |
| **Qualidade** | 125 testes no frontend, 187 unitários e 103 de integração na API, regras de arquitetura verificadas no build |

### Problema atendido

Há muito conteúdo gratuito e de qualidade em português, mas espalhado: quem está começando não sabe por onde ir, não acompanha o próprio avanço e perde de vista quem produziu o material. O Master Bareh organiza esse conteúdo por área e nível, credita o autor, registra a matrícula e o progresso de cada aluno e oferece à equipe um painel para saber o que está sendo procurado e concluído. Tudo pensado para pessoas com qualquer nível de familiaridade com tecnologia, no celular ou no computador.

> A demonstração roda no plano gratuito do Render: depois de 15 minutos sem acesso, a primeira resposta pode levar cerca de 1 minuto. O botão **Experimentar como aluno**, na tela de entrada, abre uma conta de demonstração sem cadastro.

## Telas

| Lista de cursos | Cadastro de curso |
|:---:|:---:|
| ![Lista de cursos com imagem, preço, código, data e avaliação](docs/lista-de-cursos.png) | ![Formulário de cadastro com aviso de busca automática de imagem](docs/cadastro-de-curso.png) |

---

## Funcionalidades

### Para o aluno

- **Vitrine de cursos:** cartões com capa, categoria, instrutor, avaliação, alunos, duração, nível e preço; busca textual, 8 categorias, filtro por nível e ordenação (populares, avaliação, recentes, menor preço, nome). Os filtros ficam na URL, prontos para compartilhar.
- **Busca no servidor** por nome, código e descrição, sem diferenciar acentos, pelo começo das palavras e pelo radical (*"cursos"* encontra *"curso"*), ordenada por relevância.
- **Cursos do YouTube:** cada playlist vira um curso gratuito com a lista de aulas, player incorporado (`youtube-nocookie`) e crédito com link para o canal do autor ([ADR 0026](docs/adr/0026-catalogo-a-partir-de-playlists-do-youtube.md)).
- **Matrícula gratuita** na página do curso e **Meus cursos**, com progresso, conclusão e cancelamento ([ADR 0023](docs/adr/0023-vitrine-de-cursos-e-matricula-gratuita.md)).
- **Painel do aluno:** cursos em andamento, progresso médio, "continue de onde parou" e sugestões ([ADR 0024](docs/adr/0024-paineis-do-administrador-e-do-aluno.md)).
- **Conta própria:** cadastro com qualquer e-mail, entrada por e-mail ou nome de usuário, ou com um clique por Google, Microsoft (Outlook) ou GitHub ([passo a passo](docs/login-social.md)).
- **Aparência:** modo claro, escuro ou conforme o dispositivo e paletas Índigo, Verde-azulado, Âmbar e Alto contraste, guardados no navegador ([ADR 0027](docs/adr/0027-temas-claro-escuro-do-dispositivo-e-personalizado.md)).
- **Ajuda para iniciantes:** glossário com busca (`/glossario`) que explica em linguagem simples os termos do site e de tecnologia.

### Para a equipe

- **Gestão de cursos** (editor e administrador): cadastro com validação, categoria, nível, instrutor e subtítulo; edição e exclusão (cursos do YouTube são somente leitura).
- **Imagem automática:** ao cadastrar sem imagem, a API busca na Wikipedia uma imagem do assunto do curso. Detalhes em [Imagem automática](#imagem-automática-no-cadastro).
- **Usuários** (administrador): criar, mudar perfil, desativar e redefinir senha. Desativar ou trocar a senha encerra as sessões abertas na hora.
- **Painel do administrador** (7, 30 ou 90 dias): alunos, matrículas, taxa de conclusão, gráfico diário interativo (mouse, toque e teclado), matrículas por categoria, cursos mais procurados e atividade recente.
- **Auditoria:** toda criação, edição e exclusão fica registrada com autor, alterações e id da requisição.

### Transversais

- **Acessibilidade:** link "Pular para o conteúdo", rótulo em todo campo, erros associados ao campo, resultados anunciados ao leitor de tela e foco visível. axe-core sem violações em 11 telas, nos temas claro e escuro, sem rolagem horizontal em 320 px ([auditoria](docs/design-system.md#auditoria)).
- **Layout responsivo**, mobile-first, com menu colapsável em telas pequenas.
- **Conta de demonstração** em homologação, sem cadastro ([ADR 0021](docs/adr/0021-conta-de-demonstracao-do-aluno.md)).

---

## Tecnologias

### Frontend

| Tecnologia | Versão | Uso |
|---|---|---|
| [Angular](https://angular.dev) | 22.3 | SPA com NgModules, Router, Forms, HttpClient e signals |
| [TypeScript](https://www.typescriptlang.org) | 6.0 | Linguagem, com `strict` e `strictTemplates` |
| [RxJS](https://rxjs.dev) | 7.8 | Chamadas HTTP reativas |
| [Bootstrap](https://getbootstrap.com) | 5.3 | Layout e componentes, sob os tokens `--mb-*` do [design system](docs/design-system.md) |
| [Font Awesome Free](https://fontawesome.com) | 7.3 | Ícones |
| [Angular CLI / `@angular/build`](https://angular.dev/tools/cli) | 22.3 | Build com esbuild e servidor de desenvolvimento com proxy para `/api` |

### Backend

| Tecnologia | Versão | Uso |
|---|---|---|
| [Node.js](https://nodejs.org) | 22.22+ / 24.15+ | Runtime (a imagem Docker usa Node 24 LTS) |
| [Express](https://expressjs.com) | 5.3 | Camada HTTP |
| [PostgreSQL](https://www.postgresql.org) | 18 | Banco de dados, com busca textual nativa |
| [Kysely](https://kysely.dev) | 0.29 | Query builder tipado e migrations versionadas |
| [Zod](https://zod.dev) | 4 | Validação da entrada HTTP e das variáveis de ambiente |
| [Pino](https://getpino.io) | 10 | Logs estruturados em JSON, com id de requisição |
| [Helmet](https://helmetjs.github.io) | 8.3 | Cabeçalhos HTTP de segurança |
| [express-rate-limit](https://github.com/express-rate-limit/express-rate-limit) | 8.7 | Limite de requisições por IP |

### Integrações

| Serviço | Uso |
|---|---|
| [YouTube Data API v3](https://developers.google.com/youtube/v3) | Importação e atualização semanal do catálogo a partir de playlists públicas |
| [Wikipedia API](https://www.mediawiki.org/wiki/API:Main_page) | Imagem automática de cursos cadastrados pela equipe, sem chave |
| Google, Microsoft e GitHub | Login com OAuth 2.0 e PKCE |

### Infraestrutura e qualidade

| Tecnologia | Uso |
|---|---|
| [Docker Compose](https://docs.docker.com/compose/) | Banco, migrations, API e Nginx com um comando |
| [Nginx (unprivileged)](https://hub.docker.com/r/nginxinc/nginx-unprivileged) | HTTPS, cabeçalhos de segurança, arquivos do SPA e proxy para a API |
| [Vitest](https://vitest.dev) | Testes do frontend (jsdom) e da API |
| [Testcontainers](https://testcontainers.com) | Testes de integração contra um PostgreSQL 18 real |
| [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) | Regras de camadas e de módulos da API |
| Netlify e Render | Homologação, configurada por [`netlify.toml`](netlify.toml) e [`render.yaml`](render.yaml) |

> **Versões do Node e do TypeScript:** o frontend exige Node `^22.22.3 || ^24.15.0 || >=26.0.0` e TypeScript 6.0; a API usa TypeScript 5.9 ([ADR 0014](docs/adr/0014-angular-22-no-frontend.md)).

---

## Arquitetura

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

    API -- HTTPS --> WP[(Wikipedia)]
    API -- HTTPS --> YT[(YouTube Data API)]
    API -- HTTPS --> ID[(Google · Microsoft · GitHub)]
```

O frontend sempre chama `/api` na mesma origem: Nginx no Compose, proxy do `ng serve` no desenvolvimento e proxy do Netlify na homologação. Isso permite o cookie de sessão `SameSite=Strict` e dispensa CORS ([ADR 0010](docs/adr/0010-front-e-api-na-mesma-origem.md)).

### Backend: monólito modular hexagonal

```text
master-bareh-server/src/
├── config/env.ts            # Variáveis de ambiente validadas com Zod (falha rápida)
├── modules/
│   ├── auth/                # Login, sessão, perfis, usuários, cadastro e provedores externos
│   ├── courses/             # Catálogo, categorias, vitrine, matrículas e sincronização do YouTube
│   ├── reports/             # Painel do administrador (somente leitura, SQL agregado)
│   └── health/              # /api/health/live e /api/health/ready
│       └── (cada módulo)    # domain · application (casos de uso e portas) · infrastructure · http
├── shared/
│   ├── crypto/              # Cifra de dados pessoais (AES-256-GCM, HKDF, HMAC)
│   ├── db/                  # Conexão, schema tipado e migrations 0001 a 0013
│   └── http/                # Validação e tratamento central de erros
├── cli/                     # setup (migrations, admin inicial), start, sync-youtube
├── app.ts                   # Composição raiz: segurança, sessão, rotas e adaptadores
└── main.ts                  # Ponto de entrada, agendador do catálogo e encerramento gracioso
```

Os módulos não se importam entre si: autorização e identidade chegam por parâmetro, e `npm run arch` falha se isso regredir ([ADR 0012](docs/adr/0012-modulos-sem-dependencia-direta.md)).

### Decisões

Cada decisão tem contexto, alternativas e consequências registrados em [`docs/adr/`](docs/adr/README.md). Principais:

| Decisão | Motivo |
|---|---|
| Monólito modular com portas e adaptadores ([0002](docs/adr/0002-monolito-modular-hexagonal-com-postgresql.md)) | O porte não justifica serviços separados; o domínio é testado com dublês, sem banco |
| Sessão no servidor com cookie, em vez de JWT ([0003](docs/adr/0003-sessao-no-servidor-com-cookie.md)) | Logout, desativação e troca de senha cortam o acesso na hora; o token não fica acessível ao JavaScript |
| Senha com scrypt nativo ([0004](docs/adr/0004-hash-de-senha-com-scrypt.md)) | Recomendado pela OWASP e sem dependência compilada, o que mantém a imagem portável |
| PostgreSQL com dois usuários | O dono do schema só roda migrations; a API tem apenas `SELECT`, `INSERT`, `UPDATE` e `DELETE` |
| Auditoria na aplicação, na mesma transação ([0015](docs/adr/0015-auditoria-na-aplicacao-na-mesma-transacao.md)) | Nenhuma alteração feita pela API fica sem registro, sem fila a operar |
| Dados pessoais cifrados na aplicação ([0020](docs/adr/0020-dados-pessoais-cifrados-na-aplicacao.md)) | Um vazamento do banco não expõe e-mails e nomes; login por índice cego HMAC |
| Limite de 3 s por resposta ([0017](docs/adr/0017-limite-de-3-segundos-por-resposta.md)) | Requisito do negócio; toda chamada externa tem orçamento de tempo |
| Catálogo a partir de playlists do YouTube ([0026](docs/adr/0026-catalogo-a-partir-de-playlists-do-youtube.md)) | Conteúdo gratuito e completo, com crédito ao autor e respeito às políticas da plataforma |
| Containers somente leitura, sem capabilities e sem root ([0008](docs/adr/0008-implantacao-vps-com-docker-compose-e-nginx.md)) | Reduz o impacto de uma eventual invasão |

### Premissas de capacidade

Porte pequeno: até 100 usuários simultâneos e disponibilidade de 99,5% em uma única VPS (metas de projeto, ainda sem teste de carga concorrente). Requisito do negócio: **nenhuma resposta acima de 3 s** ([ADR 0017](docs/adr/0017-limite-de-3-segundos-por-resposta.md)).

**Medição de latência** (2026-12-02, máquina de desenvolvimento, API local, PostgreSQL 18 no Docker, 5 cursos, requisições em sequência):

| Rota | n | p50 | p95 | máx. |
|---|---:|---:|---:|---:|
| `GET /courses` (1ª página) | 200 | 2,1 ms | 3,6 ms | 6,6 ms |
| `GET /courses?q=angul` (busca textual) | 200 | 1,9 ms | 3,2 ms | 3,8 ms |
| `GET /courses?q=modulo recursos` | 200 | 1,8 ms | 3,4 ms | 4,7 ms |
| `GET /courses/1` | 200 | 1,4 ms | 2,2 ms | 3,0 ms |
| `POST /courses` com `imageUrl` | 20 | 8,8 ms | 11,4 ms | 16,8 ms |
| `POST /courses` sem `imageUrl` (Wikipedia real) | 10 | 1307 ms | 1604 ms | 1604 ms |

Todas abaixo de 3 s. O catálogo agora tem mais de 1.200 cursos: a medição precisa ser repetida com esse volume e com concorrência antes de publicar números de capacidade.

---

## Como executar

### Pré-requisitos

- **Docker** com Compose v2 (Docker Desktop no Windows ou macOS)
- **Node.js** `22.22+` ou `24.15+` e **npm** `10+` (somente para desenvolvimento)
- **Git**

### Opção A: tudo no Docker (produção ou demonstração local)

```bash
git clone https://github.com/JotaMarcos/master-bareh.git
cd master-bareh
cp .env.example .env        # troque todos os valores marcados com "troque"
docker compose up -d --build --wait
```

Acesse **https://localhost**. No primeiro start, o Nginx gera um certificado autoassinado e o navegador exibe um aviso; na VPS, monte o certificado real (por exemplo, Let's Encrypt) no volume `certs`. Para encerrar: `docker compose down` (os dados ficam no volume `db-data`).

> Se as portas 80 e 443 estiverem ocupadas, defina `HTTP_PORT` e `HTTPS_PORT` no `.env`.

**Primeiro acesso:** o serviço `migrate` cria o administrador com `ADMIN_EMAIL`, `ADMIN_USERNAME` e `ADMIN_PASSWORD` do `.env`, apenas se ele ainda não existir. Entre com o nome de usuário ou o e-mail e crie os editores em **Usuários**. Para redefinir a senha do administrador inicial para o `ADMIN_PASSWORD` atual:

```bash
docker compose run --rm migrate node dist/cli/setup.js reset-admin
```

### Opção B: desenvolvimento (API e Angular fora do Docker)

```bash
npm ci
npm --prefix master-bareh-server ci
cp .env.example .env
cp master-bareh-server/.env.example master-bareh-server/.env   # mesmo PERSONAL_DATA_SECRET do .env da raiz
npm run hooks        # uma vez por clone: bloqueia commit com segredo dos .env locais

npm run db:up        # PostgreSQL em 127.0.0.1, migrations e administrador inicial
npm run server       # Terminal 1: API em http://127.0.0.1:3100 (recarrega ao salvar)
npm start            # Terminal 2: app em http://localhost:4200 (proxy de /api para a API)
```

> Já tem um PostgreSQL na porta 5432? Defina `DEV_DB_PORT=5433` no `.env` da raiz e `PGPORT=5433` em `master-bareh-server/.env`.

Comandos do dia a dia, arquitetura detalhada e armadilhas conhecidas estão no **[Guia de desenvolvimento](docs/desenvolvimento.md)**.

### Opção C: homologação no Netlify (front) e no Render (API e banco)

Decisão e limites na [ADR 0018](docs/adr/0018-homologacao-no-netlify-e-render.md). Toda a configuração é versionada: [`render.yaml`](render.yaml) (API, PostgreSQL 18, comandos e variáveis) e [`netlify.toml`](netlify.toml) (build, proxy de `/api` e cabeçalhos de segurança).

1. **Render:** *New > Blueprint*, escolha este repositório e a branch `main`. O Render cria o banco `master-bareh-db` e o serviço `master-bareh`. Informe no painel `ADMIN_EMAIL`, `ADMIN_PASSWORD` (12+ caracteres), `DEMO_STUDENT_PASSWORD` (8+) e `YOUTUBE_API_KEY`; `PERSONAL_DATA_SECRET` é gerada pelo próprio Render. Cada commit na `main` publica de novo.
2. **Netlify:** *Add new site > Import an existing project* e escolha este repositório. Tudo vem do `netlify.toml`.
3. Valide pelo endereço do Netlify (a primeira chamada pode levar cerca de 1 minuto, porque a API gratuita hiberna):
   ```bash
   API_URL=https://master-bareh.netlify.app/api/courses SMOKE_EMAIL=<admin> SMOKE_PASSWORD=<senha> bash scripts/smoke-test.sh
   ```

> O Render só aplica o `render.yaml` a serviços criados pelo Blueprint. Um serviço criado à mão a partir da raiz roda o `ng serve` e estoura os 512 MB do plano gratuito.

> O PostgreSQL gratuito do Render **expira 30 dias após a criação** e não tem backup. Use para homologação, não para dados reais.

### Catálogo do YouTube

Com `YOUTUBE_API_KEY` definida, a API importa as playlists dos canais aprovados um minuto depois de subir e repete a sincronização a cada 7 dias. Para sincronizar na hora: `npm --prefix master-bareh-server run sync:youtube`.

- **Canais aprovados** em [`youtube-channels.ts`](master-bareh-server/src/modules/courses/infrastructure/youtube-channels.ts); a curadoria e as fontes estão em [`canais-candidatos.md`](openspec/changes/catalogo-youtube/canais-candidatos.md).
- **Viram curso** as playlists com ao menos 5 vídeos públicos e incorporáveis; lives, podcasts e shorts ficam de fora. Em canais de conteúdo misto, só entram playlists cujo título indica curso.
- **Categoria e nível** vêm do título da playlist, com a categoria do canal como padrão.
- **Saem do catálogo** as playlists apagadas ou privadas e os cursos sem atualização há 30 dias (política do YouTube). Um canal com erro não retira nada.
- **Chave:** crie no Google Cloud com a YouTube Data API v3 ativada e restrinja a chave a essa API.

### Scripts

| Comando | Descrição |
|---|---|
| `npm start` | Servidor de desenvolvimento do Angular |
| `npm run server` | API em modo de desenvolvimento |
| `npm run db:up` / `npm run db:down` | Sobe ou derruba o banco de desenvolvimento |
| `npm run build` | Build de produção do frontend em `dist/master-bareh` |
| `npm test -- --watch=false` | Testes do frontend |
| `npm run lint` | ESLint do frontend (TypeScript, templates e regras de acessibilidade) |
| `npm run test:server` | Testes da API (unitários e de integração; exige Docker) |
| `npm run hooks` | Liga os ganchos de commit de `.githooks/` |
| `npm run check:secrets` | Procura os segredos dos `.env` locais nos arquivos versionados |
| `npm --prefix master-bareh-server run lint` · `typecheck` · `arch` | Qualidade da API e regras de arquitetura |
| `npm --prefix master-bareh-server run sync:youtube` | Sincroniza o catálogo do YouTube na hora |

### Variáveis de ambiente

Documentadas em [`.env.example`](.env.example) (Docker Compose) e [`master-bareh-server/.env.example`](master-bareh-server/.env.example) (API em desenvolvimento). A API valida tudo na inicialização e não sobe com configuração inválida; variável vazia conta como ausente.

| Variável | Padrão | Descrição |
|---|---|---|
| `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD` | porta `5432` | Conexão com o PostgreSQL |
| `DATABASE_URL` | | Alternativa às `PG*` (Render); as `PG*` explícitas têm prioridade |
| `HOST` / `PORT` | `127.0.0.1` / `3100` | Interface e porta da API |
| `TRUST_PROXY` | `0` | Proxies confiáveis à frente da API (no Compose, `1`) |
| `ALLOWED_ORIGINS` | vazio | Domínios de proxy em outro host autorizados a enviar escritas, sem `https://`, separados por vírgula |
| `LOG_LEVEL` | `info` | `fatal` a `trace`, ou `silent` |
| `RATE_LIMIT_PER_MINUTE` | `300` | Requisições por IP por minuto |
| `IMAGE_SEARCH` | `on` | `off` desliga a busca de imagem na Wikipedia |
| `YOUTUBE_API_KEY` | | Chave da YouTube Data API v3; sem ela, o catálogo do YouTube não é importado nem atualizado |
| `SESSION_TTL_HOURS` | `8` | Validade da sessão sem atividade, em horas (1 a 168); a sessão termina 7 dias após o login de qualquer forma |
| `LOGIN_MAX_ATTEMPTS` / `LOGIN_LOCK_MINUTES` | `5` / `15` | Falhas seguidas até bloquear a conta e duração do bloqueio |
| `COOKIE_SECURE` | `true` em produção | Cookie só por HTTPS, com prefixo `__Host-` |
| `PERSONAL_DATA_SECRET` | | **Obrigatória.** 32+ caracteres aleatórios; chave de e-mail e nome cifrados. Perder ou trocar torna os dados ilegíveis |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | | Primeiro administrador, criado pelo setup (senha com 12+ caracteres) |
| `ADMIN_USERNAME` / `ADMIN_NAME` | `admin` / `Administrador` | Nome de usuário e nome do primeiro administrador |
| `DEMO_ACCOUNTS` | `off` | `on` cria e oferece a conta de demonstração; nunca em produção |
| `DEMO_STUDENT_USERNAME` / `DEMO_STUDENT_PASSWORD` | `aluno-master-bareh` / | Conta de demonstração (sem senha, entra só pelo botão) |
| `PUBLIC_URL` | | Endereço público do site, sem barra no fim; obrigatório com provedor de login |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | | Liga "Continuar com Google" ([como obter](docs/login-social.md)) |
| `MICROSOFT_CLIENT_ID` / `MICROSOFT_CLIENT_SECRET` / `MICROSOFT_TENANT` | / / `consumers` | Liga "Continuar com Microsoft"; `consumers` aceita só contas pessoais |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | | Liga "Continuar com GitHub" |

---

## API REST

Base: `/api` (em desenvolvimento, `http://127.0.0.1:3100/api`).

### Cursos e matrículas

| Método | Rota | Acesso | Descrição | Sucesso | Erros |
|---|---|---|---|---|---|
| `GET` | `/courses?q=&category=&level=&sort=&page=&pageSize=` | público | Vitrine paginada: `{ items, total, page, pageSize }` | `200` | `400` |
| `GET` | `/courses/:id` | público | Detalhe do curso | `200` | `400` · `404` |
| `GET` | `/courses/:id/lessons` | público | Aulas de um curso do YouTube, na ordem da playlist | `200` | `404` |
| `POST` | `/courses` | editor, admin | Cria um curso (busca imagem se `imageUrl` for omitida) | `201` + `Location` | `400` · `401` · `403` · `409` · `413` |
| `PUT` | `/courses/:id` | editor, admin | Atualiza um curso (o `id` vem da URL) | `200` | `400` · `401` · `403` · `404` · `409` |
| `DELETE` | `/courses/:id` | admin | Remove um curso | `204` | `401` · `403` · `404` · `409` |
| `GET` | `/categories` | público | Categorias com ícone e quantidade de cursos | `200` | |
| `GET` | `/enrollments` | logado | Matrículas da pessoa logada, com o curso | `200` | `401` |
| `GET` | `/enrollments/summary` | logado | Painel do aluno | `200` | `401` |
| `PUT` | `/enrollments/:courseId` | logado | Matrícula gratuita, idempotente | `201` nova · `200` existente | `401` · `404` |
| `PATCH` | `/enrollments/:courseId` | logado | `{ progress }` de 0 a 100; 100 conclui | `200` | `400` · `401` · `404` |
| `DELETE` | `/enrollments/:courseId` | logado | Cancela a matrícula | `204` | `401` · `404` |
| `GET` | `/dashboard/admin?days=7\|30\|90` | admin | `totals`, `inPeriod`, `daily`, `byCategory`, `topCourses`, `recentActivity` | `200` | `400` · `401` · `403` |

Cursos do YouTube são somente leitura: `PUT` e `DELETE` respondem `409`.

### Autenticação e usuários

| Método | Rota | Acesso | Descrição | Sucesso | Erros |
|---|---|---|---|---|---|
| `GET` | `/auth/options` | público | `{ registration, demo, providers }`: o que a tela de entrada oferece | `200` | |
| `POST` | `/auth/login` | público | `{ login, password }`, com `login` igual ao e-mail ou ao nome de usuário | `200` | `400` · `401` · `429` |
| `POST` | `/auth/register` | público | `{ name, username, email, password }`; cria um aluno e já entra | `201` | `400` · `409` · `429` |
| `POST` | `/auth/demo` | público | Entra na conta de demonstração (com `DEMO_ACCOUNTS=on`) | `200` | `404` · `429` |
| `POST` | `/auth/logout` | público | Encerra a sessão e apaga o cookie | `204` | |
| `GET` | `/auth/me` | logado | Usuário da sessão atual | `200` | `401` |
| `GET` | `/auth/oauth/:provedor/start?returnUrl=` | público | Redireciona ao Google, Microsoft ou GitHub (PKCE, `state`, `nonce`) | `302` | `302` para `/login?erro=` |
| `GET` | `/auth/oauth/:provedor/callback` | público | Retorno do provedor: abre a sessão | `302` | `302` para `/login?erro=` |
| `GET` | `/users` | admin | Lista os usuários | `200` | `401` · `403` |
| `POST` | `/users` | admin | `{ name, username, email, password, role }` (`admin`, `editor` ou `student`) | `201` | `400` · `409` |
| `PATCH` | `/users/:id` | admin | Qualquer combinação de `{ role, active, password }` | `200` | `400` · `404` · `409` |
| `GET` | `/health/live` · `/health/ready` | público | Processo no ar · banco respondendo | `200` | `503` + `Retry-After` |

`401` significa sem login ou sessão vencida; `403`, perfil sem permissão ou `Origin` de outro site. O login responde sempre a mesma mensagem genérica para conta inexistente, senha errada, conta bloqueada ou desativada. Toda resposta traz `X-Request-Id`, o mesmo registrado nos logs.

### Listagem e busca

| Parâmetro | Padrão | Regras |
|---|---|---|
| `q` | vazio (todos) | Até 200 caracteres; até 8 termos, todos precisam aparecer; pontuação e operadores são ignorados |
| `page` | `1` | Inteiro a partir de 1 |
| `pageSize` | `12` | Inteiro de 1 a 50 |
| `category` | todas | Slug da categoria (ex.: `dados`) |
| `level` | todos | `iniciante`, `intermediario`, `avancado` ou `todos` |
| `sort` | relevância com `q`; populares sem `q` | `relevancia`, `populares`, `avaliacao`, `recentes`, `menor-preco` ou `nome` |

Com `q`, a relevância pesa mais nome e código que a descrição ([ADR 0016](docs/adr/0016-busca-textual-no-postgresql.md)). Cursos sem avaliação, como os do YouTube, vêm depois dos avaliados nas ordens que usam a nota.

### Cadastro de curso

| Campo | Tipo | Obrigatório | Regras |
|---|---|:---:|---|
| `name` | string | sim | 1 a 120 caracteres |
| `description` | string | sim | 1 a 2000 caracteres |
| `price` | number | sim | 0 a 100000 |
| `rating` | number | sim | 0 a 5 (nas respostas, `null` em cursos do YouTube) |
| `headline` | string | | Subtítulo, 1 a 160 caracteres |
| `level` | string | | `iniciante`, `intermediario`, `avancado` ou `todos` |
| `instructor` | string | | 1 a 100 caracteres |
| `categoryId` | number | | Id de uma categoria existente |
| `duration` | number | | Minutos, inteiro de 0 a 100000 |
| `code` | string | | Até 20 caracteres (letras, números e `-`), único sem diferenciar maiúsculas |
| `releaseDate` | string | | Data ISO `AAAA-MM-DD` |
| `imageUrl` | string | | `/assets/...` ou HTTPS da Wikimedia ou de `i.ytimg.com`, até 300 caracteres |

Campos fora dessa lista são descartados; campo opcional enviado como `""` conta como ausente. Nas respostas, cursos importados trazem `source: { kind: 'youtube', channel, channelUrl, playlistUrl, available }`.

### Exemplo

```bash
# Login: o cookie de sessão fica em cookies.txt (-c grava, -b envia)
curl -c cookies.txt -X POST http://127.0.0.1:3100/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"login":"master-bareh-admin","password":"<ADMIN_PASSWORD do .env>"}'

curl -b cookies.txt -X POST http://127.0.0.1:3100/api/courses \
  -H "Content-Type: application/json" \
  -d '{"name":"Python para Iniciantes","description":"Fundamentos de Python","price":0,"rating":5}'
```

Erros de validação retornam a lista de problemas; os demais, uma mensagem genérica:

```json
{ "errors": ["Campo \"description\": ...", "Campo \"price\": ..."] }
{ "error": "Curso 99 não encontrado." }
```

---

## Imagem automática no cadastro

Quando a equipe cadastra um curso sem `imageUrl`, a API ([`wikipedia-image-finder.ts`](master-bareh-server/src/modules/courses/infrastructure/wikipedia-image-finder.ts)) consulta a Wikipedia em português e em inglês:

1. **Termos em ordem:** nome completo, depois a tecnologia principal (antes do `:`), depois a primeira palavra. Palavras genéricas (*introdução, curso, fundamentos, iniciantes*) são ignoradas: *"Introdução ao Python"* vira `Python`.
2. **Filtro de relevância:** o título do artigo precisa ser o assunto do curso. Para *"Python"*, *"Monty Python"* e a cobra são descartados.
3. **Prioridade para tecnologia:** desambiguações como *"(programming language)"* ou *"(software)"* vencem.
4. **Fallback seguro:** sem resultado relevante ou com a Wikipedia indisponível, vale a [imagem padrão](src/assets/images/default-course.svg). O cadastro nunca falha por causa da imagem.

A busca tem até 2 segundos, para o cadastro responder em menos de 3 s. Só imagens HTTPS da Wikimedia são aceitas, as consultas têm cache e o cliente se identifica conforme a [política da Wikimedia](https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits).

---

## Dados

PostgreSQL 18, com schema versionado em migrations Kysely ([`migrations/`](master-bareh-server/src/shared/db/migrations/)). Toda migration tem `up` e `down`, e a suíte de integração aplica e desfaz todas.

| Tabela | Função | Restrições e índices |
|---|---|---|
| `users` | Usuários e perfis (`admin`, `editor`, `student`) | E-mail e nome cifrados; `email_hash` (HMAC) único para login; nome de usuário único; trigger recusa `DELETE` (usuários são desativados) |
| `user_identities` | Vínculo com Google, Microsoft e GitHub | Um vínculo por provedor e identificador |
| `sessions` | Sessões, guardando só o SHA-256 do token | Índices em `user_id` (revogação) e `expires_at` (limpeza) |
| `categories` | 8 categorias da vitrine | Slug único |
| `courses` | Cursos manuais e importados | `CHECK` com os limites do modelo; código único sem diferenciar maiúsculas; `search_vector` gerado com índice GIN |
| `enrollments` | Matrículas e progresso | Uma por aluno e curso; `ON DELETE CASCADE` no curso |
| `youtube_channels` | Canais de origem do catálogo | Id do canal único; data da última sincronização |
| `lessons` | Aulas dos cursos do YouTube | Ordem da playlist; removidas com o curso |
| `audit_log` | Auditoria, somente inserção | Índices em `(entity, entity_id)` e `at`; trigger recusa `UPDATE` e `DELETE` |

| Nº | Mudança |
|---|---|
| 0001 | Extensões `citext` e `pg_trgm`; função `set_updated_at` |
| 0002 | Tabelas `users` e `sessions` |
| 0003 | Tabela `courses` |
| 0004 | Tabela `audit_log`, somente inserção |
| 0005 | Cursos de exemplo |
| 0006 | Remove índice trigram sem uso |
| 0007 | Trigger que recusa `DELETE` em `users` |
| 0008 | Busca textual: `unaccent`, configurações `mb_portugues` e `mb_simples`, `search_vector` e índice GIN |
| 0009 | Perfil aluno, nome de usuário e dados pessoais cifrados (cifra os dados existentes) |
| 0010 | Login com provedores: `user_identities` e senha opcional |
| 0011 | Vitrine e matrículas: `categories`, novos campos de curso e `enrollments` |
| 0012 | Catálogo do YouTube: `youtube_channels`, `lessons`, origem do curso e avaliação opcional |
| 0013 | Retira os 16 cursos de exemplo da 0005 e da 0011; o catálogo passa a vir do YouTube e de cursos cadastrados pela equipe |

O cadastro manual continua completo (preço, sendo 0 exibido como "Gratuito", avaliação, código, nível, categoria e instrutor) para cursos próprios, pagos ou gratuitos.

---

## Segurança

Controles mapeados para o [OWASP Top 10:2025](https://owasp.org/Top10/2025/) e a [CWE](https://cwe.mitre.org).

| Controle | Implementação | Referência |
|---|---|---|
| **Controle de acesso** | Leitura pública; escrita exige sessão; exclusão e usuários só para admin; regras centralizadas e verificadas na API (o frontend só esconde botões) | A01 · CWE-285, CWE-862 |
| **Senhas** | Hash scrypt com parâmetros da OWASP e sal aleatório, comparação em tempo constante; 12+ caracteres (só a conta demo aceita 8) | A04 · CWE-916 |
| **Dados pessoais** | E-mail e nome cifrados com AES-256-GCM (chaves por HKDF); e-mail localizado por índice cego HMAC-SHA-256; auditoria e logs sem dado pessoal | A04 · CWE-311, CWE-312 · LGPD art. 46 |
| **Autenticação** | Mensagem genérica e hash calculado mesmo para conta inexistente; bloqueio após 5 falhas; 20 tentativas por IP a cada 15 min | A07 · CWE-204, CWE-307 |
| **Sessão** | Token de 256 bits em cookie `HttpOnly`, `SameSite=Strict`, `Secure` com `__Host-`; só o SHA-256 no banco; revogada em logout, desativação e troca de senha; duração máxima de 7 dias | A07 · CWE-384, CWE-613, CWE-1004 |
| **Login com provedores** | Código de autorização com PKCE S256, `state` e `nonce` de uso único; `id_token` conferido (`iss`, `aud`, `exp`, `nonce`); só e-mail verificado; contas da equipe ficam de fora; ligar um provedor revoga a senha anterior e as sessões | A07 · CWE-352, CWE-345, CWE-287 · RFC 9700 |
| **Cadastro** | Perfil sempre aluno, qualquer que seja o corpo; validação com lista de campos permitidos; 10 cadastros por IP por hora | A01 · CWE-269, CWE-915 |
| **CSRF** | `SameSite=Strict`, corpo só JSON e `Origin` de outro host recusado em escritas | A01 · CWE-352 |
| **Redirecionamentos** | `returnUrl` aceita só caminho interno, conferido também no retorno do provedor | A01 · CWE-601 |
| **Validação e SQL** | Schemas Zod com whitelist, restrições repetidas no banco; consultas parametrizadas pelo Kysely | A05 · CWE-20, CWE-89, CWE-1321 |
| **HTTPS e cabeçalhos** | HSTS, CSP restritiva (scripts só do próprio site; imagens da Wikimedia e do YouTube; player só de `youtube-nocookie.com`), `nosniff`, `frame-ancestors 'none'`; respostas da API com `Cache-Control: no-store` | A02 · CWE-319, CWE-1021 |
| **Menor privilégio** | API sem permissão de DDL; banco e API em rede interna; containers sem root, somente leitura e sem capabilities | A01 · CWE-250 |
| **Limites** | 300 req/min por IP; corpo JSON até 10 KB; orçamento de tempo em toda chamada externa | CWE-400, CWE-770 |
| **Erros e logs** | Respostas sem stack trace; logs mascaram e-mail, senha, cookies e parâmetros OAuth | A10 · CWE-209, CWE-532 |
| **Segredos** | Só em variáveis de ambiente e no painel da hospedagem; `.env` fora do Git; ganchos de commit bloqueiam valores dos `.env` locais | A04 · CWE-798 |
| **Auditoria** | `audit_log` somente inserção: autor, alterações e `X-Request-Id`, na mesma transação; nunca senha, hash ou token | A09 |
| **Dependências** | `npm audit` sem vulnerabilidades no frontend e na API (ver [Limitações](#limitações-conhecidas)) | A03 |

Para reportar uma vulnerabilidade, veja [SECURITY.md](SECURITY.md).

---

## Testes

```bash
npm test -- --watch=false   # Frontend: 125 testes (Vitest + jsdom)
npm run test:server         # API: 187 unitários + 103 de integração (PostgreSQL via Testcontainers)
npm --prefix master-bareh-server run arch   # Camadas e módulos (dependency-cruiser)
bash scripts/smoke-test.sh  # Verificações na API em execução, com login (Git Bash, Linux ou macOS)

# Um arquivo só (a partir de master-bareh-server/):
npx vitest run test/unit/auth-service.test.ts
```

Para uma validação guiada, siga o **[Roteiro de testes](docs/ROTEIRO-DE-TESTES.md)**.

| Suíte | O que cobre |
|---|---|
| **Frontend** | Vitrine e filtros na URL, página do curso, matrícula e aulas, Meus cursos, gestão por perfil, formulários, navegação, autenticação, guards, entrada e cadastro, usuários, painéis e gráficos (teclado e tabela), aparência e temas, glossário |
| **API, unitários** | Regras de domínio (busca, vitrine, painéis, categorias e nível do catálogo), casos de uso de autenticação e usuários, login externo, sincronização do YouTube, adaptadores externos, criptografia, permissões, scrypt, configuração |
| **API, integração** | CRUD contra PostgreSQL real, dados cifrados no banco, fluxo OAuth com provedor simulado, vitrine, matrículas e painéis, catálogo importado, cookie e sessão, bloqueio de conta, permissões, auditoria, CSRF, restrições do banco e migrations para cima e para baixo |

Antes de integrar uma mudança: lint, typecheck, testes e `arch` na API; lint, testes e build no frontend.

---

## Operação

| Tema | Como funciona |
|---|---|
| **Logs** | JSON no stdout (`docker compose logs api`), com `X-Request-Id` para correlacionar Nginx e API; sem corpo de requisição nem dados pessoais |
| **Saúde** | `/api/health/live` e `/api/health/ready`; o Compose só libera o Nginx depois que a API está saudável |
| **Backup** | `docker compose exec db pg_dump -U <POSTGRES_USER> <POSTGRES_DB> > backup.sql`, guardado junto com `PERSONAL_DATA_SECRET` |
| **Rollback de schema** | `docker compose run --rm migrate node dist/cli/setup.js down` desfaz a última migration |
| **Atualização** | `git pull && docker compose up -d --build --wait`; as migrations pendentes rodam antes da API subir |
| **Catálogo** | Sincronização automática a cada 7 dias; o resumo de cada rodada aparece no log ("Catálogo do YouTube sincronizado") |
| **LGPD** | Nome e e-mail cifrados no banco; o `audit_log` guarda só nome de usuário e perfil; usuários são desativados, não excluídos. Base legal e prazo de retenção são definidos pelo controlador dos dados |
| **Senha esquecida** | Sem recuperação por e-mail: o administrador redefine a senha em **Usuários**, o que também desbloqueia a conta |

### Solução de problemas

<details>
<summary><b>Homologação: a vitrine abre com cartões vazios</b></summary>

O front no Netlify foi atualizado, mas a API no Render continua numa versão anterior: um deploy falhou e o Render manteve a última versão que funcionava. Abra `https://master-bareh.netlify.app/api/auth/options`: 404 indica a API antiga. No painel do Render, veja **Events** e os **Logs** do deploy com falha; a linha `Configuração inválida nas variáveis de ambiente` diz qual variável falta ou está inválida. Corrija e use **Manual Deploy > Deploy latest commit**.
</details>

<details>
<summary><b>O catálogo não traz cursos do YouTube</b></summary>

Confira se `YOUTUBE_API_KEY` está nas variáveis do **serviço** (um Environment Group precisa estar ligado ao serviço). No log, "YOUTUBE_API_KEY ausente" indica que a chave não chegou à API; "Canal do YouTube não sincronizado" aponta canais com endereço inválido; uma mensagem de cota indica que o limite diário da API foi atingido e a sincronização continua na próxima rodada.
</details>

<details>
<summary><b>A lista abre vazia no desenvolvimento</b></summary>

A API não está rodando ou o banco não subiu. Rode `npm run db:up`, depois `npm run server`, e abra http://127.0.0.1:3100/api/health/ready.
</details>

<details>
<summary><b><code>ports are not available: ... 5432</code> no <code>npm run db:up</code></b></summary>

Já existe um PostgreSQL na máquina. Use `DEV_DB_PORT=5433` no `.env` da raiz e `PGPORT=5433` em `master-bareh-server/.env`.
</details>

<details>
<summary><b>Erro <code>EADDRINUSE</code> (porta em uso)</b></summary>

Um processo antigo ocupa a porta. No PowerShell (troque `4200` por `3100` se for a API):

```powershell
Get-NetTCPConnection -LocalPort 4200 | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```
</details>

<details>
<summary><b><code>npm ci</code> falha com <code>EPERM</code> no Windows</b></summary>

O `esbuild.exe` está em uso por um `npm start` ou `npm run server` aberto. Encerre os dois e rode de novo.
</details>

---

## Limitações conhecidas

- **Sem segundo fator (MFA) e sem recuperação de senha por e-mail:** quem esquece a senha depende do administrador.
- **Limite de login por IP em memória:** com mais de uma instância da API, cada uma conta separadamente; o bloqueio por conta, no banco, continua valendo.
- **Desempenho medido em sequência e com poucos dados:** falta repetir a medição com o catálogo atual e com usuários simultâneos.
- **Cota da YouTube Data API:** a cota diária gratuita limita quantos canais são lidos por rodada; o que faltar é atualizado na rodada seguinte.
- **Hospedagem gratuita na homologação:** a API hiberna após 15 minutos sem acesso e o banco expira em 30 dias.
- **Auditoria feita pela aplicação:** alterações feitas direto no banco, fora da API, não ficam registradas ([ADR 0015](docs/adr/0015-auditoria-na-aplicacao-na-mesma-transacao.md)).
- **Versões forçadas em dependência de teste:** o `@testcontainers/postgresql` puxa versões vulneráveis de `glob` e `minimatch`; o `package.json` da API força versões corrigidas com `overrides`, a remover quando o Testcontainers publicar a correção.

---

## Uso em aula

O repositório serve como projeto didático completo: cada conceito tem um exemplo real, testado e documentado, do formulário Angular ao deploy.

### Objetivos de aprendizagem

Ao estudar o projeto, o aluno deve ser capaz de:

| Objetivo | Onde ver no código |
|---|---|
| Organizar um SPA Angular em módulos por funcionalidade, com rotas, guards e interceptors | [`src/app/courses/course.module.ts`](src/app/courses/course.module.ts), [`auth.guard.ts`](src/app/auth/auth.guard.ts), [`auth.interceptor.ts`](src/app/auth/auth.interceptor.ts) |
| Construir formulários acessíveis, com validação e mensagens de erro associadas ao campo | [`register.component.html`](src/app/auth/register.component.html), [`course-info.component.html`](src/app/courses/course-info.component.html) |
| Manter o estado da tela na URL (filtros, página, ordenação) | [`catalog.component.ts`](src/app/courses/catalog.component.ts) |
| Desenhar uma API REST com validação na borda e códigos HTTP corretos | [`course-routes.ts`](master-bareh-server/src/modules/courses/http/course-routes.ts), [`course-schemas.ts`](master-bareh-server/src/modules/courses/http/course-schemas.ts) |
| Separar domínio, casos de uso e infraestrutura (arquitetura hexagonal) e verificar as regras automaticamente | [`modules/courses/`](master-bareh-server/src/modules/courses/), [`.dependency-cruiser.cjs`](master-bareh-server/.dependency-cruiser.cjs) |
| Versionar o banco com migrations reversíveis e usar busca textual do PostgreSQL | [`migrations/`](master-bareh-server/src/shared/db/migrations/), [ADR 0016](docs/adr/0016-busca-textual-no-postgresql.md) |
| Autenticar com sessão em cookie, hash de senha e login social com PKCE | [`auth-service.ts`](master-bareh-server/src/modules/auth/application/auth-service.ts), [`oauth-routes.ts`](master-bareh-server/src/modules/auth/http/oauth-routes.ts) |
| Proteger dados pessoais com criptografia e índice cego | [`shared/crypto/`](master-bareh-server/src/shared/crypto/), [ADR 0020](docs/adr/0020-dados-pessoais-cifrados-na-aplicacao.md) |
| Integrar uma API externa respeitando cota, tempo limite e política de uso | [`catalog-sync-service.ts`](master-bareh-server/src/modules/courses/application/catalog-sync-service.ts), [`youtube-data-api.ts`](master-bareh-server/src/modules/courses/infrastructure/youtube-data-api.ts) |
| Escrever testes unitários com dublês e testes de integração com banco real | [`test/unit/`](master-bareh-server/test/unit/), [`test/integration/`](master-bareh-server/test/integration/) |
| Registrar decisões técnicas com contexto e consequências | [`docs/adr/`](docs/adr/README.md) |
| Publicar com Docker, HTTPS e cabeçalhos de segurança | [`docker-compose.yml`](docker-compose.yml), [`deploy/`](deploy/) |

### Roteiro sugerido

1. **Visão do produto:** navegar pela [demonstração](https://master-bareh.netlify.app) como aluno (botão *Experimentar como aluno*) e listar as telas e os fluxos.
2. **Frontend:** seguir uma ação do clique até a chamada HTTP (vitrine, filtro, matrícula) e alterar um componente com o teste correspondente.
3. **API e domínio:** ler uma regra pura do domínio, seu teste unitário e a rota que a expõe; acrescentar um filtro novo de ponta a ponta.
4. **Banco:** escrever uma migration com `up` e `down` e conferir no teste de integração.
5. **Segurança:** relacionar cada linha da tabela de [Segurança](#segurança) ao código e ao item do OWASP Top 10.
6. **Decisões:** ler duas ADRs, uma aceita e uma substituída, e redigir uma ADR para uma mudança proposta pela turma.
7. **Entrega:** subir a pilha com Docker Compose e validar com o [teste de fumaça](scripts/smoke-test.sh) e o [roteiro de testes](docs/ROTEIRO-DE-TESTES.md).

Materiais de apoio: [Guia de desenvolvimento](docs/desenvolvimento.md), [Design system e auditoria de acessibilidade](docs/design-system.md), [Login social passo a passo](docs/login-social.md) e o [glossário do próprio site](https://master-bareh.netlify.app/glossario), que explica em linguagem simples os termos de tecnologia usados nas aulas.

---

## Como o projeto é conduzido

- **Decisões:** [`docs/adr/`](docs/adr/README.md), uma por arquivo. Decisões aceitas não são reescritas: uma nova substitui a antiga, com referência cruzada.
- **Especificações:** [`openspec/specs/`](openspec/specs/) descreve, por capacidade, como o sistema funciona hoje; mudanças em andamento ficam em [`openspec/changes/`](openspec/changes/).
- **Camadas:** `domain` (regras puras), `application` (casos de uso e portas), `infrastructure` (adaptadores) e `http` (rotas) ([ADR 0002](docs/adr/0002-monolito-modular-hexagonal-com-postgresql.md)).
- **Design system:** tokens, componentes, contraste medido e auditoria de acessibilidade em [`docs/design-system.md`](docs/design-system.md).
- **Entregas:** uma branch e um pull request por etapa; `main` é a branch de produção.

## Contribuindo

1. Crie uma branch a partir da `main`: `git switch -c feat/minha-melhoria`
2. Ligue os ganchos de commit uma vez por clone: `npm run hooks`
3. Garanta que tudo passa:
   ```bash
   npm run lint && npm test -- --watch=false && npm run build
   npm --prefix master-bareh-server run lint && npm --prefix master-bareh-server run typecheck && npm run test:server && npm --prefix master-bareh-server run arch
   ```
4. Use [Conventional Commits](https://www.conventionalcommits.org/pt-br/) (`feat:`, `fix:`, `docs:`, `chore:`)
5. Abra um pull request descrevendo o que mudou e como testar

## Autor

**João Marcos Aires Duarte** · [@JotaMarcos](https://github.com/JotaMarcos)

Projeto iniciado como estudo prático de Angular (componentes, módulos, rotas, formulários, pipes e serviços HTTP) e evoluído para uma aplicação completa, com API própria, banco PostgreSQL, autenticação, criptografia de dados pessoais, catálogo integrado ao YouTube e implantação com Docker.

**Contribuição do autor:** concepção do produto e das regras de negócio, condução das etapas de entrega, decisões de arquitetura registradas e aceitas em ADRs, curadoria dos canais do catálogo, critérios de acessibilidade e de segurança, validação das entregas em homologação e preparação do material didático.
