import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { eq, and, asc, gte, lte } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import {
  pettyCashAccounts,
  bankAccounts,
  companies,
  accounts,
  journalEntries,
  journalEntryLines,
} from '@accounting/db';
import type { CreatePettyCashAccountInput, UpdatePettyCashAccountInput, ReplenishPettyCashInput } from '@accounting/shared';
import { JournalEntryType } from '@accounting/shared';
import { LedgerService } from '../ledger/ledger.service';

@Injectable()
export class PettyCashService {
  constructor(
    @Inject(DRIZZLE) private db: any,
    private ledgerService: LedgerService,
  ) {}

  private async getCompanyId(tenantId: string) {
    const [c] = await this.db.select().from(companies).where(eq(companies.tenantId, tenantId)).limit(1);
    if (!c) throw new BadRequestException('Company not set up');
    return c.id;
  }

  async list(tenantId: string) {
    const companyId = await this.getCompanyId(tenantId);
    return this.db
      .select({
        id: pettyCashAccounts.id,
        name: pettyCashAccounts.name,
        currency: pettyCashAccounts.currency,
        glAccountId: pettyCashAccounts.glAccountId,
        imprestAmount: pettyCashAccounts.imprestAmount,
        isActive: pettyCashAccounts.isActive,
        glAccountCode: accounts.code,
        glAccountName: accounts.name,
      })
      .from(pettyCashAccounts)
      .leftJoin(accounts, eq(pettyCashAccounts.glAccountId, accounts.id))
      .where(and(eq(pettyCashAccounts.tenantId, tenantId), eq(pettyCashAccounts.companyId, companyId)))
      .orderBy(asc(pettyCashAccounts.name));
  }

  async getOne(tenantId: string, id: string) {
    const [row] = await this.db
      .select({
        id: pettyCashAccounts.id,
        name: pettyCashAccounts.name,
        currency: pettyCashAccounts.currency,
        glAccountId: pettyCashAccounts.glAccountId,
        imprestAmount: pettyCashAccounts.imprestAmount,
        isActive: pettyCashAccounts.isActive,
        glAccountCode: accounts.code,
        glAccountName: accounts.name,
      })
      .from(pettyCashAccounts)
      .leftJoin(accounts, eq(pettyCashAccounts.glAccountId, accounts.id))
      .where(and(eq(pettyCashAccounts.id, id), eq(pettyCashAccounts.tenantId, tenantId)))
      .limit(1);
    if (!row) throw new NotFoundException('Petty cash account not found');
    return row;
  }

  async create(tenantId: string, input: CreatePettyCashAccountInput) {
    const companyId = await this.getCompanyId(tenantId);
    const [acc] = await this.db
      .select()
      .from(accounts)
      .where(
        and(
          eq(accounts.id, input.glAccountId),
          eq(accounts.tenantId, tenantId),
          eq(accounts.companyId, companyId)
        )
      )
      .limit(1);
    if (!acc) throw new BadRequestException('GL account not found or does not belong to this company');

    const [created] = await this.db
      .insert(pettyCashAccounts)
      .values({
        tenantId,
        companyId,
        name: input.name,
        currency: input.currency ?? 'PKR',
        glAccountId: input.glAccountId,
        imprestAmount: input.imprestAmount ?? '0',
        isActive: true,
      })
      .returning();
    return created;
  }

  async update(tenantId: string, id: string, input: UpdatePettyCashAccountInput) {
    const [existing] = await this.db
      .select()
      .from(pettyCashAccounts)
      .where(and(eq(pettyCashAccounts.id, id), eq(pettyCashAccounts.tenantId, tenantId)))
      .limit(1);
    if (!existing) throw new NotFoundException('Petty cash account not found');

    if (input.glAccountId !== undefined && input.glAccountId !== existing.glAccountId) {
      const [acc] = await this.db
        .select()
        .from(accounts)
        .where(
          and(
            eq(accounts.id, input.glAccountId),
            eq(accounts.tenantId, tenantId),
            eq(accounts.companyId, existing.companyId)
          )
        )
        .limit(1);
      if (!acc) throw new BadRequestException('GL account not found or does not belong to this company');
    }

    const [updated] = await this.db
      .update(pettyCashAccounts)
      .set({ ...input, updatedAt: new Date() })
      .where(and(eq(pettyCashAccounts.id, id), eq(pettyCashAccounts.tenantId, tenantId)))
      .returning();
    return updated;
  }

