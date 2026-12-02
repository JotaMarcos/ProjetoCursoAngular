import type { ErrorRequestHandler, RequestHandler } from 'express';

import { DomainError, type DomainErrorKind } from '../domain-error.js';
import { ValidationError } from './validation.js';

const STATUS_BY_KIND: Record<DomainErrorKind, number> = {
  not_found: 404,
  conflict: 409,
  unauthorized: 401,
  forbidden: 403,
  locked: 429
};

export const notFoundHandler: RequestHandler = (_request, response) => {
  response.status(404).json({ error: 'Rota não encontrada.' });
};

/** Respostas genéricas, sem stack trace nem detalhes internos (OWASP A10:2025, CWE-209). */
export const errorHandler: ErrorRequestHandler = (error, request, response, _next) => {
  if (error instanceof ValidationError) {
    response.status(400).json({ errors: error.errors });
    return;
  }
  if (error instanceof DomainError) {
    response.status(STATUS_BY_KIND[error.kind]).json({ error: error.message });
    return;
  }

  // Erros do body parser do Express: JSON malformado (400) e corpo grande demais (413).
  const status = Number(error?.status ?? error?.statusCode) || 500;
  if (status < 500) {
    const message = error?.type === 'entity.too.large' ? 'Corpo da requisição grande demais.' : 'Requisição inválida.';
    response.status(status).json({ error: message });
    return;
  }

  request.log.error({ err: error }, 'Erro não tratado');
  response.status(500).json({ error: 'Erro interno do servidor.' });
};
