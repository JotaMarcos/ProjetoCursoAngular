# Design system do Master Bareh

Fonte da verdade: [`src/design-system.css`](../src/design-system.css), importado por [`src/styles.css`](../src/styles.css) depois do Bootstrap 5.3. Os componentes usam as classes do Bootstrap; os tokens `--mb-*` redefinem as variáveis dele.

## Identidade

| Pilar | Expressão visual |
|---|---|
| Tecnologia e inovação | Índigo na ação principal, links, foco e paginação |
| Negócio e mercado | Azul-marinho na navegação; verde-petróleo (crescimento) em sucesso e cadastro |
| Educação | Âmbar nas avaliações, no código do curso e no selo de destaque |

O cabeçalho da lista (`.mb-hero`) une os três num gradiente marinho, índigo e verde-petróleo. A marca (`.mb-brand-mark`) é um capelo em fundo índigo e verde-petróleo.

## Tokens

### Cores (tema claro / escuro)

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `--mb-brand-navy` | `#0f172a` | `#0f172a` | Navegação |
| `--mb-brand-indigo` | `#4338ca` | `#a5b4fc` | Ação principal, links, foco |
| `--mb-brand-indigo-strong` | `#3730a3` | `#c7d2fe` | Hover e ativo |
| `--mb-brand-indigo-soft` | `#e0e7ff` | `#1e1b4b` | Hover de linha e paginação |
| `--mb-brand-teal` | `#0f766e` | `#5eead4` | Sucesso, cadastrar |
| `--mb-brand-amber` | `#d97706` | `#fbbf24` | Estrelas (elemento gráfico) |
| `--mb-brand-amber-text` | `#92400e` | `#fde68a` | Texto em âmbar (código, selo) |
| `--mb-danger` | `#b91c1c` | `#fca5a5` | Exclusão e erro |
| `--mb-surface` | `#f8fafc` | `#0b1120` | Fundo da página |
| `--mb-surface-raised` | `#ffffff` | `#111827` | Cartões, tabelas, campos |
| `--mb-text` | `#0f172a` | `#e2e8f0` | Texto |
| `--mb-text-muted` | `#475569` | `#94a3b8` | Texto secundário |

### Contraste medido (WCAG 2.2)

| Par | Razão | Mínimo |
|---|---:|---:|
| Texto / fundo (claro) | 17,06 | 4,5 |
| Texto secundário / fundo (claro) | 7,24 | 4,5 |
| Branco / índigo (botão primário) | 7,90 | 4,5 |
| Índigo / fundo (link, claro) | 7,55 | 4,5 |
| Branco / verde-petróleo | 5,47 | 4,5 |
| Branco / vermelho | 6,47 | 4,5 |
| Âmbar texto / âmbar suave | 6,37 | 4,5 |
| Link inativo da navegação | 12,02 | 4,5 |
| Estrela âmbar / fundo claro | 3,19 | 3,0 (gráfico) |
| Texto / fundo (escuro) | 15,27 | 4,5 |
| Texto secundário / fundo (escuro) | 7,34 | 4,5 |
| Índigo / fundo (link, escuro) | 9,45 | 4,5 |
| Estrela âmbar / fundo (escuro) | 10,63 | 3,0 (gráfico) |
| Aviso âmbar (`.mb-text-warning`) / superfície (claro) | 7,09 | 4,5 |
| Aviso âmbar / superfície (escuro) | 14,20 | 4,5 |
| Verde-petróleo (`.mb-text-success`) / superfície (claro) | 5,47 | 4,5 |

| Botão secundário contornado (texto `--mb-text-muted`) / fundo da página (claro) | 7,24 | 4,5 |
| Botão secundário contornado / superfície (escuro) | 6,92 | 4,5 |
| Botão secundário cheio: superfície sobre `--mb-text-muted` (claro / escuro) | 7,58 / 6,92 | 4,5 |

