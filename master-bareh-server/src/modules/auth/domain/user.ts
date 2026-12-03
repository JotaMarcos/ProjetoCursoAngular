import { DomainError } from '../../../shared/domain-error.js';

export const ROLES = ['admin', 'editor', 'student'] as const;
export type Role = typeof ROLES[number];

/** Perfis que a equipe atribui; aluno entra por cadastro próprio (ADR 0019). */
export const STAFF_ROLES = ['admin', 'editor'] as const satisfies readonly Role[];

/** Mínimo recomendado pelo NIST SP 800-63B para senha sem outro fator; o máximo evita hash de textos enormes (DoS). */
export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 200;
/** Só a conta de demonstração, criada pelo setup com DEMO_ACCOUNTS=on, aceita senha mais curta (ADR 0021). */
export const DEMO_PASSWORD_MIN_LENGTH = 8;

export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 100;

/**
 * Nome de usuário: 3 a 40 caracteres, letras minúsculas sem acento, números e hífen,
 * sem hífen nas pontas. Fácil de digitar no celular e de ditar por telefone.
 */
export const USERNAME_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;

export interface User {
  id: number;
  username: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  /** Conta de demonstração: perfil fixo de aluno, senha conhecida, sem alterações. */
  demo: boolean;
}

/** Regras de permissão num só lugar: a API e os testes consultam estas funções. */
export const permissions = {
  editCourses: (user: User) => user.role === 'admin' || user.role === 'editor',
  deleteCourses: (user: User) => user.role === 'admin',
  manageUsers: (user: User) => user.role === 'admin'
} as const;

/** O login aceita e-mail ou nome de usuário; o "@" separa os dois. */
export const isEmailLogin = (login: string): boolean => login.includes('@');

/** Sugestão de nome de usuário a partir de um texto qualquer (parte local do e-mail, nome). */
export function suggestUsername(source: string): string {
  const base = source
    .normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30)
    .replace(/-+$/, '');
  return base.length >= 3 ? base : `usuario-${base || 'novo'}`.replace(/-+$/, '');
}

// Mesma mensagem para login inexistente, senha errada, conta bloqueada ou desativada:
// não revela quais contas existem (OWASP Authentication Cheat Sheet; CWE-204).
export const invalidCredentials = () => new DomainError('unauthorized', 'Usuário, e-mail ou senha inválidos.');
export const authenticationRequired = () => new DomainError('unauthorized', 'Faça login para continuar.');
export const notAllowed = () => new DomainError('forbidden', 'Seu perfil não permite esta ação.');
export const userNotFound = (id: number) => new DomainError('not_found', `Usuário ${id} não encontrado.`);
export const duplicateEmail = () =>
  new DomainError('conflict', 'Não foi possível usar este e-mail. Se você já tem conta, use "Entrar".');
export const duplicateUsername = () => new DomainError('conflict', 'Este nome de usuário já está em uso. Escolha outro.');
export const cannotChangeOwnAccess = () =>
  new DomainError('conflict', 'Você não pode desativar a própria conta nem remover o próprio perfil de administrador.');
export const demoAccountIsFixed = () =>
  new DomainError('conflict', 'A conta de demonstração não pode mudar de perfil nem de senha.');
export const demoUnavailable = () => new DomainError('not_found', 'A conta de demonstração não está disponível.');

/** Provedores de login externo (ADR 0022). */
export const PROVIDERS = ['google', 'microsoft', 'github'] as const;
export type ProviderId = typeof PROVIDERS[number];

/**
 * Motivos de falha do login externo. A rota de retorno do provedor não responde JSON:
 * redireciona para a tela de entrada com o código, e a tela mostra a mensagem.
 */
export const EXTERNAL_LOGIN_FAILURES = [
  'cancelado',            // a pessoa recusou ou fechou a tela do provedor
  'expirado',             // state ausente, diferente ou vencido (também barra CSRF no login)
  'provedor-indisponivel',
  'email-nao-verificado',
  'conta-da-equipe',      // e-mail de admin ou editor: entra só com senha
  'conta-desativada'
] as const;
export type ExternalLoginFailure = typeof EXTERNAL_LOGIN_FAILURES[number];

export class ExternalLoginError extends Error {
  constructor(readonly code: ExternalLoginFailure, cause?: unknown) {
    super(`Login externo falhou: ${code}`, { cause });
    this.name = 'ExternalLoginError';
  }
}
