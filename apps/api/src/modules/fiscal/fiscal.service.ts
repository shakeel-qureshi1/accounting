import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { eq, and } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import { fiscalYears, fiscalPeriods } from '@accounting/db';

@Injectable()
export class FiscalService {
  constructor(@Inject(DRIZZLE) private db: any) {}

  async getFiscalYears(tenantId: string) {
    return this.db
      .select()
      .from(fiscalYears)
      .where(eq(fiscalYears.tenantId, tenantId))
      .orderBy(fiscalYears.startDate);
  }

  async getFiscalPeriods(tenantId: string, fiscalYearId?: string) {
    let query = this.db.select().from(fiscalPeriods);

    if (fiscalYearId) {
      query = query.where(
        and(eq(fiscalPeriods.tenantId, tenantId), eq(fiscalPeriods.fiscalYearId, fiscalYearId)),
      );
    } else {
      query = query.where(eq(fiscalPeriods.tenantId, tenantId));
    }

    return query.orderBy(fiscalPeriods.periodNumber);
  }

  async lockPeriod(tenantId: string, periodId: string) {
    const [updated] = await this.db
      .update(fiscalPeriods)
      .set({ status: 'locked' })
      .where(and(eq(fiscalPeriods.id, periodId), eq(fiscalPeriods.tenantId, tenantId)))
      .returning();

    if (!updated) throw new NotFoundException('Period not found');
    return updated;
  }

  async unlockPeriod(tenantId: string, periodId: string) {
    const [updated] = await this.db
      .update(fiscalPeriods)
      .set({ status: 'open' })
      .where(and(eq(fiscalPeriods.id, periodId), eq(fiscalPeriods.tenantId, tenantId)))
      .returning();

    if (!updated) throw new NotFoundException('Period not found');
    return updated;
  }
}
