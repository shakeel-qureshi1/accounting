import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { eq, and } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import { companies, fiscalYears, fiscalPeriods, accounts } from '@accounting/db';
import { PAKISTAN_STANDARD_COA } from '@accounting/db/dist/seeds/coa-pakistan';
import { IFRS_GENERAL_COA } from '@accounting/db/dist/seeds/coa-ifrs';
import { TRADING_COMPANY_COA } from '@accounting/db/dist/seeds/coa-trading';
import type { CompanySetupInput } from '@accounting/shared';

@Injectable()
export class CompanyService {
  constructor(@Inject(DRIZZLE) private db: any) {}

  async setup(tenantId: string, input: CompanySetupInput) {
    const existing = await this.db
      .select()
      .from(companies)
      .where(eq(companies.tenantId, tenantId))
      .limit(1);

    if (existing.length > 0) {
      throw new BadRequestException('Company already set up for this tenant');
    }

    const [company] = await this.db.insert(companies).values({
      tenantId,
      name: input.name,
      legalName: input.legalName,
      ntn: input.ntn,
      strn: input.strn,
      cnic: input.cnic,
      address: input.address,
      city: input.city,
      country: input.country,
      phone: input.phone,
      email: input.email,
      baseCurrency: input.baseCurrency,
      industry: input.industry,
    }).returning();

    const startDate = new Date(input.fiscalYearStart);
    const endDate = new Date(input.fiscalYearEnd);
    const yearName = `FY ${startDate.getFullYear()}-${endDate.getFullYear()}`;

    const [fy] = await this.db.insert(fiscalYears).values({
      tenantId,
      companyId: company.id,
      name: yearName,
      startDate: input.fiscalYearStart,
      endDate: input.fiscalYearEnd,
      status: 'open',
    }).returning();

    await this.generateFiscalPeriods(tenantId, fy.id, startDate, endDate);

    if (input.coaTemplate !== 'blank') {
      await this.seedCoaTemplate(tenantId, company.id, input.coaTemplate);
    }

    return { company, fiscalYear: fy };
  }

  async getCompany(tenantId: string) {
    const [company] = await this.db
      .select()
      .from(companies)
      .where(eq(companies.tenantId, tenantId))
      .limit(1);

    if (!company) throw new NotFoundException('Company not found. Please complete setup first.');
    return company;
  }

  async updateCompany(
    tenantId: string,
    updates: Partial<CompanySetupInput> & { settings?: Record<string, unknown> },
  ) {
    const { settings: settingsUpdate, ...rest } = updates;
    const setPayload: Record<string, unknown> = { ...rest, updatedAt: new Date() };

    if (settingsUpdate !== undefined) {
      const [current] = await this.db
        .select({ settings: companies.settings })
        .from(companies)
        .where(eq(companies.tenantId, tenantId))
        .limit(1);
      const merged = {
        ...((current?.settings as Record<string, unknown>) ?? {}),
        ...settingsUpdate,
      };
      setPayload.settings = merged;
    }

    const [updated] = await this.db
      .update(companies)
      .set(setPayload as any)
      .where(eq(companies.tenantId, tenantId))
      .returning();

    if (!updated) throw new NotFoundException('Company not found');
    return updated;
  }

  private async generateFiscalPeriods(
    tenantId: string,
    fiscalYearId: string,
    startDate: Date,
    endDate: Date,
  ) {
    const periods = [];
    let current = new Date(startDate);
    let periodNumber = 1;

    while (current < endDate && periodNumber <= 13) {
      const periodStart = new Date(current);
      const periodEnd = new Date(current);
      periodEnd.setMonth(periodEnd.getMonth() + 1);
      periodEnd.setDate(periodEnd.getDate() - 1);

      if (periodEnd > endDate) {
        periodEnd.setTime(endDate.getTime());
      }

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const name = `${monthNames[periodStart.getMonth()]} ${periodStart.getFullYear()}`;

      periods.push({
        tenantId,
        fiscalYearId,
        name,
        periodNumber,
        startDate: periodStart.toISOString().split('T')[0]!,
        endDate: periodEnd.toISOString().split('T')[0]!,
        status: 'open' as const,
      });

      current.setMonth(current.getMonth() + 1);
      periodNumber++;
    }

    if (periods.length > 0) {
      await this.db.insert(fiscalPeriods).values(periods);
    }
  }

  private async seedCoaTemplate(tenantId: string, companyId: string, template: string) {
    let coaData;
    switch (template) {
      case 'pakistan-standard': coaData = PAKISTAN_STANDARD_COA; break;
      case 'ifrs-general': coaData = IFRS_GENERAL_COA; break;
      case 'trading-company': coaData = TRADING_COMPANY_COA; break;
      default: return;
    }

    const codeToId = new Map<string, string>();

    for (const entry of coaData) {
      const parentId = entry.parentCode ? codeToId.get(entry.parentCode) : null;

      const [created] = await this.db.insert(accounts).values({
        tenantId,
        companyId,
        parentId,
        code: entry.code,
        name: entry.name,
        accountType: entry.accountType,
        accountSubType: entry.accountSubType,
        level: entry.level,
        isGroup: entry.isGroup,
        isActive: true,
        openingBalance: '0',
      }).returning();

      codeToId.set(entry.code, created.id);
    }
  }
}
