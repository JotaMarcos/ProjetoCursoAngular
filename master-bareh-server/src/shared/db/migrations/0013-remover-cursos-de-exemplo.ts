import { sql, type Kysely } from 'kysely';

// Retira do catálogo os 16 cursos de exemplo (0005 e 0011): o catálogo real vem do YouTube (ADR 0026).
// O cadastro manual continua igual, com preço (0 é "Gratuito"), avaliação, código, nível e categoria,
// para cursos próprios pagos ou gratuitos. Matrículas nesses cursos saem junto (ON DELETE CASCADE).
// O down devolve os cursos como estavam depois da 0011; os testes de integração o usam como massa de dados.

interface SampleCourse {
  code: string;
  category: string;
  level: 'iniciante' | 'intermediario' | 'avancado' | 'todos';
  name: string;
  headline: string;
  description: string;
  price: number;
  rating: number;
  duration: number;
  releaseDate: string;
  imageUrl: string;
}

const category = (slug: string) => `/assets/images/categorias/${slug}.svg`;
const angular = 'Neste curso, os alunos irão obter um conhecimento aprofundado sobre os recursos disponíveis';

const SAMPLE_COURSES: SampleCourse[] = [
  { code: 'XLF-1212', category: 'desenvolvimento', level: 'iniciante', name: 'Angular: CLI', headline: 'Crie, gere e publique projetos Angular pela linha de comando.', description: 'Neste curso, os alunos irão obter um grande conhecimento nos principais recursos do CLI.', price: 12.99, rating: 3, duration: 120, releaseDate: '2019-11-02', imageUrl: '/assets/images/cli.png' },
  { code: 'DWQ-3412', category: 'desenvolvimento', level: 'intermediario', name: 'Angular: Forms', headline: 'Formulários com validação, mensagens de erro e boa acessibilidade.', description: `${angular} no módulo de Forms.`, price: 24.99, rating: 3.5, duration: 80, releaseDate: '2019-11-04', imageUrl: '/assets/images/forms.png' },
  { code: 'QPL-0913', category: 'desenvolvimento', level: 'intermediario', name: 'Angular: HTTP', headline: 'Consuma APIs REST com HttpClient, tratamento de erros e testes.', description: `${angular} no módulo de HTTP.`, price: 36.99, rating: 4, duration: 80, releaseDate: '2019-11-08', imageUrl: '/assets/images/http.png' },
  { code: 'OHP-1095', category: 'desenvolvimento', level: 'intermediario', name: 'Angular: Router', headline: 'Navegação entre páginas, rotas protegidas e carregamento sob demanda.', description: `${angular} no módulo de Router.`, price: 46.99, rating: 4.5, duration: 80, releaseDate: '2019-11-16', imageUrl: '/assets/images/router.png' },
  { code: 'PWY-9381', category: 'desenvolvimento', level: 'avancado', name: 'Angular: Animations', headline: 'Transições e animações fluidas que respeitam quem prefere menos movimento.', description: `${angular} sobre Animation.`, price: 56.99, rating: 5, duration: 80, releaseDate: '2019-11-25', imageUrl: '/assets/images/animations.png' },
  { code: 'MB-DEV-101', category: 'desenvolvimento', level: 'iniciante', name: 'Lógica de programação do zero', headline: 'Para quem nunca programou: raciocínio, variáveis, decisões e repetições.', description: 'Aprenda a pensar como quem programa, com exemplos do dia a dia, exercícios curtos e nenhum pré-requisito.', price: 0, rating: 4.7, duration: 360, releaseDate: '2026-03-10', imageUrl: category('desenvolvimento') },
  { code: 'MB-DEV-201', category: 'desenvolvimento', level: 'intermediario', name: 'TypeScript na prática', headline: 'Tipos, interfaces e boas práticas para projetos de verdade.', description: 'Do JavaScript ao TypeScript com segurança: tipos, genéricos, módulos e configuração de projetos.', price: 79.9, rating: 4.6, duration: 540, releaseDate: '2026-05-02', imageUrl: category('desenvolvimento') },
  { code: 'MB-NEG-101', category: 'negocios', level: 'iniciante', name: 'Empreender com pouco dinheiro', headline: 'Valide a ideia, conheça o cliente e comece a vender.', description: 'Passo a passo para tirar uma ideia do papel com baixo custo: validação, proposta de valor e primeiras vendas.', price: 49.9, rating: 4.5, duration: 300, releaseDate: '2026-02-18', imageUrl: category('negocios') },
  { code: 'MB-TI-101', category: 'ti-e-software', level: 'iniciante', name: 'Informática básica para o trabalho', headline: 'Computador, internet, e-mail e arquivos sem medo.', description: 'Para quem está começando: ligar, organizar pastas, usar o navegador, mandar e-mails e se proteger de golpes.', price: 0, rating: 4.9, duration: 240, releaseDate: '2026-01-15', imageUrl: category('ti-e-software') },
  { code: 'MB-TI-201', category: 'ti-e-software', level: 'intermediario', name: 'Docker para desenvolvedores', headline: 'Contêineres, imagens e Compose no fluxo de trabalho.', description: 'Empacote aplicações em contêineres, suba ambientes com Docker Compose e publique com segurança.', price: 89.9, rating: 4.7, duration: 420, releaseDate: '2026-06-20', imageUrl: category('ti-e-software') },
  { code: 'MB-DAD-101', category: 'dados', level: 'iniciante', name: 'Planilhas para análise de dados', headline: 'Fórmulas, tabelas dinâmicas e gráficos que contam uma história.', description: 'Organize dados, use fórmulas essenciais e crie gráficos claros para apoiar decisões.', price: 39.9, rating: 4.6, duration: 330, releaseDate: '2026-04-08', imageUrl: category('dados') },
  { code: 'MB-DAD-301', category: 'dados', level: 'avancado', name: 'SQL avançado com PostgreSQL', headline: 'Consultas analíticas, índices e planos de execução.', description: 'Funções de janela, CTEs, índices e leitura de planos de execução para consultas rápidas.', price: 99.9, rating: 4.8, duration: 600, releaseDate: '2026-08-12', imageUrl: category('dados') },
  { code: 'MB-DES-101', category: 'design', level: 'iniciante', name: 'Design acessível para todos', headline: 'Cores, contraste e textos que todo mundo consegue usar.', description: 'Princípios de acessibilidade (WCAG) aplicados a telas, documentos e redes sociais.', price: 59.9, rating: 4.7, duration: 280, releaseDate: '2026-07-01', imageUrl: category('design') },
  { code: 'MB-MKT-101', category: 'marketing', level: 'iniciante', name: 'Marketing digital para pequenos negócios', headline: 'Redes sociais, conteúdo e anúncios com orçamento curto.', description: 'Planeje conteúdo, conheça o público e meça resultados sem gastar muito.', price: 44.9, rating: 4.4, duration: 260, releaseDate: '2026-03-28', imageUrl: category('marketing') },
  { code: 'MB-PRO-101', category: 'produtividade', level: 'todos', name: 'Organização pessoal e gestão do tempo', headline: 'Rotina, prioridades e ferramentas simples para fazer mais com menos estresse.', description: 'Técnicas práticas de planejamento semanal, prioridades e foco, para qualquer profissão.', price: 0, rating: 4.6, duration: 150, releaseDate: '2026-02-02', imageUrl: category('produtividade') },
  { code: 'MB-FIN-101', category: 'financas', level: 'iniciante', name: 'Finanças pessoais sem complicação', headline: 'Orçamento, dívidas e primeiros investimentos.', description: 'Monte um orçamento, saia das dívidas e entenda os investimentos mais comuns no Brasil.', price: 29.9, rating: 4.8, duration: 210, releaseDate: '2026-05-25', imageUrl: category('financas') }
];

const SAMPLE_CODES = SAMPLE_COURSES.map(course => course.code);

// Tipado como "any": migrations são congeladas no tempo e não podem depender do schema atual;
// os testes de integração chamam o down com o banco tipado.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- motivo acima
export async function up(db: Kysely<any>): Promise<void> {
  // Só cursos manuais com os códigos de exemplo: nunca um curso importado nem um cadastrado depois.
  await sql`
    DELETE FROM courses
    WHERE upper(code) IN (${sql.join(SAMPLE_CODES)}) AND youtube_playlist_id IS NULL
  `.execute(db);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- motivo acima
export async function down(db: Kysely<any>): Promise<void> {
  for (const course of SAMPLE_COURSES) {
    await sql`
      INSERT INTO courses (name, headline, description, price, rating, duration_minutes, code, release_date, image_url, level, instructor, category_id)
      SELECT ${course.name}, ${course.headline}, ${course.description}, ${course.price}, ${course.rating}, ${course.duration},
             ${course.code}, ${course.releaseDate}::date, ${course.imageUrl}, ${course.level}::course_level, 'Equipe Master Bareh', id
      FROM categories WHERE slug = ${course.category}
      ON CONFLICT DO NOTHING
    `.execute(db);
  }
}
