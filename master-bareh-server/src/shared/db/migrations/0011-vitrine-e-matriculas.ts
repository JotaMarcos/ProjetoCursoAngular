import { sql, type Kysely } from 'kysely';

// ADR 0023: vitrine de cursos (categorias, nível, instrutor, subtítulo) e matrícula gratuita com progresso.

const CATEGORIES = [
  { slug: 'desenvolvimento', name: 'Desenvolvimento', icon: 'fa-code' },
  { slug: 'negocios', name: 'Negócios', icon: 'fa-briefcase' },
  { slug: 'ti-e-software', name: 'TI e software', icon: 'fa-server' },
  { slug: 'dados', name: 'Dados e análise', icon: 'fa-chart-line' },
  { slug: 'design', name: 'Design', icon: 'fa-pen-ruler' },
  { slug: 'marketing', name: 'Marketing', icon: 'fa-bullhorn' },
  { slug: 'produtividade', name: 'Produtividade', icon: 'fa-list-check' },
  { slug: 'financas', name: 'Finanças', icon: 'fa-coins' }
];

/** Cursos de exemplo da 0005: ganham categoria, nível e subtítulo. */
const SEED_UPDATES = [
  { code: 'XLF-1212', level: 'iniciante', headline: 'Crie, gere e publique projetos Angular pela linha de comando.' },
  { code: 'DWQ-3412', level: 'intermediario', headline: 'Formulários com validação, mensagens de erro e boa acessibilidade.' },
  { code: 'QPL-0913', level: 'intermediario', headline: 'Consuma APIs REST com HttpClient, tratamento de erros e testes.' },
  { code: 'OHP-1095', level: 'intermediario', headline: 'Navegação entre páginas, rotas protegidas e carregamento sob demanda.' },
  { code: 'PWY-9381', level: 'avancado', headline: 'Transições e animações fluidas que respeitam quem prefere menos movimento.' }
];

const image = (slug: string) => `/assets/images/categorias/${slug}.svg`;

/** Novos cursos de exemplo, um ou dois por categoria; preço 0 aparece como "Gratuito". */
const NEW_COURSES = [
  { code: 'MB-DEV-101', category: 'desenvolvimento', level: 'iniciante', name: 'Lógica de programação do zero', headline: 'Para quem nunca programou: raciocínio, variáveis, decisões e repetições.', description: 'Aprenda a pensar como quem programa, com exemplos do dia a dia, exercícios curtos e nenhum pré-requisito.', price: 0, rating: 4.7, duration_minutes: 360, release_date: '2026-03-10' },
  { code: 'MB-DEV-201', category: 'desenvolvimento', level: 'intermediario', name: 'TypeScript na prática', headline: 'Tipos, interfaces e boas práticas para projetos de verdade.', description: 'Do JavaScript ao TypeScript com segurança: tipos, genéricos, módulos e configuração de projetos.', price: 79.9, rating: 4.6, duration_minutes: 540, release_date: '2026-05-02' },
  { code: 'MB-NEG-101', category: 'negocios', level: 'iniciante', name: 'Empreender com pouco dinheiro', headline: 'Valide a ideia, conheça o cliente e comece a vender.', description: 'Passo a passo para tirar uma ideia do papel com baixo custo: validação, proposta de valor e primeiras vendas.', price: 49.9, rating: 4.5, duration_minutes: 300, release_date: '2026-02-18' },
  { code: 'MB-TI-101', category: 'ti-e-software', level: 'iniciante', name: 'Informática básica para o trabalho', headline: 'Computador, internet, e-mail e arquivos sem medo.', description: 'Para quem está começando: ligar, organizar pastas, usar o navegador, mandar e-mails e se proteger de golpes.', price: 0, rating: 4.9, duration_minutes: 240, release_date: '2026-01-15' },
  { code: 'MB-TI-201', category: 'ti-e-software', level: 'intermediario', name: 'Docker para desenvolvedores', headline: 'Contêineres, imagens e Compose no fluxo de trabalho.', description: 'Empacote aplicações em contêineres, suba ambientes com Docker Compose e publique com segurança.', price: 89.9, rating: 4.7, duration_minutes: 420, release_date: '2026-06-20' },
  { code: 'MB-DAD-101', category: 'dados', level: 'iniciante', name: 'Planilhas para análise de dados', headline: 'Fórmulas, tabelas dinâmicas e gráficos que contam uma história.', description: 'Organize dados, use fórmulas essenciais e crie gráficos claros para apoiar decisões.', price: 39.9, rating: 4.6, duration_minutes: 330, release_date: '2026-04-08' },
  { code: 'MB-DAD-301', category: 'dados', level: 'avancado', name: 'SQL avançado com PostgreSQL', headline: 'Consultas analíticas, índices e planos de execução.', description: 'Funções de janela, CTEs, índices e leitura de planos de execução para consultas rápidas.', price: 99.9, rating: 4.8, duration_minutes: 600, release_date: '2026-08-12' },
  { code: 'MB-DES-101', category: 'design', level: 'iniciante', name: 'Design acessível para todos', headline: 'Cores, contraste e textos que todo mundo consegue usar.', description: 'Princípios de acessibilidade (WCAG) aplicados a telas, documentos e redes sociais.', price: 59.9, rating: 4.7, duration_minutes: 280, release_date: '2026-07-01' },
  { code: 'MB-MKT-101', category: 'marketing', level: 'iniciante', name: 'Marketing digital para pequenos negócios', headline: 'Redes sociais, conteúdo e anúncios com orçamento curto.', description: 'Planeje conteúdo, conheça o público e meça resultados sem gastar muito.', price: 44.9, rating: 4.4, duration_minutes: 260, release_date: '2026-03-28' },
  { code: 'MB-PRO-101', category: 'produtividade', level: 'todos', name: 'Organização pessoal e gestão do tempo', headline: 'Rotina, prioridades e ferramentas simples para fazer mais com menos estresse.', description: 'Técnicas práticas de planejamento semanal, prioridades e foco, para qualquer profissão.', price: 0, rating: 4.6, duration_minutes: 150, release_date: '2026-02-02' },
  { code: 'MB-FIN-101', category: 'financas', level: 'iniciante', name: 'Finanças pessoais sem complicação', headline: 'Orçamento, dívidas e primeiros investimentos.', description: 'Monte um orçamento, saia das dívidas e entenda os investimentos mais comuns no Brasil.', price: 29.9, rating: 4.8, duration_minutes: 210, release_date: '2026-05-25' }
];

