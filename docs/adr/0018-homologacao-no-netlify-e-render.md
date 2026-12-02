# 0018 · Homologação no Netlify (front) e no Render (API e banco)

Status: proposta
Data: 2026-12-02

## Contexto
O projeto precisa de um ambiente publicado para validação, além do Docker Compose em VPS da 0008. O Netlify serve sites estáticos, mas não roda a API Express de forma contínua nem o PostgreSQL. O Render roda contêineres Docker e oferece PostgreSQL gerenciado, ambos com plano gratuito.

## Decisão
Homologação em dois provedores: o Netlify publica o Angular e repassa `/api/*` para a API no Render por proxy (status 200), de modo que o navegador vê uma única origem e o cookie `SameSite=Strict` continua valendo. A API recebe `DATABASE_URL` do Render e aceita o domínio do Netlify em `ALLOWED_ORIGINS` na proteção contra CSRF. As migrations rodam na subida do contêiner, porque o plano gratuito não tem pre-deploy. Configuração em `netlify.toml` e `render.yaml`. A 0008 continua valendo para produção em VPS.

## Consequências
+ ambiente publicado sem servidor próprio, com deploy a cada commit na `main`
+ mesma imagem Docker da API usada no Compose
- banco gratuito expira 30 dias após a criação (14 dias de carência), com 1 GB e sem backup: não serve para produção
- a API gratuita hiberna após 15 min sem tráfego e leva cerca de 1 min para voltar; o proxy do Netlify desiste em 26 s, então a primeira chamada depois da pausa falha e a tela oferece "Tentar de novo"; o limite de 3 s (0017) só vale com a API acordada
- a API usa o usuário dono do banco no Render, sem o papel restrito do `init-roles.sh`
- o repasse de Cookie, Set-Cookie e Origin pelo proxy do Netlify não é documentado; conferir com o teste de fumaça após o primeiro deploy
