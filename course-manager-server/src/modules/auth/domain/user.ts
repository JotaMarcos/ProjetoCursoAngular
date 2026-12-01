import { DomainError } from '../../../shared/domain-error.js';

export const ROLES = ['admin', 'editor'] as const;
export type Role = typeof ROLES[number];

/** Mínimo recomendado pelo NIST SP 800-63B para senha sem outro fator; o máximo evita hash de textos enormes (DoS). */
export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 200;

export interface User {
  id: number;
  email: string;
  role: Role;
  active: boolean;
}

/** Regras de permissão num só lugar: a API e os testes consultam estas funções. */
export const permissions = {
  editCourses: (user: User) => user.role === 'admin' || user.role === 'editor',
  deleteCourses: (user: User) => user.role === 'admin',
  manageUsers: (user: User) => user.role === 'admin'
} as const;

// Mesma mensagem para e-mail inexistente, senha errada, conta bloqueada ou desativada:
// não revela quais e-mails existem (OWASP Authentication Cheat Sheet; CWE-204).
export const invalidCredentials = () => new DomainError('unauthorized', 'E-mail ou senha inválidos.');
export const authenticationRequired = () => new DomainError('unauthorized', 'Faça login para continuar.');
export const notAllowed = () => new DomainError('forbidden', 'Seu perfil não permite esta ação.');
export const userNotFound = (id: number) => new DomainError('not_found', `Usuário ${id} não encontrado.`);
export const duplicateEmail = () => new DomainError('conflict', 'Já existe um usuário com este e-mail.');
export const cannotChangeOwnAccess = () =>
  new DomainError('conflict', 'Você não pode desativar a própria conta nem remover o próprio perfil de administrador.');
