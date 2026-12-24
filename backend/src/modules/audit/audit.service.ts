import { AuditLog } from '../../models/AuditLog';

export async function writeAudit(input: {
  actorId?: string;
  action: string;
  entityType: string;
  entityId: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  isDemo?: boolean;
}) {
  return AuditLog.create(input);
}
