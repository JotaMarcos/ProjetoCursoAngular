<div align="center">

# 🎓 Course Manager

**Aplicação full stack para gerenciamento de cursos: Angular 21 no frontend e API REST em Node.js, TypeScript e PostgreSQL, implantada com Docker Compose e Nginx com HTTPS.**

[![Angular](https://img.shields.io/badge/Angular-21.2_LTS-DD0031?logo=angular&logoColor=white)](https://angular.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Node.js](https://img.shields.io/badge/Node.js-22.12%2B%20%7C%2024%2B-5FA04E?logo=nodedotjs&logoColor=white)](https://nodejs.org)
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

- **Listagem de cursos** com imagem, preço, código, data de lançamento e avaliação em estrelas (com meia estrela).
- **Filtro em tempo real** pelo nome do curso.
- **Cadastro de cursos** com validação de formulário (template-driven forms).
- **Busca automática de imagem**: ao cadastrar, a API encontra na Wikipedia uma imagem do assunto do curso (ex.: *"Python para Iniciantes"* recebe o logo do Python). Detalhes em [Imagem automática](#-imagem-automática-no-cadastro).
- **Edição e exclusão** de cursos, com dados persistidos no PostgreSQL.
- **Página 404** para rotas inexistentes e redirecionamento da raiz para a lista.
- **Layout responsivo** com menu colapsável em telas pequenas.

---

## 🛠 Tecnologias

### Frontend

| Tecnologia | Versão | Uso |
|---|---|---|
| [Angular](https://angular.dev) | 21.2 (LTS) | Framework SPA: NgModules, Router, Forms, HttpClient |
| [TypeScript](https://www.typescriptlang.org) | 5.9 | Linguagem, com `strictTemplates` habilitado |
| [RxJS](https://rxjs.dev) | 7.8 | Programação reativa nas chamadas HTTP |
| [Bootstrap](https://getbootstrap.com) | 5.3 | Layout e componentes visuais |
| [Font Awesome Free](https://fontawesome.com) | 7.3 | Ícones |
| [Angular CLI / `@angular/build`](https://angular.dev/tools/cli) | 21.2 | Build com esbuild e dev server com proxy para `/api` |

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

> **Por que Angular 21 e não 22?** O Angular 21 é a versão **LTS** (suporte até maio de 2027). O Angular 22 exige Node `^22.22.3 || ^24.15` e TypeScript 6, sem ganho funcional para este projeto. A migração fica recomendada para quando o ambiente estiver no Node 24 LTS.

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
course-manager-server/src/
├── config/env.ts                  # Variáveis de ambiente validadas com Zod (falha rápida)
├── modules/
│   ├── courses/
│   │   ├── domain/                # Tipos e erros do curso, sem dependências externas
│   │   ├── application/           # CourseService e portas (CourseRepository, ImageFinder)
│   │   ├── infrastructure/        # Adaptadores: PostgreSQL (Kysely) e Wikipedia
│   │   └── http/                  # Rotas Express e schemas Zod
│   └── health/                    # /api/health/live e /api/health/ready
├── shared/
│   ├── db/                        # Conexão, schema tipado e migrations 0001 a 0005
│   └── http/                      # Validação e tratamento central de erros
├── cli/setup.ts                   # Aplica (ou desfaz) migrations; usado pelo serviço migrate
├── app.ts                         # Composição: injeta os adaptadores nas rotas
└── main.ts                        # Ponto de entrada e encerramento gracioso
```

### Decisões

| Decisão | Motivo |
|---|---|
| Monólito modular com portas e adaptadores | Um único domínio e porte pequeno não justificam serviços separados; o domínio é testado com dublês, sem banco. |
| PostgreSQL com dois usuários | O dono do schema (`POSTGRES_USER`) só roda migrations; a API usa `APP_DB_USER`, com permissão apenas de `SELECT`, `INSERT`, `UPDATE` e `DELETE`. |
| Migrations versionadas, sem sincronização automática | Cada mudança de schema é revisável e reversível (`setup.js down`). |
| Restrições no banco iguais às da API | `CHECK`, `UNIQUE` e tipos repetem a validação: o banco é a última barreira. |
| Front e API na mesma origem | Em produção pelo Nginx e em desenvolvimento pelo [`proxy.conf.json`](proxy.conf.json); dispensa CORS e prepara o cookie de sessão `SameSite=Strict`. |
| Containers somente leitura, sem capabilities e sem root | Reduz o impacto de uma eventual invasão. |

### Premissas de capacidade

Porte pequeno: até 100 usuários simultâneos, p95 abaixo de 300 ms e disponibilidade de 99,5% em uma única VPS. Esses números são metas de projeto e **ainda não foram medidos** com teste de carga.

---

## 🚀 Como executar

### Pré-requisitos

- **Docker** com Compose v2 (Docker Desktop no Windows ou macOS)
- **Node.js** `22.12+` ou `24+` e **npm** `10+` (somente para desenvolvimento)
- **Git**

### Opção A: tudo no Docker (produção ou demonstração)

```bash
git clone https://github.com/JotaMarcos/ProjetoCursoAngular.git
cd ProjetoCursoAngular
cp .env.example .env        # troque todas as senhas marcadas com "troque"
docker compose up -d --build --wait
```

Acesse **https://localhost**. No primeiro start o Nginx gera um certificado autoassinado, por isso o navegador exibe um aviso; na VPS, monte o certificado real (ex.: Let's Encrypt) no volume `certs`. Para encerrar: `docker compose down` (os dados ficam no volume `db-data`).

> Se as portas 80 e 443 estiverem ocupadas, defina `HTTP_PORT` e `HTTPS_PORT` no `.env`.

### Opção B: desenvolvimento (API e Angular fora do Docker)

```bash
npm ci
cd course-manager-server && npm ci && cd ..
cp .env.example .env
cp course-manager-server/.env.example course-manager-server/.env

npm run db:up        # PostgreSQL em 127.0.0.1 e migrations
npm run server       # Terminal 1: API em http://127.0.0.1:3100 (recarrega ao salvar)
npm start            # Terminal 2: app em http://localhost:4200 (proxy de /api para a API)
```

> Já tem um PostgreSQL instalado na porta 5432? Defina `DEV_DB_PORT=5433` no `.env` da raiz e `PGPORT=5433` em `course-manager-server/.env`.

### Scripts disponíveis

| Comando | Descrição |
|---|---|
| `npm start` | Servidor de desenvolvimento do Angular |
| `npm run server` | API em modo de desenvolvimento (`tsx --watch`) |
| `npm run db:up` / `npm run db:down` | Sobe ou derruba o banco de desenvolvimento |
| `npm run build` | Build de produção do frontend em `dist/course-manager` |
| `npm test -- --watch=false` | Testes do frontend |
| `npm run test:server` | Testes da API (unitários e de integração; exige Docker) |

### Variáveis de ambiente

Documentadas em [`.env.example`](.env.example) (Docker Compose) e [`course-manager-server/.env.example`](course-manager-server/.env.example) (API em desenvolvimento). A API valida tudo na inicialização e não sobe com configuração inválida.

| Variável | Padrão | Descrição |
|---|---|---|
| `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD` | porta `5432` | Conexão com o PostgreSQL (obrigatórias) |
| `HOST` / `PORT` | `127.0.0.1` / `3100` | Interface e porta da API |
| `TRUST_PROXY` | `0` | Proxies confiáveis à frente da API (no Compose, `1`) |
| `LOG_LEVEL` | `info` | `fatal` a `trace`, ou `silent` |
| `RATE_LIMIT_PER_MINUTE` | `300` | Requisições por IP por minuto |
| `IMAGE_SEARCH` | `on` | `off` desliga a busca de imagem na web |

---

## 📡 API REST

Base: `/api` (em desenvolvimento, `http://127.0.0.1:3100/api`).

| Método | Rota | Descrição | Sucesso | Erros |
|---|---|---|---|---|
| `GET` | `/courses` | Lista os cursos | `200` | |
| `GET` | `/courses/:id` | Busca um curso | `200` | `400` id inválido · `404` |
| `POST` | `/courses` | Cria um curso (busca imagem se `imageUrl` for omitida) | `201` + `Location` | `400` validação · `409` código repetido · `413` corpo grande |
| `PUT` | `/courses/:id` | Atualiza um curso (o `id` sempre vem da URL) | `200` | `400` · `404` · `409` |
| `DELETE` | `/courses/:id` | Remove um curso | `204` | `400` · `404` |
| `GET` | `/health/live` | O processo responde | `200` | |
| `GET` | `/health/ready` | O banco também responde | `200` | `503` + `Retry-After` |

Toda resposta traz `X-Request-Id`, o mesmo registrado nos logs do Nginx e da API.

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
curl -X POST http://127.0.0.1:3100/api/courses \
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

Quando um curso é criado sem `imageUrl`, a API ([`wikipedia-image-finder.ts`](course-manager-server/src/modules/courses/infrastructure/wikipedia-image-finder.ts)) consulta a Wikipedia em português e em inglês:

1. **Termos tentados em ordem:** nome completo, depois a tecnologia principal (antes do `:`), depois a primeira palavra.
   *"Angular: Signals"* tenta `Angular Signals` e depois `Angular`. Palavras genéricas de nome de curso (*introdução, curso, fundamentos, iniciantes, de, ao*…) são ignoradas: *"Introdução ao Python"* vira `Python`.
2. **Filtro de relevância:** o título do artigo precisa ser o *assunto* do curso. *"Spring Boot"* é aceito para *"Java Spring Boot"*; *"Monty Python"* e *"Python (gênero)"* (a cobra) são descartados para *"Python"*.
3. **Prioridade para tecnologia:** desambiguações como *"(programming language)"* ou *"(software)"* vencem.
4. **Fallback seguro:** sem resultado relevante, sem internet ou com a Wikipedia indisponível, o curso é salvo com [`default-course.svg`](src/assets/images/default-course.svg). O cadastro **nunca falha** por causa da imagem.

Só imagens **HTTPS da Wikimedia** são aceitas, as consultas têm cache e timeout, e o cliente se identifica via `User-Agent`, conforme a [política da Wikimedia](https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits). Para trocar o provedor (ex.: Pexels), basta outro adaptador da porta `ImageFinder`.

---

## 🔒 Segurança

Controles mapeados para o [OWASP Top 10:2025](https://owasp.org/Top10/2025/) e a [CWE](https://cwe.mitre.org).

| Controle | Implementação | Referência |
|---|---|---|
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
| **Trilha de auditoria** | Tabela `audit_log` somente inserção, protegida por trigger | A09 Logging and Alerting Failures |
| **Dependências** | `npm audit --omit=dev` da API: 0 vulnerabilidades; alertas restantes só em ferramentas de desenvolvimento (ver [Limitações](#️-limitações-conhecidas)) | A03 Software Supply Chain Failures |

Para reportar uma vulnerabilidade, veja [SECURITY.md](SECURITY.md).

---

## 🧪 Testes

```bash
npm test -- --watch=false   # Frontend: 20 testes (Vitest + jsdom)
npm run test:server         # API: 33 unitários + 21 de integração (PostgreSQL via Testcontainers)
bash scripts/smoke-test.sh  # 27 verificações na API em execução (Git Bash, Linux ou macOS)
```

📋 Para uma validação guiada, siga o **[Roteiro de testes no Git Bash](docs/ROTEIRO-DE-TESTES.md)**.

| Suíte | O que cobre |
|---|---|
| **Frontend** | `AppComponent` com o `AppModule` real · `CourseService` com `HttpTestingController` · lista (renderização, filtro, pipes, exclusão) · formulário (cadastro e edição) · navbar · `StarComponent` · `ReplacePipe` |
| **API, unitários** | Schemas (whitelist, limites, datas, URLs), `CourseService` com dublês das portas, busca de imagem com `fetch` simulado |
| **API, integração** | CRUD contra PostgreSQL real, código duplicado (`409`), restrições do banco, JSON malformado, corpo grande, cabeçalhos, health checks, migrations para cima e para baixo |

---

## 🩺 Operação

| Tema | Como funciona |
|---|---|
| **Logs** | JSON no stdout (`docker compose logs api`), com `X-Request-Id` para correlacionar Nginx e API. Registram método, URL e status; não registram corpo de requisição nem dados pessoais. Retenção definida pelo driver de log do Docker na VPS. |
| **Saúde** | `/api/health/live` e `/api/health/ready`; o Compose só libera o Nginx depois que a API está saudável. |
| **Backup** | `docker compose exec db pg_dump -U <POSTGRES_USER> <POSTGRES_DB> > backup.sql` |
| **Rollback de schema** | `docker compose run --rm migrate node dist/cli/setup.js down` desfaz a última migration. |
| **Atualização** | `git pull && docker compose up -d --build --wait`; as migrations pendentes rodam antes da API subir. |
| **LGPD** | A aplicação guarda apenas dados de cursos. A tabela `users` (e-mail e hash de senha) já existe, mas só será usada com a autenticação; ao ativá-la, registrar a base legal e a política de retenção. |

### Solução de problemas

<details>
<summary><b>A lista abre vazia</b></summary>

A API não está rodando ou o banco não subiu. Confira `npm run db:up`, depois `npm run server`, e abra http://127.0.0.1:3100/api/health/ready.
</details>

<details>
<summary><b><code>ports are not available: ... 5432</code> no <code>npm run db:up</code></b></summary>

Já existe um PostgreSQL instalado na máquina. Use `DEV_DB_PORT=5433` no `.env` da raiz e `PGPORT=5433` em `course-manager-server/.env`.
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

- **Sem autenticação ainda:** qualquer pessoa com acesso à URL pode cadastrar, editar e excluir cursos. As tabelas `users` e `sessions` e as variáveis `ADMIN_*`, `SESSION_TTL_HOURS` e `LOGIN_*` já estão preparadas para o módulo de login, que é o próximo passo. Até lá, não exponha a aplicação publicamente sem outra proteção (ex.: autenticação básica no Nginx ou VPN).
- **Vulnerabilidade moderada em ferramentas de desenvolvimento:** o `npm audit` aponta o `minimatch` ([GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), negação de serviço por padrão de glob) em dois lugares, ambos fora do que vai para produção:
  - no frontend, dentro do `@angular/cli`, usado só no build; a correção exige o Angular 22;
  - na API, dentro do `@testcontainers/postgresql`, usado só nos testes de integração; a imagem Docker remove as dependências de desenvolvimento (`npm prune --omit=dev`). Não há versão corrigida na linha 9 do `minimatch`, e o `npm audit fix --force` rebaixaria o Testcontainers para a versão 10.

  Os padrões de glob vêm do próprio projeto, nunca do usuário, o que torna o risco aceitável até as dependências publicarem a correção.
- **Desempenho não medido:** ver [Premissas de capacidade](#premissas-de-capacidade).
- **Imagens genéricas:** nomes fora de tecnologia (ex.: *"Culinária Italiana"*) podem receber a imagem do artigo geral do tema.

---

## 🤝 Contribuindo

1. Crie uma branch a partir da `main`: `git checkout -b feat/minha-melhoria`
2. Garanta que tudo passa:
   ```bash
   npm test -- --watch=false && npm run test:server && npm run build
   ```
3. Use [Conventional Commits](https://www.conventionalcommits.org/pt-br/) (`feat:`, `fix:`, `chore:`, `docs:`)
4. Abra um Pull Request descrevendo o que mudou e como testar

---

## 👤 Autor

**João Marcos Aires Duarte** · [@JotaMarcos](https://github.com/JotaMarcos)

Projeto desenvolvido como estudo prático de Angular: componentes, módulos, rotas, formulários, pipes, serviços HTTP e integração com uma API REST, evoluído para uma implantação de produção com PostgreSQL e Docker.
