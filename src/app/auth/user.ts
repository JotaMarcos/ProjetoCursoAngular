// Contrato de /api/auth/me e /api/users.
export type Role = 'admin' | 'editor' | 'student';

export interface User {
  id: number;
  username: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  /** Conta de demonstração: aluno com perfil e senha fixos. */
  demo: boolean;
}

/** O que a tela de entrada oferece (GET /api/auth/options). */
export interface AuthOptions {
  registration: boolean;
  demo: boolean;
}

export interface Registration {
  name: string;
  username: string;
  email: string;
  password: string;
}

/** Mesmas regras da API: o front só antecipa o aviso; quem decide é o servidor. */
export const PASSWORD_MIN_LENGTH = 12;
export const USERNAME_PATTERN = '[a-z0-9](?:[a-z0-9\\-]{1,38}[a-z0-9])';

// Funções em vez de constantes: declarações de função são elevadas (hoisting) e ficam
// disponíveis mesmo quando os chunks do bundle de testes carregam em outra ordem.
export function roleLabel(role: Role): string {
  switch (role) {
    case 'admin': return 'Administrador';
    case 'editor': return 'Editor';
    default: return 'Aluno';
  }
}

/** Sugestão de nome de usuário a partir do nome: "João da Silva" vira "joao-da-silva". */
export function suggestUsername(source: string): string {
  return source
    .normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30)
    .replace(/-+$/, '');
}

/** Primeiro nome, para saudar sem ocupar a barra de navegação inteira. */
export function firstName(user: Pick<User, 'name' | 'username'>): string {
  return user.name.trim().split(/\s+/)[0] || user.username;
}
