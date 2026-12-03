import { z } from 'zod';

import {
  NAME_MAX_LENGTH,
  NAME_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  ROLES,
  USERNAME_PATTERN
} from '../domain/user.js';

const email = z.email('Informe um e-mail válido, por exemplo nome@gmail.com.').trim().toLowerCase().max(254);
const newPassword = z.string()
  .min(PASSWORD_MIN_LENGTH, `A senha precisa de ao menos ${PASSWORD_MIN_LENGTH} caracteres.`)
  .max(PASSWORD_MAX_LENGTH);
const username = z.string().trim().toLowerCase()
  .regex(USERNAME_PATTERN, 'O nome de usuário aceita de 3 a 40 letras minúsculas sem acento, números e hífen.');
// Sem caracteres de controle: o nome aparece na interface e nos relatórios.
const name = z.string().trim()
  .min(NAME_MIN_LENGTH, 'Informe seu nome.')
  .max(NAME_MAX_LENGTH)
  .regex(/^[^\p{Cc}\p{Cf}]+$/u, 'O nome tem caracteres inválidos.');

// No login não se exige o mínimo: a mensagem seria diferente e revelaria a regra antes da verificação.
// "login" aceita e-mail ou nome de usuário.
export const loginSchema = z.object({
  login: z.string().trim().toLowerCase().min(1).max(254),
  password: z.string().min(1).max(PASSWORD_MAX_LENGTH)
});

/** Cadastro próprio do aluno. O perfil não vem do corpo: é sempre aluno. */
export const registrationSchema = z.object({
  name,
  username,
  email,
  password: newPassword
});

export const newUserSchema = registrationSchema.extend({
  role: z.enum(ROLES)
});

export const userUpdateSchema = z.object({
  role: z.enum(ROLES).optional(),
  active: z.boolean().optional(),
  password: newPassword.optional()
}).refine(input => Object.values(input).some(value => value !== undefined), { message: 'Informe ao menos um campo para alterar.' });