export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    CREATE TABLE categories (
      id       smallint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      slug     varchar(40) NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
      name     varchar(60) NOT NULL CHECK (btrim(name) <> ''),
      icon     varchar(40) NOT NULL CHECK (icon ~ '^fa-[a-z0-9-]+$'),
      position smallint NOT NULL DEFAULT 0
    )
  `.execute(db);
  for (const [position, category] of CATEGORIES.entries()) {
    await sql`INSERT INTO categories (slug, name, icon, position) VALUES (${category.slug}, ${category.name}, ${category.icon}, ${position})`.execute(db);
  }

  await sql`CREATE TYPE course_level AS ENUM ('iniciante', 'intermediario', 'avancado', 'todos')`.execute(db);
  await sql`
    ALTER TABLE courses
      ADD COLUMN category_id smallint REFERENCES categories (id),
      ADD COLUMN level       course_level NOT NULL DEFAULT 'todos',
      ADD COLUMN instructor  varchar(100) CHECK (btrim(instructor) <> ''),
      ADD COLUMN headline    varchar(160) CHECK (btrim(headline) <> '')
  `.execute(db);
  await sql`CREATE INDEX courses_category_id_idx ON courses (category_id)`.execute(db);

  for (const course of SEED_UPDATES) {
    await sql`
      UPDATE courses SET
        category_id = (SELECT id FROM categories WHERE slug = 'desenvolvimento'),
        level = ${course.level}::course_level,
        headline = ${course.headline},
        instructor = 'Equipe Master Bareh'
      WHERE upper(code) = ${course.code}
    `.execute(db);
  }
  for (const course of NEW_COURSES) {
    await sql`
      INSERT INTO courses (name, headline, description, price, rating, duration_minutes, code, release_date, image_url, level, instructor, category_id)
      SELECT ${course.name}, ${course.headline}, ${course.description}, ${course.price}, ${course.rating}, ${course.duration_minutes},
             ${course.code}, ${course.release_date}::date, ${image(course.category)}, ${course.level}::course_level, 'Equipe Master Bareh', id
      FROM categories WHERE slug = ${course.category}
      ON CONFLICT DO NOTHING
    `.execute(db);
  }

  // Matrícula gratuita: uma por aluno e curso. Excluir o curso remove as matrículas dele.
  await sql`
    CREATE TABLE enrollments (
      user_id      bigint NOT NULL REFERENCES users (id),
      course_id    bigint NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
      progress     smallint NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
      enrolled_at  timestamptz NOT NULL DEFAULT now(),
      completed_at timestamptz,
      updated_at   timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, course_id),
      CHECK ((progress = 100) = (completed_at IS NOT NULL))
    )
  `.execute(db);
  // A chave primária já atende "matrículas do aluno"; este índice atende "alunos do curso".
  await sql`CREATE INDEX enrollments_course_id_idx ON enrollments (course_id)`.execute(db);
  await sql`
    CREATE TRIGGER enrollments_set_updated_at BEFORE UPDATE ON enrollments
    FOR EACH ROW EXECUTE FUNCTION set_updated_at()
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`DROP TABLE IF EXISTS enrollments`.execute(db);
  for (const course of NEW_COURSES) {
    await sql`DELETE FROM courses WHERE upper(code) = ${course.code}`.execute(db);
  }
  await sql`
    ALTER TABLE courses
      DROP COLUMN IF EXISTS category_id,
      DROP COLUMN IF EXISTS level,
      DROP COLUMN IF EXISTS instructor,
      DROP COLUMN IF EXISTS headline
  `.execute(db);
  await sql`DROP TYPE IF EXISTS course_level`.execute(db);
  await sql`DROP TABLE IF EXISTS categories`.execute(db);
}
