# Canais candidatos · Catálogo a partir do YouTube

Rascunho para aprovação. Nenhum canal entra no catálogo sem aceite do responsável pelo projeto. Os endereços vêm das fontes indicadas e ainda precisam ser conferidos no próprio YouTube; as playlists de cada canal serão listadas pela YouTube Data API v3, não à mão.

## Como a lista vira mais de 1000 cursos
1. Aprovar os canais abaixo (e acrescentar os que faltam).
2. Com a chave da YouTube Data API, a importação lista as playlists públicas de cada canal, com aulas, duração e miniaturas.
3. Entram só playlists completas, em português, com um número mínimo de aulas (a definir); cada uma vira um curso com crédito e link para o canal.
4. A categoria vem de palavras-chave do título e da descrição; o que ficar incerto vai para revisão do admin.

## Canais citados pelo responsável
| Canal | Endereço | Situação |
|---|---|---|
| DevDojo | https://www.youtube.com/channel/UCjF0OccBT05WxsJb2zNkL4g | endereço da fonte [1] |
| Loiane Groner | https://www.youtube.com/user/Loianeg | endereço da fonte [1] |
| "UchoaMaster" | não encontrado | confirmar o nome ou o link |

## Desenvolvimento e TI e software (fonte [1])
| Canal | Endereço | Temas |
|---|---|---|
| Curso em Vídeo | https://www.youtube.com/user/cursosemvideo | Python, JavaScript, HTML, Java, SQL, PHP |
| Algaworks | https://www.youtube.com/user/algaworks | HTML5, CSS, Angular |
| Bóson Treinamentos | https://www.youtube.com/user/bosontreinamentos | redes, bancos de dados, Java, Python, SQL, Linux |
| Canal do Código | https://www.youtube.com/channel/UCvtP8QFmYE9zpDrxxhFEwTg | estruturas de dados, lógica, Java |
| Canal dotNET | https://www.youtube.com/channel/UCIahKJr2Q50Sprk5ztPGnVg | .NET |
| CaveiraTech | https://www.youtube.com/caveiratech2 | Python, segurança, Node.js, Docker |
| CollabCode | https://www.youtube.com/channel/UCVheRLgrk7bOAByaQ0IVolg | JavaScript, React |
| Como Programar Melhor | https://www.youtube.com/channel/UCwUtX5abMMaL8KkryVJx09w | C#, .NET |
| DevMasterTeam | https://www.youtube.com/channel/UCkDJEKQpbxY9LFUwfEKNRbQ | Java, Android, Kotlin, Git |
| DevMedia | https://www.youtube.com/channel/UClBrpNsTEFLbZDDMW1xiOaQ | desenvolvimento em geral |
| G-Tech | https://www.youtube.com/channel/UCAf9hyf52WQe1oTRhrtpCBw | Java, C, C++, PHP |
| Guia do Programador | https://www.youtube.com/channel/UC_issB-37g9lwfAA37fy2Tg | Python, Django, Node.js, SQL |
| Hugo Vasconcelos | https://www.youtube.com/user/tutoriais01 | C#, SQL, Android, Java |
| Linguagem C Programação Descomplicada | https://www.youtube.com/user/progdescomplicada | C, estruturas de dados |
| Node Studio Treinamentos | https://www.youtube.com/channel/UCZZ0NTtOgsLIT4Skr6GUpAw | HTML, CSS, PHP |
| Portal Programando | https://www.youtube.com/PortalProgramando | algoritmos |
| Programe seu futuro | https://www.youtube.com/channel/UC9XRXKkGgCXQ2oDbjI7JEBg | C, estruturas de dados |
| Python Café | https://www.youtube.com/channel/UC70mr11REaCqgKke7DPJoLg | Python, POO |
| RBtech | https://www.youtube.com/user/RBTechinfo | lógica, PHP, Android, JavaScript |
| TreinaWeb | https://www.youtube.com/user/TreinaWeb | web, desktop, mobile |
| Tiago Matos | https://www.youtube.com/user/tiagomatosweb | Vue.js, Laravel |
| William Justen Cursos | https://www.youtube.com/channel/UCa12brLWzCqnxN0KOyjfmJQ | HTML, CSS, JavaScript, React |
| Zurubabel | https://www.youtube.com/channel/UCqWo_iZvIALqgmXkzJ8S0Sg | Java, Python, IA |
| Universo Discreto | https://www.youtube.com/channel/UCEn6kONg6EC_Ylh0RlInsMw | ciência da computação, IA |
| All Electronics | https://www.youtube.com/user/AllEletronicsGR | lógica digital, Arduino |
| Uniday Studio | https://www.youtube.com/c/UnidayStudio | jogos, Blender |

