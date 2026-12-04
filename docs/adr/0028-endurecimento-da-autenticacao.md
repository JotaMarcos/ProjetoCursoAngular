# 0028 · Endurecimento da autenticação após auditoria

Status: proposta
Data: 2026-12-04
Complementa: [0019](0019-perfil-aluno-cadastro-proprio-e-login-por-usuario.md), [0022](0022-login-com-google-microsoft-e-github.md)

## Contexto
Uma auditoria de segurança do código encontrou dois comportamentos de conta que precisam mudar:
- O cadastro próprio não confirma o e-mail. Alguém podia criar uma conta com o e-mail de outra pessoa e uma senha sua; quando a dona do e-mail entrasse com o Google, a conta era ligada, e a senha do atacante continuava valendo (sequestro prévio de conta, CWE-287).
- A sessão renovava o prazo a cada uso, sem limite: um token roubado e usado com frequência não expirava nunca (CWE-613).

## Decisão
- Na primeira ligação de um provedor a uma conta que tem senha, a senha deixa de valer e as sessões abertas terminam. O provedor acabou de provar quem é dona do e-mail; daí em diante a pessoa entra pelo provedor. A auditoria registra `passwordRevoked`.
- A sessão termina 7 dias após o login, mesmo em uso; a renovação nunca passa desse limite.
- Endurecimentos menores da mesma auditoria: `Cache-Control: no-store` em toda a API; `code` e `state` do retorno OAuth fora do log; destino do retorno OAuth conferido de novo; imagem de curso só local ou dos domínios liberados na CSP; chave do YouTube no cabeçalho, não na URL; resposta 404 do YouTube ao listar playlists tratada como falha, nunca como "canal vazio".

## Consequências
+ fecha o sequestro prévio de conta sem exigir envio de e-mail
+ token roubado tem vida máxima de 7 dias
- quem tinha senha e passa a usar o Google perde a senha; para voltar a ter uma, hoje só com o admin (falta "esqueci minha senha")
- quem usa o site todos os dias entra de novo a cada 7 dias

## Pendências da auditoria (não resolvidas aqui)
- Rate limit e bloqueio por IP podem estar vendo o IP do proxy do Netlify, não o do aluno: confirmar pelo log e, se for o caso, usar o IP do cliente enviado pelo Netlify com um cabeçalho secreto.
- Bloqueio da conta após falhas permite manter o admin bloqueado de propósito: trocar por atraso progressivo ou por conta e IP.
- Cadastro revela se um e-mail ou nome de usuário já existe.
- API do Render usa o usuário dono do banco: criar um papel só de leitura e escrita de dados.
