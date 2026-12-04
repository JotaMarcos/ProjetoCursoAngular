# 0027 · Temas claro, escuro, do dispositivo e personalizado

Status: aceita
Data: 2026-12-04

## Contexto
Hoje o site segue só a preferência do sistema operacional (`prefers-color-scheme`, em `app.component.ts`). Quem usa o celular no escuro mas prefere ler no claro, ou quem enxerga melhor com mais contraste, não tem escolha. O pedido é oferecer tema claro, escuro, conforme o dispositivo e personalizado, para pessoas com qualquer nível de familiaridade com tecnologia.

Restrições:
- Todo par de cores precisa de contraste WCAG AA medido e registrado em `docs/design-system.md`.
- A CSP tem `script-src 'self'`: nada de script inline no `index.html`, a técnica usual para aplicar o tema antes do primeiro desenho da página.
- Visitante sem conta também precisa escolher, e a escolha não pode depender da API (que hiberna no plano gratuito).

## Opções consideradas

**Onde guardar a escolha**

| Opção | Complexidade | Funciona sem conta | Vale em outro aparelho |
|---|---|---|---|
| A. Só o sistema (como hoje) | nenhuma | sim | não se aplica |
| B. `localStorage` no navegador | baixa | sim | não |
| C. Preferência na conta, no banco | média (migration, rota, sessão) | não | sim |

**O que é "personalizado"**

| Opção | Risco de acessibilidade | Manutenção |
|---|---|---|
| D. Seletor livre de cor | alto: a pessoa pode escolher texto ilegível | baixa no código, alta no suporte |
| E. Paletas prontas, cada uma validada no claro e no escuro | nenhum: só entra paleta com contraste medido | média: cada paleta nova exige medição |
| F. CSS enviado pelo usuário | alto e com risco de segurança | alta |

## Decisão
- **Modo de cor com três escolhas:** "Conforme o dispositivo" (padrão), "Claro" e "Escuro". O modo do dispositivo continua acompanhando a mudança do sistema em tempo real.
- **Personalizado = cor de destaque entre paletas prontas** (opção E): Índigo (padrão atual), Verde-azulado, Âmbar e Alto contraste. Cada paleta redefine só os tokens de marca e de ação (`--mb-brand-*`, foco, gráficos) e entra com a tabela de contraste no claro e no escuro. Alto contraste também reforça bordas e sublinha links.
- **A escolha fica no `localStorage`** (opção B), sem dado pessoal. Sincronizar com a conta fica para depois, se houver pedido.
- **Sem piscar o tema errado:** um arquivo estático `theme-init.js`, servido pelo próprio site e carregado no `<head>` antes do CSS, aplica `data-bs-theme` e `data-mb-accent` antes do primeiro desenho. É permitido pela CSP (`'self'`); o Angular depois só lê e atualiza o mesmo estado.
- **Onde escolher:** um botão "Aparência" na navegação abre um painel com dois grupos de opções (`radiogroup` com rótulos em texto, não só cor), acessível por teclado e com a escolha anunciada ao leitor de tela.
- `forced-colors` (modo de alto contraste do Windows) segue respeitado: o site não força cores quando o sistema assume.

## Consequências
+ qualquer pessoa escolhe como ler, inclusive sem conta e com a API dormindo
+ nenhuma combinação ilegível é possível: só existem paletas medidas
+ o tema aparece certo desde o primeiro desenho, sem relaxar a CSP
- a escolha não acompanha a pessoa em outro aparelho
- cada paleta nova custa a medição de contraste nos dois modos
- um script a mais no `<head>`, bloqueante, de poucas linhas; precisa continuar pequeno

## Próximos passos (se aceita)
1. `public/theme-init.js` e referência no `index.html`; teste de que nenhum script inline foi adicionado.
2. `ThemeService` (signal com modo e paleta, `localStorage`, escuta de `prefers-color-scheme`) com testes.
3. Painel "Aparência" na navegação, com teclado, foco e anúncio da escolha.
4. Tokens das paletas em `src/design-system.css` e tabela de contraste em `docs/design-system.md`.
5. Auditoria axe em todas as telas, para cada paleta nos dois modos, e reflow em 320 px.
6. Spec da capacidade em `openspec/specs/aparencia/` e mudança `openspec/changes/temas/`.
