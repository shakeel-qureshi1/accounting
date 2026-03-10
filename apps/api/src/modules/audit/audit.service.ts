import { Injectable, Inject } from '@nestjs/common';
import { eq, desc, and, sql } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import { auditLogs, users } from '@accounting/db';

const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 500;

export interface AuditLogRow {
  id: string;
  userId: string;
  tableName: string;
  recordId: string;
  action: 'create' | 'update' | 'delete';
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  createdAt: Date;
  userEmail?: string;
  userName?: string;
}

@Injectable()
export class AuditService {
  constructor(@Inject(DRIZZLE) private db: any) {}

  async list(
    tenantId: string,
    opts: { limit?: number; offset?: number; tableName?: string },
  ): Promise<AuditLogRow[]> {
    const limit = Math.min(
      Math.max(1, opts.limit ?? DEFAULT_LIMIT),
      MAX_LIMIT,
    );
    const offset = Math.max(0, opts.offset ?? 0);

    const conditions = [eq(auditLogs.tenantId, tenantId)];
    if (opts.tableName?.trim()) {
      conditions.push(eq(auditLogs.tableName, opts.tableName.trim()));
    }

    const rows = await this.db
      .select({
        id: auditLogs.id,
        userId: auditLogs.userId,
        tableName: auditLogs.tableName,
        recordId: auditLogs.recordId,
        action: auditLogs.action,
        oldValues: auditLogs.oldValues,
        newValues: auditLogs.newValues,
        createdAt: auditLogs.createdAt,
        userEmail: users.email,
        userName: users.name,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.userId, users.id))
      .where(and(...conditions))
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit)
      .offset(offset);

    return rows.map((r: any) => ({
      id: r.id,
      userId: r.userId,
      tableName: r.tableName,
      recordId: r.recordId,
      action: r.action,
      oldValues: r.oldValues ?? null,
      newValues: r.newValues ?? null,
      createdAt: r.createdAt,
      userEmail: r.userEmail ?? undefined,
      userName: r.userName ?? undefined,
    }));
  }
}