## Ampliação de 2026-12-04 (aprovada pelo responsável)
Canais de conteúdo misto entram com filtro de título (`titleIncludes`): só viram curso as playlists com palavras como "curso", "aula", "do zero" ou "completo". O endereço é o @handle ou o usuário conhecido e ainda não foi conferido pela API: um endereço errado só gera aviso no log da sincronização ("Canal do YouTube não sincronizado") e não retira nada.

| Canal | Endereço | Categoria padrão | Filtro |
|---|---|---|---|
| Rocketseat | @rocketseat | desenvolvimento | palavras de curso |
| Código Fonte TV | @codigofontetv | desenvolvimento | palavras de curso |
| Univesp | usuário univesptv [2] | TI e software | disciplinas que cabem nas categorias (algoritmos, banco de dados, estatística, administração, contabilidade...) |
| Hashtag Treinamentos | @HashtagTreinamentos [3] | dados | palavras de curso e "Nível Básico/Intermediário/Avançado" |
| Karine Lago | @KarineLago | produtividade | palavras de curso |
| EBAC | @ebaconline | design | palavras de curso |
| Neil Patel Brasil | @NeilPatelBrasil [4] | marketing | palavras de curso |
| RD Station | @rdstation [4] | marketing | palavras de curso |
| Me Poupe! | @MePoupe | finanças | palavras de curso |
| Banco Central do Brasil | @bancocentraldobrasil | finanças | palavras de curso |

### Resultado da primeira sincronização (2026-12-04, homologação)
1.189 cursos importados de 30 canais. Conferência dos canais sem nenhum curso, pela página pública de cada um:

| Canal | Situação | Ação |
|---|---|---|
| CaveiraTech | `@caveiratech2` não existe | endereço corrigido para `@caveiratech` |
| Neil Patel Brasil, RD Station | endereços não existem | retirados da lista |
| Karine Lago | a playlist de curso se chama "Minicurso Gratuito de Power BI" | "minicurso" e "minicursos" entram nas palavras de curso |
| Rocketseat, Código Fonte TV | playlists são coleções por tema, não cursos | mantidos com o filtro; nada entra até haver playlist de curso |
| Banco Central do Brasil | nenhuma playlist de curso visível | mantido com o filtro |
| All Electronics | usuário antigo não confirmado | mantido; falha só gera aviso |
| Sebrae (`UCBqosmarVhVAKYXGVt1JvnA`) | guias completos de vendas, Instagram, marketplaces, preço e gestão financeira | **acrescentado** (categoria padrão negócios) |

"Instagram", "marketplace", "loja virtual" e "e-commerce" passam a indicar Marketing no título.

## Áreas ainda fracas
Design (UX, Figma) e Finanças: a busca não achou canal brasileiro com playlists de curso completo confirmadas. Acrescentar canal a canal conforme a contagem da primeira sincronização.

## Fontes
[1] https://github.com/tanure/youtube-br-desenvolvimento (lista colaborativa; algumas entradas podem estar desatualizadas)
[2] https://univesp.br/sites/58f6506869226e9479d38201/assets/688cc8e87c1bd13e5ed0c948/Boletim_Univesp_2025_.pdf
[3] https://www.hashtagtreinamentos.com/?p=84326 (playlist "[Excel] Nível Avançado")
[4] https://neilpatel.com/br/blog/cursos-de-marketing-digital-online/
