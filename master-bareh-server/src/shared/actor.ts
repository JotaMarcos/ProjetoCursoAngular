/** Quem executa a ação: gravado em created_by/updated_by e no audit_log. */
export interface Actor {
  userId: number;
  /** X-Request-Id da requisição, para cruzar a auditoria com os logs. */
  requestId: string | null;
}
