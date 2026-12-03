# Ajuda

Como o sistema funciona hoje. Mudanças entram como delta em `openspec/changes/`.

### Requisito: glossário para iniciantes
A página `/glossario`, pública e acessível pelo link "Ajuda" da navegação, explica em linguagem simples os termos que aparecem no site (conta, entrar, nome de usuário, senha forte, entrar com outra conta, matrícula, progresso, painel) e termos básicos de tecnologia (front-end, back-end, API, HTTP, JSON, banco de dados, autenticação, criptografia). Cada termo traz um exemplo do próprio Master Bareh.

#### Cenário: procurar uma palavra
- Quando a pessoa digita "matricula" no campo de busca
- Então aparece só o termo "Matrícula", sem diferenciar acentos nem maiúsculas, e a quantidade encontrada é anunciada ao leitor de tela

#### Cenário: nada encontrado
- Quando a busca não encontra nenhum termo
- Então a página diz isso e oferece "veja todas"
