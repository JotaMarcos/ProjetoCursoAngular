import type { Kysely } from 'kysely';
import { Migrator, type Migration, type MigrationResultSet } from 'kysely/migration';

import type { PersonalDataCipher } from '../crypto/personal-data-cipher.js';

import * as m0001 from './migrations/0001-extensions.js';
import * as m0002 from './migrations/0002-users-sessions.js';
import * as m0003 from './migrations/0003-courses.js';
import * as m0004 from './migrations/0004-audit-log.js';
import * as m0005 from './migrations/0005-seed-courses.js';
import * as m0006 from './migrations/0006-remover-indice-trigram-sem-uso.js';
import * as m0007 from './migrations/0007-usuarios-sem-exclusao.js';
import * as m0008 from './migrations/0008-busca-textual-de-cursos.js';
import { contasDeAlunoEDadosCifrados } from './migrations/0009-contas-de-aluno-e-dados-cifrados.js';
import * as m0010 from './migrations/0010-login-com-provedores.js';
import * as m0011 from './migrations/0011-vitrine-e-matriculas.js';
import * as m0012 from './migrations/0012-catalogo-do-youtube.js';
import * as m0013 from './migrations/0013-remover-cursos-de-exemplo.js';

// Lista explícita em vez de leitura de pasta: funciona igual em src (tsx/Vitest) e em dist.
// A ordem é a das chaves; uma migration nova sempre entra no fim.
const migrations = (cipher: PersonalDataCipher): Record<string, Migration> => ({
  '0001-extensions': m0001,
  '0002-users-sessions': m0002,
  '0003-courses': m0003,
  '0004-audit-log': m0004,
  '0005-seed-courses': m0005,
  '0006-remover-indice-trigram-sem-uso': m0006,
  '0007-usuarios-sem-exclusao': m0007,
  '0008-busca-textual-de-cursos': m0008,
  '0009-contas-de-aluno-e-dados-cifrados': contasDeAlunoEDadosCifrados(cipher),
  '0010-login-com-provedores': m0010,
  '0011-vitrine-e-matriculas': m0011,
  '0012-catalogo-do-youtube': m0012,
  '0013-remover-cursos-de-exemplo': m0013
});

/** cipher: a 0009 cifra os dados pessoais já existentes (ADR 0020). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- o Migrator do Kysely recebe o banco sem schema tipado
export function createMigrator(db: Kysely<any>, cipher: PersonalDataCipher): Migrator {
  return new Migrator({
    db,
    provider: { getMigrations: async () => migrations(cipher) }
  });
}

export function assertMigrationSucceeded({ error, results }: MigrationResultSet): void {
  const failed = results?.find(result => result.status === 'Error');
  if (error || failed) {
    const name = failed ? ` (${failed.migrationName})` : '';
    throw new Error(`Falha na migration${name}`, { cause: error });
  }
}