Toda cor nova entra com o cálculo de contraste nesta tabela. O cinza padrão do Bootstrap (`#6c757d`) não entra: mede 3,78:1 no tema escuro e 4,48:1 no fundo claro da página; `.btn-secondary` e `.btn-outline-secondary` usam os tokens de texto.

### Paletas de destaque (ADR 0027)

Escolhidas no painel "Aparência" e aplicadas por `data-mb-accent` no `<html>`. Cada uma troca só `--mb-brand-indigo` (ação, links, foco), `-strong` (hover), `-soft` (fundo de chip) e `--mb-chart-series`. Alto contraste também iguala o texto secundário ao principal, reforça as bordas e sublinha os links. Medido em 2026-12-04 (WCAG 2.x), menor valor de cada paleta:

| Paleta | Claro (cor / forte / suave / gráfico) | Escuro | Menor contraste claro | Menor contraste escuro |
|---|---|---|---|---|
| Índigo (padrão) | `#4338ca` / `#3730a3` / `#e0e7ff` / `#4338ca` | `#a5b4fc` / `#c7d2fe` / `#1e1b4b` / `#818cf8` | 6,41 (cor sobre chip) | 5,95 (gráfico) |
| Verde-azulado | `#0f766e` / `#115e59` / `#ccfbf1` / `#0f766e` | `#5eead4` / `#99f6e4` / `#042f2e` / `#2dd4bf` | 4,86 (cor sobre chip) | 9,53 (gráfico) |
| Âmbar | `#b45309` / `#92400e` / `#fef3c7` / `#b45309` | `#fbbf24` / `#fde68a` / `#422006` / `#f59e0b` | 4,51 (cor sobre chip) | 8,26 (gráfico) |
| Alto contraste | `#1e3a8a` / `#172554` / `#dbeafe` / `#1e3a8a` | `#fde047` / `#fef08a` / `#1c1917` / `#fde047` | 8,49 (cor sobre chip) | 13,27 (cor sobre chip) |

Conferências por paleta e modo: texto/link sobre o fundo e sobre o cartão, hover sobre o cartão, texto do botão sobre a cor e sobre o hover, cor sobre o fundo suave (4,5:1 cada) e gráfico sobre o cartão (3:1). O Âmbar no claro passa com folga mínima (4,51 sobre o chip): qualquer ajuste nele exige nova medição.

### Auditoria

Conferido em 2026-12-03, nos temas claro e escuro, em 11 telas (vitrine, curso, entrar, criar conta, glossário, meu painel, meus cursos, painel do administrador, gerenciar cursos, cadastrar curso, usuários): axe-core (WCAG 2.0, 2.1 e 2.2, A e AA, e boas práticas) sem violações; nenhuma rolagem horizontal em 320 px (WCAG 1.4.10); foco visível em toda a ordem de tabulação (WCAG 2.4.7), incluindo os cartões (contorno no cartão por `:focus-within`). Leitor de tela real (NVDA, VoiceOver) ainda não testado.

### Tipografia, forma, elevação e movimento

| Token | Valor | Observação |
|---|---|---|
| `--mb-font-sans` | `system-ui`, Segoe UI, Roboto... | Fontes do sistema: sem download e compatível com a CSP `font-src 'self'` |
| `--mb-font-mono` | `ui-monospace`, Cascadia Code... | Código do curso |
| `--mb-font-weight-heading` | 700 | Títulos com `letter-spacing` de -0,015em |
| `--mb-radius-sm` / `--mb-radius` / `--mb-radius-lg` | 0,375 / 0,625 / 1 rem | Campos, botões, cartões |
| `--mb-shadow-sm` / `--mb-shadow` | duas elevações | Cartões; cabeçalho |
| `--mb-duration` / `--mb-easing` | 150 ms, `cubic-bezier(0.2, 0, 0, 1)` | Zerados com `prefers-reduced-motion` |

Espaçamento: escala do Bootstrap (`.p-*`, `.m-*`, `.gap-*`), sem valores avulsos.

## Componentes

