// Erros de regra de negócio, sem conhecer HTTP; a camada http traduz o "kind" em status.
export type DomainErrorKind = 'not_found' | 'conflict' | 'unauthorized' | 'forbidden' | 'locked';

export class DomainError extends Error {
  constructor(readonly kind: DomainErrorKind, message: string) {
    super(message);
    this.name = 'DomainError';
  }
}
