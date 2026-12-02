import type { Kysely } from 'kysely';

const SEED_COURSES = [
  {
    name: 'Angular: CLI',
    release_date: '2019-11-02',
    description: 'Neste curso, os alunos irão obter um grande conhecimento nos principais recursos do CLI.',
    duration_minutes: 120,
    code: 'XLF-1212',
    rating: 3,
    price: 12.99,
    image_url: '/assets/images/cli.png'
  },
  {
    name: 'Angular: Forms',
    release_date: '2019-11-04',
    description: 'Neste curso, os alunos irão obter um conhecimento aprofundado sobre os recursos disponíveis no módulo de Forms.',
    duration_minutes: 80,
    code: 'DWQ-3412',
    rating: 3.5,
    price: 24.99,
    image_url: '/assets/images/forms.png'
  },
  {
    name: 'Angular: HTTP',
    release_date: '2019-11-08',
    description: 'Neste curso, os alunos irão obter um conhecimento aprofundado sobre os recursos disponíveis no módulo de HTTP.',
    duration_minutes: 80,
    code: 'QPL-0913',
    rating: 4,
    price: 36.99,
    image_url: '/assets/images/http.png'
  },
  {
    name: 'Angular: Router',
    release_date: '2019-11-16',
    description: 'Neste curso, os alunos irão obter um conhecimento aprofundado sobre os recursos disponíveis no módulo de Router.',
    duration_minutes: 80,
    code: 'OHP-1095',
    rating: 4.5,
    price: 46.99,
    image_url: '/assets/images/router.png'
  },
  {
    name: 'Angular: Animations',
    release_date: '2019-11-25',
    description: 'Neste curso, os alunos irão obter um conhecimento aprofundado sobre os recursos disponíveis sobre Animation.',
    duration_minutes: 80,
    code: 'PWY-9381',
    rating: 5,
    price: 56.99,
    image_url: '/assets/images/animations.png'
  }
];

const SEED_CODES = SEED_COURSES.map(course => course.code);

// Tipado como "any": migrations são congeladas no tempo e não podem depender do schema atual.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- motivo acima
export async function up(db: Kysely<any>): Promise<void> {
  await db.insertInto('courses').values(SEED_COURSES).execute();
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- motivo acima
export async function down(db: Kysely<any>): Promise<void> {
  await db.deleteFrom('courses').where('code', 'in', SEED_CODES).execute();
}
