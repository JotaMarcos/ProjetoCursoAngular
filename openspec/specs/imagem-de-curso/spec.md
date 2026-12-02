# Imagem de curso

Como o sistema funciona hoje. Mudanças entram como delta em `openspec/changes/`. A decisão de como a busca se comporta sob carga está na ADR 0011, e a proposta de segundo plano, na ADR 0013.

### Requisito: busca automática na criação
Quando `imageUrl` é omitida, a API busca na Wikipedia em português e em inglês. Os termos são tentados em ordem: nome completo, tecnologia principal (antes do `:`) e primeira palavra. Palavras genéricas de nome de curso são ignoradas.

#### Cenário: nome com tecnologia
- Dado o curso "Angular: Signals" sem `imageUrl`
- Quando o curso é cadastrado
- Então a busca tenta "Angular Signals" e, sem resultado relevante, "Angular"

### Requisito: relevância
O título do artigo precisa ser o assunto do curso. Desambiguações de tecnologia vencem as demais, e artigos de outro sentido são descartados.

#### Cenário: homônimo fora da tecnologia
- Dado o curso "Python para Iniciantes"
- Quando a busca encontra "Monty Python" e "Python (gênero)"
- Então ambos são descartados

### Requisito: fonte segura
Só imagens HTTPS dos hosts da Wikimedia são aceitas. Parâmetros de rastreio da URL são removidos.

### Requisito: imagem padrão como fallback
Sem resultado relevante, sem internet ou com a Wikipedia indisponível, o curso recebe a imagem padrão. O cadastro nunca falha por causa da imagem.

#### Cenário: Wikipedia fora do ar
- Dado que a Wikipedia não responde em 6 segundos
- Quando um curso sem `imageUrl` é cadastrado
- Então o curso é salvo com a imagem padrão

### Requisito: cache em memória
Os resultados ficam em cache de até 500 entradas por processo. Resultados sem correspondência também são guardados; exceções não são.

### Requisito: desligar a busca
Com `IMAGE_SEARCH=off`, a API não consulta a Wikipedia e usa sempre a imagem padrão.
