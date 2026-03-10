import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import { tenants } from '@accounting/db';

@Injectable()
export class TenantService {
  constructor(@Inject(DRIZZLE) private db: any) {}

  async getCurrent(tenantId: string) {
    const [tenant] = await this.db
      .select()
      .from(tenants)
      .where(eq(tenants.id, tenantId))
      .limit(1);

    if (!tenant) throw new NotFoundException('Tenant not found');
    return tenant;
  }

  async updateSettings(tenantId: string, settings: Record<string, unknown>) {
    const [updated] = await this.db
      .update(tenants)
      .set({ settings, updatedAt: new Date() })
      .where(eq(tenants.id, tenantId))
      .returning();

    return updated;
  }
}