  async delete(tenantId: string, id: string) {
    const [existing] = await this.db
      .select()
      .from(pettyCashAccounts)
      .where(and(eq(pettyCashAccounts.id, id), eq(pettyCashAccounts.tenantId, tenantId)))
      .limit(1);
    if (!existing) throw new NotFoundException('Petty cash account not found');
    await this.db
      .delete(pettyCashAccounts)
      .where(and(eq(pettyCashAccounts.id, id), eq(pettyCashAccounts.tenantId, tenantId)));
    return { deleted: true };
  }

  async getRegister(tenantId: string, pettyCashAccountId: string, startDate?: string, endDate?: string) {
    const [pc] = await this.db
      .select()
      .from(pettyCashAccounts)
      .where(and(eq(pettyCashAccounts.id, pettyCashAccountId), eq(pettyCashAccounts.tenantId, tenantId)))
      .limit(1);
    if (!pc) throw new NotFoundException('Petty cash account not found');

    const conditions = [
      eq(journalEntryLines.tenantId, tenantId),
      eq(journalEntryLines.accountId, pc.glAccountId),
      eq(journalEntries.status, 'posted'),
    ];
    if (startDate) conditions.push(gte(journalEntries.entryDate, startDate));
    if (endDate) conditions.push(lte(journalEntries.entryDate, endDate));

    const rows = await this.db
      .select({
        id: journalEntryLines.id,
        entryDate: journalEntries.entryDate,
        entryNumber: journalEntries.entryNumber,
        description: journalEntries.description,
        reference: journalEntries.reference,
        lineDescription: journalEntryLines.description,
        debit: journalEntryLines.debit,
        credit: journalEntryLines.credit,
      })
      .from(journalEntryLines)
      .innerJoin(journalEntries, eq(journalEntryLines.journalEntryId, journalEntries.id))
      .where(and(...conditions))
      .orderBy(asc(journalEntries.entryDate), asc(journalEntryLines.createdAt));

    return { pettyCashAccount: pc, transactions: rows };
  }

  async replenish(tenantId: string, id: string, input: ReplenishPettyCashInput, userId: string) {
    const amount = parseFloat(input.amount ?? '0');
    if (amount <= 0 || !Number.isFinite(amount)) {
      throw new BadRequestException('Amount must be a positive number');
    }
    const amountStr = amount.toFixed(4);

    const [pc] = await this.db
      .select()
      .from(pettyCashAccounts)
      .where(and(eq(pettyCashAccounts.id, id), eq(pettyCashAccounts.tenantId, tenantId)))
      .limit(1);
    if (!pc) throw new NotFoundException('Petty cash account not found');
    if (!pc.isActive) throw new BadRequestException('Petty cash account is not active');

    const [bank] = await this.db
      .select()
      .from(bankAccounts)
      .where(and(eq(bankAccounts.id, input.fromBankAccountId), eq(bankAccounts.tenantId, tenantId)))
      .limit(1);
    if (!bank) throw new NotFoundException('Bank account not found');
    if (!bank.isActive) throw new BadRequestException('Bank account is not active');
    if (bank.companyId !== pc.companyId) {
      throw new BadRequestException('Bank account and petty cash account must belong to the same company');
    }

    const entryDate = new Date().toISOString().slice(0, 10);
    const description = `Replenish petty cash: ${pc.name}`;
    const created = await this.ledgerService.createAndPostJournalEntry(tenantId, userId, {
      entryDate,
      entryType: JournalEntryType.MANUAL,
      description,
      reference: input.reference,
      lines: [
        { accountId: pc.glAccountId, debit: amountStr, credit: '0', description: `Replenish from ${bank.name}` },
        { accountId: bank.glAccountId, debit: '0', credit: amountStr, description: `Replenish petty cash: ${pc.name}` },
      ],
    });
    return created;
  }
}
