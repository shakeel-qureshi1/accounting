import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { eq, and, desc, between, sql, asc, inArray } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import { journalEntries, journalEntryLines, fiscalPeriods, accounts } from '@accounting/db';
import type { CreateJournalEntryInput, UpdateJournalEntryInput } from '@accounting/shared';

@Injectable()
export class LedgerService {
  constructor(@Inject(DRIZZLE) private db: any) {}

  async listJournalEntries(tenantId: string, filters?: {
    status?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    pageSize?: number;
  }) {
    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 20;
    const offset = (page - 1) * pageSize;

    let conditions = [eq(journalEntries.tenantId, tenantId)];
    if (filters?.status) {
      conditions.push(eq(journalEntries.status, filters.status as any));
    }
    if (filters?.startDate && filters?.endDate) {
      conditions.push(between(journalEntries.entryDate, filters.startDate, filters.endDate));
    }

    const entries = await this.db
      .select()
      .from(journalEntries)
      .where(and(...conditions))
      .orderBy(desc(journalEntries.entryDate), desc(journalEntries.createdAt))
      .limit(pageSize)
      .offset(offset);

    const [countResult] = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(journalEntries)
      .where(and(...conditions));

    return {
      data: entries,
      total: countResult.count,
      page,
      pageSize,
      totalPages: Math.ceil(countResult.count / pageSize),
    };
  }

  async getJournalEntry(tenantId: string, entryId: string) {
    const [entry] = await this.db
      .select()
      .from(journalEntries)
      .where(and(eq(journalEntries.id, entryId), eq(journalEntries.tenantId, tenantId)))
      .limit(1);

    if (!entry) throw new NotFoundException('Journal entry not found');

    const lines = await this.db
      .select({
        id: journalEntryLines.id,
        accountId: journalEntryLines.accountId,
        debit: journalEntryLines.debit,
        credit: journalEntryLines.credit,
        description: journalEntryLines.description,
        accountCode: accounts.code,
        accountName: accounts.name,
      })
      .from(journalEntryLines)
      .leftJoin(accounts, eq(journalEntryLines.accountId, accounts.id))
      .where(eq(journalEntryLines.journalEntryId, entryId))
      .orderBy(asc(journalEntryLines.createdAt));

    return { ...entry, lines };
  }

  async createJournalEntry(tenantId: string, userId: string, input: CreateJournalEntryInput) {
    const totalDebit = input.lines.reduce((sum, l) => sum + parseFloat(l.debit || '0'), 0);
    const totalCredit = input.lines.reduce((sum, l) => sum + parseFloat(l.credit || '0'), 0);

    if (Math.abs(totalDebit - totalCredit) > 0.001) {
      throw new BadRequestException(
        `Debits (${totalDebit.toFixed(4)}) must equal credits (${totalCredit.toFixed(4)})`,
      );
    }

    if (totalDebit === 0) {
      throw new BadRequestException('Journal entry total cannot be zero');
    }

    const [period] = await this.db
      .select()
      .from(fiscalPeriods)
      .where(
        and(
          eq(fiscalPeriods.tenantId, tenantId),
          sql`${fiscalPeriods.startDate} <= ${input.entryDate}`,
          sql`${fiscalPeriods.endDate} >= ${input.entryDate}`,
        ),
      )
      .limit(1);

    if (!period) {
      throw new BadRequestException('No fiscal period found for the entry date');
    }

    if (period.status === 'locked' || period.status === 'closed') {
      throw new BadRequestException(`Fiscal period ${period.name} is ${period.status}`);
    }

    const entryNumber = await this.getNextEntryNumber(tenantId);

    const companies = await this.db
      .select()
      .from(accounts)
      .where(and(eq(accounts.tenantId, tenantId), eq(accounts.id, input.lines[0]!.accountId)))
      .limit(1);

    const [entry] = await this.db.insert(journalEntries).values({
      tenantId,
      companyId: companies[0]?.companyId,
      fiscalPeriodId: period.id,
      entryNumber,
      entryType: input.entryType || 'manual',
      entryDate: input.entryDate,
      description: input.description,
      reference: input.reference,
      status: 'draft',
      totalDebit: totalDebit.toFixed(4),
      totalCredit: totalCredit.toFixed(4),
      createdBy: userId,
    }).returning();

    const lineValues = input.lines.map(line => ({
      tenantId,
      journalEntryId: entry.id,
      accountId: line.accountId,
      debit: parseFloat(line.debit || '0').toFixed(4),
      credit: parseFloat(line.credit || '0').toFixed(4),
      description: line.description,
    }));

    await this.db.insert(journalEntryLines).values(lineValues);

    return this.getJournalEntry(tenantId, entry.id);
  }

