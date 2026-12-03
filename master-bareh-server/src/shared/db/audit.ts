import type { Kysely } from 'kysely';

import type { Actor } from '../actor.js';
import type { Database } from './schema.js';

export interface AuditEntry {
  actor: Actor | null;
  action: 'create' | 'update' | 'delete';
  entity: 'course' | 'user';
  entityId: number;
  /** Nunca incluir senha, hash, token nem dado pessoal (e-mail, nome): o histórico é imutável (ADR 0020). */
  changes: Record<string, unknown>;
}

/** Chamado dentro da mesma transação da alteração: ou grava as duas coisas, ou nenhuma. */
export async function recordAudit(db: Kysely<Database>, entry: AuditEntry): Promise<void> {
  await db.insertInto('audit_log').values({
    actor_id: entry.actor?.userId ?? null,
    action: entry.action,
    entity: entry.entity,
    entity_id: entry.entityId,
    changes: JSON.stringify(entry.changes),
    request_id: entry.actor?.requestId ?? null
  }).execute();
}