| Componente | Variantes | Estados | Acessibilidade |
|---|---|---|---|
| Botão | `btn-primary` (ação principal), `btn-success` (criar), `btn-outline-primary` (editar), `btn-outline-danger` (excluir), `btn-outline-secondary` (cancelar) | hover, ativo, foco visível, desabilitado, carregando (spinner + "Salvando...") | `type` sempre explícito; ícones com `aria-hidden`; ação por item com `aria-label` ("Excluir Angular: CLI") |
| Campo de formulário | texto, número, data, URL, área de texto | inválido só depois de tocado ou do envio | `label for`; `aria-describedby` para ajuda e erro; obrigatório marcado com * e explicado no topo |
| Busca | campo com ícone e botão Limpar | carregando (`aria-busy`), vazio, erro com "Tentar de novo" | `role="search"`; total anunciado em `role="status"` |
| Lista de cursos | tabela (md+) e cartões (< md) | hover de linha | `caption` oculta, `th scope="col"`; imagem decorativa com `alt=""` |
| Avaliação | estrelas com meia estrela | | `role="img"` com "Avaliação 4,5 de 5" |
| Paginação | até 5 números + Anterior e Próxima | atual, desabilitado | `nav aria-label`; `aria-current="page"` |
| Navegação | marca + links + usuário | link ativo sublinhado | `aria-label="Navegação principal"`; menu recolhível com `aria-expanded` |
| Aviso | sucesso, erro, atenção | | `role="alert"` para erro; `aria-live="polite"` para sucesso |
| Painel de entrada (`.mb-auth` + `.mb-auth-panel`) | entrar, criar conta | | Um `h1` por tela; campos `form-control-lg`; até 28 rem de largura, ocupa a tela toda no celular |
| Botão de provedor (`.mb-provider-button`) | Google, Microsoft, GitHub | hover, foco visível | Link comum (`<a href>`), texto "Continuar com ..." com o serviço conhecido entre parênteses (Gmail, Outlook); ícone da marca com `aria-hidden`; mesmo estilo neutro para todos, sem cor nova |
| Separador "ou" (`.mb-auth-divider`) | | | `role="presentation"`; a alternativa (demonstração, provedores) tem texto próprio |
| Mostrar senha (`.mb-password-toggle`) | | mostrando, oculta | Texto visível ("Mostrar"/"Ocultar") além do ícone; `aria-pressed` e `aria-controls`; alvo de 44 px (WCAG 2.5.8) |
| Ajuda do campo | dica, aviso (`.mb-text-warning`), ok (`.mb-text-success`) | | Ligada por `aria-describedby`; mudanças em `aria-live="polite"` (Caps Lock, caracteres que faltam) |
| Filtro em chip (`.mb-chip`) | normal, ativo | hover, foco visível, ativo (índigo com texto claro) | `<button>` com `aria-pressed`; quantidade de cursos só para leitor de tela; alvo de 44 px; quebra linha em vez de rolar na horizontal |
| Cartão de curso (`app-course-card`, `.mb-course-card`) | com ou sem categoria, gratuito ou pago | hover e foco elevam o cartão; contorno índigo no foco | Título `h2` ou `h3` com link que cobre o cartão (`stretched-link`); capa decorativa com `alt=""`; nota em número (`.mb-rating-number`) além das estrelas; subtítulo em até 2 linhas; movimento desligado com `prefers-reduced-motion` |
| Selo "Gratuito" (`.mb-badge-free`) | | | Texto, não só cor; branco sobre verde-petróleo (5,47:1) |
| Barra de progresso | normal, fina (`.mb-progress-thin`) | | Índigo da marca; `role="progressbar"` com `aria-valuenow` e `aria-label` com o nome do curso; percentual também em texto |
| Indicador (`.mb-stat`) | estático, link (`.mb-stat-link`) | hover e foco com borda índigo no link | Rótulo, valor (números tabulares) e nota em linhas separadas; o número nunca depende de cor |
| Gráfico de colunas (`app-column-chart`) | uma série por dia | ponteiro ou setas escolhem o dia; faixa de destaque e coluna ativa | Um único alvo focável (`tabindex="0"`) com setas, Home e End; leitura do dia em texto (`aria-live`); nome acessível com o total; tabela em "Ver os dados em tabela"; eixo e textos em cores de texto, nunca na cor da série |
| Barras horizontais (`app-bar-list`) | uma série | | Lista ordenada; nome e valor escritos (o valor não depende de hover); ponta de 4 px, base reta |
| Painel Aparência (`app-appearance-menu`, `.mb-appearance-panel`) | aberto, fechado | escolha atual marcada | Botão com `aria-expanded` e `aria-controls`; dois `fieldset` com `legend`; escolha anunciada em `aria-live="polite"`; Esc fecha e devolve o foco; segue o tema da página mesmo dentro da navegação escura |
| Player de aula (`.mb-player`) e lista de aulas (`.mb-lessons`, `.mb-lesson-button`) | aula atual, demais | atual com barra lateral e `aria-current` | `iframe` do `youtube-nocookie` com `title` "Aula N: título", `sandbox` sem `allow-top-navigation`; botões de 44 px; duração em formato de relógio |
| Crédito ao autor (`#autor`, `.mb-youtube-mark`) | curso do YouTube | | Nome do canal como link (abre em outra aba, avisado ao leitor de tela) e "Ver no YouTube"; o curso do YouTube não mostra nota ("Sem avaliações") |

