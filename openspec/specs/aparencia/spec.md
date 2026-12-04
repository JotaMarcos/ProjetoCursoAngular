# Aparência

Como o sistema funciona hoje. Mudanças entram como delta em `openspec/changes/`.

### Requisito: modo de cor e cor de destaque (ADR 0027)
O botão "Aparência" da navegação abre um painel com dois grupos de opções: modo de cor ("Conforme o dispositivo", padrão; "Claro"; "Escuro") e cor de destaque ("Índigo (padrão)", "Verde-azulado", "Âmbar", "Alto contraste"). A escolha vale na hora, é anunciada ao leitor de tela e fica guardada no navegador, sem conta e sem chamar a API. Só existem paletas com contraste WCAG AA medido nos dois modos.

#### Cenário: conforme o dispositivo
- Dado o modo "Conforme o dispositivo"
- Quando o sistema operacional troca de claro para escuro
- Então o site troca junto, sem recarregar

#### Cenário: escolha guardada
- Quando a pessoa escolhe "Escuro" e "Alto contraste" e volta ao site depois
- Então o site abre já escuro e em alto contraste, sem mostrar antes o tema errado

#### Cenário: navegador sem armazenamento
- Dado um navegador que bloqueia o armazenamento local
- Então o site funciona com o padrão e a escolha vale até fechar a página

#### Cenário: teclado
- Quando a pessoa abre o painel pelo teclado e aperta Esc
- Então o painel fecha e o foco volta ao botão "Aparência"
