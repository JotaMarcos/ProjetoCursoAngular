# Login com Google, Microsoft e GitHub: como configurar

Cada provedor só aparece na tela de entrada depois de configurado. Decisão técnica: [ADR 0022](adr/0022-login-com-google-microsoft-e-github.md).

## 1. Endereços de retorno

O provedor só devolve a pessoa para endereços registrados. O formato é `<PUBLIC_URL>/api/auth/oauth/<provedor>/callback`:

| Ambiente | `PUBLIC_URL` | Exemplo (Google) |
|---|---|---|
| Desenvolvimento (`npm start`) | `http://localhost:4200` | `http://localhost:4200/api/auth/oauth/google/callback` |
| Homologação (Netlify) | `https://master-bareh.netlify.app` | `https://master-bareh.netlify.app/api/auth/oauth/google/callback` |
| Produção (VPS) | `https://<seu-domínio>` | `https://<seu-domínio>/api/auth/oauth/google/callback` |

Troque `google` por `microsoft` ou `github` nos outros provedores. O endereço é o do site (Netlify), não o da API no Render: o Netlify repassa `/api` e o cookie de sessão continua na mesma origem.

## 2. Google (Gmail)

Referência oficial: [OpenID Connect do Google](https://developers.google.com/identity/openid-connect/openid-connect).

1. Abra o [Google Cloud Console](https://console.cloud.google.com/) e crie um projeto (ex.: "Master Bareh").
2. Em **Google Auth Platform** (ou **APIs e serviços > Tela de consentimento OAuth**), configure o app: nome, e-mail de suporte, público **Externo**.
3. Em **Clientes** (ou **Credenciais > Criar credenciais > ID do cliente OAuth**), escolha **Aplicativo da Web**.
4. Em **URIs de redirecionamento autorizados**, inclua os endereços de retorno da seção 1 (um por ambiente).
5. Copie o **ID do cliente** para `GOOGLE_CLIENT_ID` e a **Chave secreta do cliente** para `GOOGLE_CLIENT_SECRET`.
6. Enquanto o app estiver em **Teste**, só entram os usuários de teste cadastrados no console. Para liberar a todos, publique o app (os escopos usados, `openid email profile`, não exigem verificação adicional do Google).

## 3. Microsoft (Outlook, Hotmail, Live)

Referência oficial: [Registrar um aplicativo na plataforma de identidade da Microsoft](https://learn.microsoft.com/entra/identity-platform/quickstart-register-app).

1. Entre no [centro de administração do Microsoft Entra](https://entra.microsoft.com/). Se a sua conta não tiver um diretório, uma conta gratuita do Azure cria um.
2. **Aplicativos > Registros de aplicativo > Novo registro**.
3. Em **Tipos de conta com suporte**, escolha **Somente contas pessoais da Microsoft** (combina com `MICROSOFT_TENANT=consumers`).
4. Em **URI de Redirecionamento**, plataforma **Web**, informe o endereço de retorno. Outros ambientes entram depois em **Autenticação**.
5. Copie o **ID do aplicativo (cliente)** para `MICROSOFT_CLIENT_ID`.
6. Em **Certificados e segredos > Novo segredo do cliente**, copie o **Valor** (aparece uma única vez) para `MICROSOFT_CLIENT_SECRET`. O segredo vence: anote a data e troque antes.

## 4. GitHub

Referência oficial: [Criar um OAuth App](https://docs.github.com/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app).

1. Abra [github.com/settings/developers](https://github.com/settings/developers) > **OAuth Apps** > **New OAuth App**.
2. **Homepage URL**: o `PUBLIC_URL`. **Authorization callback URL**: o endereço de retorno.
3. Copie o **Client ID** para `GITHUB_CLIENT_ID`; em **Generate a new client secret**, copie o segredo para `GITHUB_CLIENT_SECRET`.
4. O GitHub aceita um único endereço de retorno por app: crie um app para desenvolvimento e outro para homologação.

## 5. Onde informar os valores

| Ambiente | Onde |
|---|---|
| Desenvolvimento | `master-bareh-server/.env` (`PUBLIC_URL=http://localhost:4200` e os pares de ID e segredo) |
| Docker Compose | `.env` da raiz |
| Render | Painel do serviço `master-bareh` > **Environment**. `PUBLIC_URL` já vem do `render.yaml` |

Segredos nunca entram no repositório. Depois de salvar, reinicie a API: o botão "Continuar com ..." aparece só para os provedores configurados.

## 6. Como a conta é escolhida

- Primeira entrada pelo provedor: se já existe aluno com o mesmo e-mail, a conta do provedor é ligada a ele; senão, nasce uma conta de aluno sem senha.
- Contas de administrador e editor entram só com usuário e senha.
- O provedor precisa confirmar o e-mail. Sem isso, a tela explica o motivo e oferece o cadastro com e-mail e senha.
