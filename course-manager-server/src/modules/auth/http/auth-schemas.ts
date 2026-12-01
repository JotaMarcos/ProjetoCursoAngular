import { z } from 'zod';

import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, ROLES } from '../domain/user.js';

const email = z.email().trim().toLowerCase().max(254);
const newPassword = z.string().min(PASSWORD_MIN_LENGTH).max(PASSWORD_MAX_LENGTH);

// No login não se exige o mínimo: a mensagem seria diferente e revelaria a regra antes da verificação.
export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(PASSWORD_MAX_LENGTH)
});

export const newUserSchema = z.object({
  email,
  password: newPassword,
  role: z.enum(ROLES)
});

export const userUpdateSchema = z.object({
  role: z.enum(ROLES).optional(),
  active: z.boolean().optional(),
  password: newPassword.optional()
}).refine(input => Object.values(input).some(value => value !== undefined), { message: 'Informe ao menos um campo para alterar.' });
