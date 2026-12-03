# Login com Google, Microsoft e GitHub

## Por quê
Boa parte do público já tem Gmail, Outlook ou GitHub e tem dificuldade para criar e lembrar mais uma senha. Entrar com a conta que a pessoa já usa reduz o atrito do cadastro (0019).

## O quê
- OAuth 2.0 com PKCE, `state` e `nonce`; Google e Microsoft por OpenID Connect; GitHub pela API.
- Tabela `user_identities`; aluno criado sem senha ou ligado ao aluno de mesmo e-mail verificado; equipe e conta demo ficam de fora.
- Botões "Continuar com ..." nas telas de entrada e de cadastro; mensagens em linguagem simples para cada falha.
- Passo a passo para registrar os apps (`docs/login-social.md`); variáveis no Compose, no `render.yaml` e nos `.env.example`.

## Fora do escopo
- Desligar a conta do provedor pela interface e definir senha para conta criada por provedor.
- Contas de organização Microsoft (trabalho ou escola).

## ADRs relacionadas
- 0022 (login com provedores)