### Cores de gráfico

Uma série por gráfico, sem legenda (o título diz o que é). Validada com o validador de paleta da visualização de dados (faixa de luminosidade, croma e contraste de elemento gráfico).

| Token | Claro | Escuro | Contraste com a superfície |
|---|---|---|---|
| `--mb-chart-series` | `#4338ca` sobre `#ffffff` | `#818cf8` sobre `#111827` | acima de 3:1 nos dois (elemento gráfico) |

O índigo de texto do tema escuro (`#a5b4fc`) fica fora da faixa de luminosidade para marcas de gráfico; por isso o gráfico usa um tom abaixo.

## Padrões

- **Página:** título `h1` único; trilha de navegação nos formulários; link "Pular para o conteúdo" antes da navegação.
- **Responsivo (mobile first):** cartões abaixo de 768 px, tabela a partir disso; nenhum conteúdo com rolagem horizontal no celular.
- **Tema:** "Conforme o dispositivo" (padrão, acompanha `prefers-color-scheme`), claro ou escuro, mais a cor de destaque (`data-mb-accent`), escolhidos no painel Aparência e aplicados antes do primeiro desenho por `src/assets/theme-init.js` (ADR 0027). A navegação é sempre escura.
- **Textos:** português, sem travessão; mensagens dizem o que aconteceu e o que fazer.
- **Entrada e cadastro (qualquer nível de experiência):** um único campo aceita e-mail ou nome de usuário; exemplos concretos ("maria@gmail.com"); senha com contagem de caracteres que faltam, em vez de medidor de força; aviso de Caps Lock; nome de usuário sugerido a partir do nome; o botão de envio nunca fica desabilitado sem explicação, os erros aparecem ao enviar.

## Do Figma para o código

Regras para transformar uma tela desenhada no Figma em código deste projeto. O design é referência visual; o código final usa o que já existe aqui.

**1. Antes de escrever, procure o que já existe**

