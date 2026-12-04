# Decisões de arquitetura

| Nº | Título | Status | Relação |
|---|---|---|---|
| [0001](0001-registrar-decisoes-com-adr.md) | Registrar decisões com ADR | aceita | |
| [0002](0002-monolito-modular-hexagonal-com-postgresql.md) | Monólito modular hexagonal com PostgreSQL | aceita | |
| [0003](0003-sessao-no-servidor-com-cookie.md) | Sessão no servidor com cookie, em vez de JWT | aceita | |
| [0004](0004-hash-de-senha-com-scrypt.md) | Hash de senha com scrypt nativo do Node | aceita | |
| [0005](0005-perfis-admin-e-editor.md) | Perfis admin e editor, com leitura pública | substituída | substituída por 0019 |
| [0006](0006-protecao-contra-csrf.md) | Proteção contra CSRF sem token sincronizado | aceita | |
| [0007](0007-angular-21-lts-no-frontend.md) | Angular 21 LTS para o frontend | substituída | substituída por 0014 |
| [0008](0008-implantacao-vps-com-docker-compose-e-nginx.md) | Implantação em VPS com Docker Compose e Nginx | aceita | |
| [0009](0009-auditoria-por-trigger-na-mesma-transacao.md) | Auditoria por trigger no banco, na mesma transação | substituída | substituída por 0015 |
| [0010](0010-front-e-api-na-mesma-origem.md) | Front e API na mesma origem | aceita | |
| [0011](0011-busca-de-imagem-sincrona-com-fallback.md) | Busca de imagem síncrona na criação, com fallback | substituída | substituída por 0017 |
| [0012](0012-modulos-sem-dependencia-direta.md) | Módulos sem dependência direta entre si | aceita | |
| [0013](0013-busca-de-imagem-em-segundo-plano.md) | Busca de imagem em segundo plano | proposta | |
| [0014](0014-angular-22-no-frontend.md) | Angular 22 para o frontend | aceita | substitui 0007 |
| [0015](0015-auditoria-na-aplicacao-na-mesma-transacao.md) | Auditoria gravada pela aplicação, na mesma transação | aceita | substitui 0009 |
| [0016](0016-busca-textual-no-postgresql.md) | Busca textual no PostgreSQL, com listagem paginada | aceita | |
| [0017](0017-limite-de-3-segundos-por-resposta.md) | Limite de 3 segundos por resposta da API | aceita | substitui 0011 |
| [0018](0018-homologacao-no-netlify-e-render.md) | Homologação no Netlify (front) e no Render (API e banco) | aceita | |
| [0019](0019-perfil-aluno-cadastro-proprio-e-login-por-usuario.md) | Perfil aluno, cadastro próprio e login por nome de usuário ou e-mail | aceita | substitui 0005 |
| [0020](0020-dados-pessoais-cifrados-na-aplicacao.md) | Dados pessoais cifrados na aplicação, com índice cego para o e-mail | aceita | |
| [0021](0021-conta-de-demonstracao-do-aluno.md) | Conta de demonstração do aluno, só fora da produção | aceita | |
| [0022](0022-login-com-google-microsoft-e-github.md) | Login com Google, Microsoft e GitHub (OAuth 2.0 com PKCE) | aceita | |
| [0023](0023-vitrine-de-cursos-e-matricula-gratuita.md) | Vitrine de cursos com categorias e matrícula gratuita no módulo de cursos | aceita | |
| [0024](0024-paineis-do-administrador-e-do-aluno.md) | Painéis do administrador e do aluno, com gráficos próprios em HTML e SVG | aceita | |
| [0025](0025-conta-de-demonstracao-sempre-disponivel.md) | Conta de demonstração sempre disponível quando ligada | aceita | complementa 0021 |
| [0026](0026-catalogo-a-partir-de-playlists-do-youtube.md) | Catálogo a partir de playlists públicas do YouTube | aceita | |
| [0027](0027-temas-claro-escuro-do-dispositivo-e-personalizado.md) | Temas claro, escuro, do dispositivo e personalizado | aceita | |
| [0028](0028-endurecimento-da-autenticacao.md) | Endurecimento da autenticação após auditoria | proposta | complementa 0019 e 0022 |
