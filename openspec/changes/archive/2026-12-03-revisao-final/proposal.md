# Revisão final: acessibilidade, responsividade, segurança e ajuda

## Por quê
Depois de contas, login social, vitrine e painéis, faltava conferir o conjunto com ferramentas, e não só por leitura de código, e oferecer ajuda a quem tem pouca familiaridade com tecnologia.

## O quê
- Auditoria automática (axe-core) em 11 telas, nos temas claro e escuro; reflow em 320 px; ordem de tabulação e foco visível.
- Correções: contraste dos botões secundários; textos só para leitor de tela que esticavam a página de usuários no celular; foco visível nos chips de categoria; alvo maior no link "Gerenciar usuários".
- Glossário para iniciantes em `/glossario`, com busca, e link "Ajuda" na navegação.
- Verificação de dependências (`npm audit`) no front e na API.
- Aceite das ADRs 0023 e 0024; vitrine e painéis arquivados.

## Fora do escopo
- Teste com leitor de tela real (NVDA, VoiceOver) e com usuários.
- Login social com credenciais reais (depende do registro dos apps; mudança `login-social`).