| No Figma aparece | No código use |
|---|---|
| Botão de ação, contornado, perigo | `btn btn-primary`, `btn-outline-primary`, `btn-outline-danger` (tabela de Componentes) |
| Cartão de curso | `<app-course-card [course] [headingLevel]>` (`CourseCardModule`), nunca um cartão novo |
| Estrelas de avaliação | `<app-star [rating]>` (`StarModule`); com `null` mostra "Sem avaliações" |
| Gráfico de colunas ou barras | `<app-column-chart>` e `<app-bar-list>` (`ChartsModule`); nada de biblioteca de gráficos |
| Indicador numérico (KPI) | `.mb-stat` com `.mb-stat-label`, `.mb-stat-value`, `.mb-stat-note` |
| Chips de filtro | `<button class="mb-chip" [attr.aria-pressed]>` |
| Faixa de destaque no topo | `.mb-hero` (gradiente `--mb-gradient-hero`) |
| Painel centralizado de formulário | `.mb-auth` + `.mb-auth-panel` |
| Grade, espaçamento, tipografia | Utilitários do Bootstrap 5.3 (`row`, `col-*`, `g-*`, `gap-*`, `p-*`, `m-*`, `h1` a `h6`, `fs-*`, `fw-*`) |
| Ícone | Font Awesome já instalado (`fa-solid`, `fa-regular`, `fa-brands`), sempre com `aria-hidden="true"` e texto ao lado |

**2. Cores, sombras, cantos e movimento vêm dos tokens**
- Cor do Figma vira o token mais próximo de `--mb-*` (tabela de Cores) ou a classe do Bootstrap que já usa o token. Nunca hexadecimal no componente.
- Cor de ação é sempre `--mb-brand-indigo` e derivados: é ela que muda com a cor de destaque escolhida pela pessoa. Cor fixa de ação quebra o painel Aparência.
- Cor realmente nova só entra com contraste medido no claro e no escuro, registrado em "Contraste medido", e em cada paleta de destaque se for cor de ação.
- Cantos `--mb-radius-sm`, `--mb-radius`, `--mb-radius-lg`; sombras `--mb-shadow-sm`, `--mb-shadow`; transição `--mb-duration` com `--mb-easing`, desligada em `prefers-reduced-motion`.
- Fonte: a do sistema (`--mb-font-sans`). Fonte do Figma que não seja do sistema não entra (CSP `font-src 'self'`, sem download).

**3. O design de uma só cor de tema não basta**
- Toda tela é conferida no claro, no escuro e nas quatro paletas. Se o Figma só tem o claro, o escuro sai dos tokens, nunca de cores inventadas.
- Celular primeiro: o layout de 320 px não pode rolar na horizontal; tabela vira cartões abaixo de 768 px.

**4. Imagens e conteúdo externo**
- Ícones e ilustrações do design vão para `src/assets/` (SVG de preferência). Imagem decorativa tem `alt=""`.
- Imagem ou `iframe` de outro domínio só se o domínio estiver na CSP (`netlify.toml` e `deploy/web/security-headers.conf`): hoje Wikimedia, `i.ytimg.com` e o player `youtube-nocookie.com`.
- Nada de script inline nem `style` com JavaScript de terceiros.

**5. Acessibilidade não vem do Figma: é do código**
- Um `h1` por tela, títulos em ordem, `label` em todo campo, foco visível, alvos de 44 px, texto que não depende só de cor.
- Estado que muda sem recarregar é anunciado (`role="status"` ou `aria-live`).
- Textos em português, sem travessão; mensagem diz o que aconteceu e o que fazer.

**6. Estrutura Angular**
- Componente novo é declarado no NgModule da funcionalidade (`standalone: false`, `ChangeDetectionStrategy.Eager`), com `@if` e `@for` no template.
- Estilo reutilizável vai para `src/design-system.css` com prefixo `.mb-` e entra na tabela de Componentes; estilo de uma tela só fica no CSS do componente.
- Antes de concluir: `npm run lint`, `npm test -- --watch=false`, `npm run build` e a auditoria axe da tela nos temas claro e escuro.

## Faça e não faça

| Faça | Não faça |
|---|---|
| Usar `var(--mb-*)` ou a classe do Bootstrap | Escrever cor em hexadecimal em componente |
| Um botão primário por tela | Dois botões primários lado a lado |
| Anunciar mudança de lista em `role="status"` | Mudar a lista em silêncio |
| `alt=""` em imagem decorativa ao lado do nome | Repetir o nome do curso no `alt` |
