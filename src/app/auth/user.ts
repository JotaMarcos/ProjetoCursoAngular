// Contrato de /api/auth/me e /api/users.
export type Role = 'admin' | 'editor';

export interface User {
  id: number;
  email: string;
  role: Role;
  active: boolean;
}

// Função em vez de constante: declarações de função são elevadas (hoisting) e ficam
// disponíveis mesmo quando os chunks do bundle de testes carregam em outra ordem.
export function roleLabel(role: Role): string {
  return role === 'admin' ? 'Administrador' : 'Editor';
}
