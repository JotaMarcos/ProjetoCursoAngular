---
name: nova-adr
description: Cria uma ADR no padrão do projeto. Usar quando o usuário pedir /nova-adr ou registrar uma decisão de arquitetura.
---
1. Localizar a última ADR com Glob em `docs/adr/*.md`; usar o número seguinte, com 4 dígitos.
2. Nome do arquivo: `NNNN-titulo-em-kebab-case.md`.
3. Seções obrigatórias: título `# NNNN · Título`, Status, Data, Contexto, Decisão, Consequências (+ e -).
4. Status inicial sempre `proposta`; nunca marcar `aceita` sem confirmação do usuário.
5. Se substituir outra ADR: escrever `Substitui: NNNN` na nova. Só depois do aceite, acrescentar `Substituída por: NNNN` na antiga e mudar o status dela para `substituída`. Não alterar mais nada na antiga.
6. Atualizar `docs/adr/README.md`.
7. Contexto e Decisão com no máximo 5 linhas cada; Consequências com 2 a 5 itens.
8. Responder: arquivo criado, status, pedido de revisão e aceite.
