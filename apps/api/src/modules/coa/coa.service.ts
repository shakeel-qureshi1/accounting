import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { eq, and, isNull, asc } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import { accounts, companies } from '@accounting/db';
import type { CreateAccountInput, UpdateAccountInput } from '@accounting/shared';

@Injectable()
export class CoaService {
  constructor(@Inject(DRIZZLE) private db: any) {}

  async listAccounts(tenantId: string) {
    return this.db
      .select()
      .from(accounts)
      .where(eq(accounts.tenantId, tenantId))
      .orderBy(asc(accounts.code));
  }

  async getAccountTree(tenantId: string) {
    const allAccounts = await this.db
      .select()
      .from(accounts)
      .where(eq(accounts.tenantId, tenantId))
      .orderBy(asc(accounts.code));

    return this.buildTree(allAccounts);
  }

  async createAccount(tenantId: string, input: CreateAccountInput) {
    const [company] = await this.db
      .select()
      .from(companies)
      .where(eq(companies.tenantId, tenantId))
      .limit(1);

    if (!company) throw new BadRequestException('Company not set up');

    const existingCode = await this.db
      .select()
      .from(accounts)
      .where(and(eq(accounts.tenantId, tenantId), eq(accounts.code, input.code)))
      .limit(1);

    if (existingCode.length > 0) {
      throw new BadRequestException(`Account code ${input.code} already exists`);
    }

    let level = 1;
    if (input.parentId) {
      const [parent] = await this.db
        .select()
        .from(accounts)
        .where(and(eq(accounts.id, input.parentId), eq(accounts.tenantId, tenantId)))
        .limit(1);

      if (!parent) throw new NotFoundException('Parent account not found');
      level = parent.level + 1;
    }

    const [created] = await this.db.insert(accounts).values({
      tenantId,
      companyId: company.id,
      parentId: input.parentId || null,
      code: input.code,
      name: input.name,
      accountType: input.accountType,
      accountSubType: input.accountSubType,
      level,
      isGroup: input.isGroup,
      isActive: true,
      openingBalance: input.openingBalance || '0',
      openingBalanceType: input.openingBalanceType,
      description: input.description,
    }).returning();

    return created;
  }

  async updateAccount(tenantId: string, accountId: string, input: UpdateAccountInput) {
    const [existing] = await this.db
      .select()
      .from(accounts)
      .where(and(eq(accounts.id, accountId), eq(accounts.tenantId, tenantId)))
      .limit(1);

    if (!existing) throw new NotFoundException('Account not found');

    const [updated] = await this.db
      .update(accounts)
      .set({ ...input, updatedAt: new Date() })
      .where(and(eq(accounts.id, accountId), eq(accounts.tenantId, tenantId)))
      .returning();

    return updated;
  }

  async importAccounts(tenantId: string, csvData: any[]) {
    const [company] = await this.db
      .select()
      .from(companies)
      .where(eq(companies.tenantId, tenantId))
      .limit(1);

    if (!company) throw new BadRequestException('Company not set up');

    const results = { imported: 0, skipped: 0, errors: [] as string[] };
    const codeToId = new Map<string, string>();

    const existingAccounts = await this.db
      .select()
      .from(accounts)
      .where(eq(accounts.tenantId, tenantId));

    for (const acc of existingAccounts) {
      codeToId.set(acc.code, acc.id);
    }

    for (const row of csvData) {
      try {
        if (codeToId.has(row.code)) {
          results.skipped++;
          continue;
        }

        const parentId = row.parentCode ? codeToId.get(row.parentCode) || null : null;

        const [created] = await this.db.insert(accounts).values({
          tenantId,
          companyId: company.id,
          parentId,
          code: row.code,
          name: row.name,
          accountType: row.accountType,
          accountSubType: row.accountSubType || null,
          level: row.level || 1,
          isGroup: row.isGroup || false,
          isActive: true,
          openingBalance: row.openingBalance || '0',
          openingBalanceType: row.openingBalanceType || null,
          description: row.description || null,
        }).returning();

        codeToId.set(row.code, created.id);
        results.imported++;
      } catch (err) {
        results.errors.push(`Row ${row.code}: ${(err as Error).message}`);
      }
    }

    return results;
  }

  async importOpeningBalances(
    tenantId: string,
    rows: { code: string; openingBalance: string; openingBalanceType: 'debit' | 'credit' }[],
  ) {
    const results = { updated: 0, notFound: [] as string[], errors: [] as string[] };
    for (const row of rows) {
      const code = String(row.code).trim();
      if (!code) continue;
      const balance = String(row.openingBalance ?? '0').trim() || '0';
      const type = row.openingBalanceType === 'credit' ? 'credit' : 'debit';
      try {
        const [existing] = await this.db
          .select()
          .from(accounts)
          .where(and(eq(accounts.tenantId, tenantId), eq(accounts.code, code)))
          .limit(1);
        if (!existing) {
          results.notFound.push(code);
          continue;
        }
        await this.db
          .update(accounts)
          .set({
            openingBalance: balance,
            openingBalanceType: type,
            updatedAt: new Date(),
          })
          .where(and(eq(accounts.id, existing.id), eq(accounts.tenantId, tenantId)));
        results.updated++;
      } catch (err) {
        results.errors.push(`${code}: ${(err as Error).message}`);
      }
    }
    return results;
  }

  async getTemplates() {
    return [
      { id: 'pakistan-standard', name: 'Pakistan Standard (SBP/SECP)', accountCount: 80 },
      { id: 'ifrs-general', name: 'IFRS General', accountCount: 60 },
      { id: 'trading-company', name: 'Trading Company', accountCount: 50 },
      { id: 'blank', name: 'Start Blank', accountCount: 0 },
    ];
  }

  private buildTree(accounts: any[]) {
    const map = new Map<string, any>();
    const roots: any[] = [];

    for (const acc of accounts) {
      map.set(acc.id, { ...acc, children: [] });
    }

    for (const acc of accounts) {
      const node = map.get(acc.id);
      if (acc.parentId && map.has(acc.parentId)) {
        map.get(acc.parentId).children.push(node);
      } else {
        roots.push(node);
      }
    }

    return roots;
  }
}
