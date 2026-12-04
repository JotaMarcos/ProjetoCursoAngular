import { describe, expect, test } from 'vitest';

import { courseInputSchema } from '../../src/modules/courses/http/course-schemas.js';
import { idParamSchema } from '../../src/shared/http/schemas.js';
import { parse, ValidationError } from '../../src/shared/http/validation.js';

const valid = { name: '  Angular  ', description: 'Curso.', price: 10, rating: 4 };

describe('courseInputSchema', () => {
  test('descarta campos fora da lista permitida e remove espaços', () => {
    const result = parse(courseInputSchema, { ...valid, id: 42, isAdmin: true, created_by: 1 });
    expect(result).toEqual({ name: 'Angular', description: 'Curso.', price: 10, rating: 4 });
  });

  test('trata texto vazio de campo opcional como ausente', () => {
    const result = parse(courseInputSchema, { ...valid, code: '', releaseDate: '' });
    expect(result.code).toBeUndefined();
    expect(result.releaseDate).toBeUndefined();
  });

  test.each([
    ['preço como texto', { ...valid, price: '10' }],
    ['nota acima de 5', { ...valid, rating: 6 }],
    ['data fora do formato ISO', { ...valid, releaseDate: 'November 2, 2019' }],
    ['código com símbolos', { ...valid, code: 'A B;' }],
    ['imagem javascript:', { ...valid, imageUrl: 'javascript:alert(1)' }],
    ['imagem http', { ...valid, imageUrl: 'http://example.com/a.png' }],
    ['imagem HTTPS de terceiro (pixel de rastreio)', { ...valid, imageUrl: 'https://rastreio.example/p.gif' }],
    ['domínio liberado como prefixo de outro', { ...valid, imageUrl: 'https://upload.wikimedia.org.example.com/a.png' }],
    ['duração fracionada', { ...valid, duration: 1.5 }],
    ['nome em branco', { ...valid, name: '   ' }]
  ])('rejeita %s', (_case, body) => {
    expect(() => parse(courseInputSchema, body)).toThrow(ValidationError);
  });

  test('lista um erro por campo, em português', () => {
    try {
      parse(courseInputSchema, { name: 'x' });
      expect.unreachable();
    } catch (error) {
      const { errors } = error as ValidationError;
      expect(errors).toHaveLength(3);
      expect(errors[0]).toMatch(/^Campo "description":/);
    }
  });
});

test.each(['abc', '0', '-1', '1.5', '9007199254740992'])('idParamSchema rejeita "%s"', value => {
  expect(idParamSchema.safeParse(value).success).toBe(false);
});
