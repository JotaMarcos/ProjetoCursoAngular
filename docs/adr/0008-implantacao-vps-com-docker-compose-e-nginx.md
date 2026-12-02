# 0008 · Implantação em VPS com Docker Compose e Nginx

Status: aceita
Data: 2026-12-02

## Contexto
A aplicação roda em uma VPS única, com HTTPS, banco e API em rede interna e migrations aplicadas antes da API subir. A meta de disponibilidade é de 99,5%, ainda não medida.

## Decisão
Docker Compose define quatro serviços: `db` (PostgreSQL 18), `migrate` (roda uma vez), `api` (Express) e `web` (Nginx com TLS, cabeçalhos de segurança e SPA). Imagens multi-stage, usuário não root, sistema de arquivos somente leitura e `cap_drop: ALL`. O certificado real entra por volume.

## Consequências
+ `docker compose up -d --build --wait` sobe toda a pilha
+ o `migrate` roda antes da API, e o rollback de schema é um comando
+ o Nginx só sobe depois que a API está saudável
- uma VPS é ponto único de falha; a meta de 99,5% depende de backup e de reinício automático, que não foram medidos
- a imagem multiarquitetura (amd64 e arm64) não está verificada