  async updateJournalEntry(tenantId: string, entryId: string, input: UpdateJournalEntryInput) {
    const [existing] = await this.db
      .select()
      .from(journalEntries)
      .where(and(eq(journalEntries.id, entryId), eq(journalEntries.tenantId, tenantId)))
      .limit(1);

    if (!existing) throw new NotFoundException('Journal entry not found');
    if (existing.status !== 'draft') {
      throw new BadRequestException('Only draft entries can be updated');
    }

    if (input.lines) {
      const totalDebit = input.lines.reduce((sum, l) => sum + parseFloat(l.debit || '0'), 0);
      const totalCredit = input.lines.reduce((sum, l) => sum + parseFloat(l.credit || '0'), 0);

      if (Math.abs(totalDebit - totalCredit) > 0.001) {
        throw new BadRequestException('Debits must equal credits');
      }

      await this.db.delete(journalEntryLines).where(eq(journalEntryLines.journalEntryId, entryId));

      const lineValues = input.lines.map(line => ({
        tenantId,
        journalEntryId: entryId,
        accountId: line.accountId,
        debit: parseFloat(line.debit || '0').toFixed(4),
        credit: parseFloat(line.credit || '0').toFixed(4),
        description: line.description,
      }));

      await this.db.insert(journalEntryLines).values(lineValues);

      await this.db
        .update(journalEntries)
        .set({
          entryDate: input.entryDate || existing.entryDate,
          description: input.description || existing.description,
          reference: input.reference !== undefined ? input.reference : existing.reference,
          totalDebit: totalDebit.toFixed(4),
          totalCredit: totalCredit.toFixed(4),
          updatedAt: new Date(),
        })
        .where(eq(journalEntries.id, entryId));
    } else {
      await this.db
        .update(journalEntries)
        .set({
          entryDate: input.entryDate || existing.entryDate,
          description: input.description || existing.description,
          reference: input.reference !== undefined ? input.reference : existing.reference,
          updatedAt: new Date(),
        })
        .where(eq(journalEntries.id, entryId));
    }

    return this.getJournalEntry(tenantId, entryId);
  }

  async postJournalEntry(tenantId: string, entryId: string, userId: string) {
    const [entry] = await this.db
      .select()
      .from(journalEntries)
      .where(and(eq(journalEntries.id, entryId), eq(journalEntries.tenantId, tenantId)))
      .limit(1);

    if (!entry) throw new NotFoundException('Journal entry not found');
    if (entry.status !== 'draft') {
      throw new BadRequestException('Only draft entries can be posted');
    }

    const [updated] = await this.db
      .update(journalEntries)
      .set({
        status: 'posted',
        approvedBy: userId,
        postedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(journalEntries.id, entryId))
      .returning();

    return updated;
  }

  async createAndPostJournalEntry(tenantId: string, userId: string, input: CreateJournalEntryInput) {
    const created = await this.createJournalEntry(tenantId, userId, input);
    await this.postJournalEntry(tenantId, created.id, userId);
    return this.getJournalEntry(tenantId, created.id);
  }

  async voidJournalEntry(tenantId: string, entryId: string) {
    const [entry] = await this.db
      .select()
      .from(journalEntries)
      .where(and(eq(journalEntries.id, entryId), eq(journalEntries.tenantId, tenantId)))
      .limit(1);

    if (!entry) throw new NotFoundException('Journal entry not found');
    if (entry.status !== 'posted') {
      throw new BadRequestException('Only posted entries can be voided');
    }

    const [updated] = await this.db
      .update(journalEntries)
      .set({ status: 'void', updatedAt: new Date() })
      .where(eq(journalEntries.id, entryId))
      .returning();

    return updated;
  }

  async getAccountIdsByCodes(tenantId: string, codes: string[]): Promise<Record<string, string>> {
    if (codes.length === 0) return {};
    const list = await this.db
      .select({ id: accounts.id, code: accounts.code })
      .from(accounts)
      .where(and(eq(accounts.tenantId, tenantId), inArray(accounts.code, codes)));
    const out: Record<string, string> = {};
    for (const row of list) {
      if (row.code) out[row.code] = row.id;
    }
    return out;
  }

  private async getNextEntryNumber(tenantId: string): Promise<string> {
    const [result] = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(journalEntries)
      .where(eq(journalEntries.tenantId, tenantId));

    const num = (result?.count || 0) + 1;
    return `JV-${String(num).padStart(6, '0')}`;
  }
}
