import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { eq, and, asc, desc, gte, lte, sql } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import {
  bankAccounts,
  bankReconciliations,
  bankStatementLines,
  companies,
  accounts,
  journalEntries,
  journalEntryLines,
} from '@accounting/db';
import type { CreateBankAccountInput, UpdateBankAccountInput, CreateBankReconciliationInput, CreateFundTransferInput, ImportBankStatementLinesInput, PatchStatementLineMatchInput } from '@accounting/shared';
import { JournalEntryType } from '@accounting/shared';
import { LedgerService } from '../ledger/ledger.service';

@Injectable()
export class BankingService {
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
        id: bankAccounts.id,
        name: bankAccounts.name,
        accountNumber: bankAccounts.accountNumber,
        bankName: bankAccounts.bankName,
        currency: bankAccounts.currency,
        glAccountId: bankAccounts.glAccountId,
        isActive: bankAccounts.isActive,
        glAccountCode: accounts.code,
        glAccountName: accounts.name,
      })
      .from(bankAccounts)
      .leftJoin(accounts, eq(bankAccounts.glAccountId, accounts.id))
      .where(and(eq(bankAccounts.tenantId, tenantId), eq(bankAccounts.companyId, companyId)))
      .orderBy(asc(bankAccounts.name));
  }

  async getOne(tenantId: string, id: string) {
    const [row] = await this.db
      .select({
        id: bankAccounts.id,
        name: bankAccounts.name,
        accountNumber: bankAccounts.accountNumber,
        bankName: bankAccounts.bankName,
        currency: bankAccounts.currency,
        glAccountId: bankAccounts.glAccountId,
        isActive: bankAccounts.isActive,
        glAccountCode: accounts.code,
        glAccountName: accounts.name,
      })
      .from(bankAccounts)
      .leftJoin(accounts, eq(bankAccounts.glAccountId, accounts.id))
      .where(and(eq(bankAccounts.id, id), eq(bankAccounts.tenantId, tenantId)))
      .limit(1);
    if (!row) throw new NotFoundException('Bank account not found');
    return row;
  }

  async create(tenantId: string, input: CreateBankAccountInput) {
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
      .insert(bankAccounts)
      .values({
        tenantId,
        companyId,
        name: input.name,
        accountNumber: input.accountNumber ?? null,
        bankName: input.bankName ?? null,
        currency: input.currency ?? 'PKR',
        glAccountId: input.glAccountId,
        isActive: true,
      })
      .returning();
    return created;
  }

  async update(tenantId: string, id: string, input: UpdateBankAccountInput) {
    const [existing] = await this.db
      .select()
      .from(bankAccounts)
      .where(and(eq(bankAccounts.id, id), eq(bankAccounts.tenantId, tenantId)))
      .limit(1);
    if (!existing) throw new NotFoundException('Bank account not found');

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
      .update(bankAccounts)
      .set({ ...input, updatedAt: new Date() })
      .where(and(eq(bankAccounts.id, id), eq(bankAccounts.tenantId, tenantId)))
      .returning();
    return updated;
  }

  async delete(tenantId: string, id: string) {
    const [existing] = await this.db
      .select()
      .from(bankAccounts)
      .where(and(eq(bankAccounts.id, id), eq(bankAccounts.tenantId, tenantId)))
      .limit(1);
    if (!existing) throw new NotFoundException('Bank account not found');
    await this.db
      .delete(bankAccounts)
      .where(and(eq(bankAccounts.id, id), eq(bankAccounts.tenantId, tenantId)));
    return { deleted: true };
  }

  async getRegister(tenantId: string, bankAccountId: string, startDate?: string, endDate?: string) {
    const [bank] = await this.db
      .select()
      .from(bankAccounts)
      .where(and(eq(bankAccounts.id, bankAccountId), eq(bankAccounts.tenantId, tenantId)))
      .limit(1);
    if (!bank) throw new NotFoundException('Bank account not found');

    const conditions = [
      eq(journalEntryLines.tenantId, tenantId),
      eq(journalEntryLines.accountId, bank.glAccountId),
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

    return { bankAccount: bank, transactions: rows };
  }

  private async getLedgerBalanceForAccount(tenantId: string, accountId: string, asOfDate: string): Promise<number> {
    const [acc] = await this.db
      .select({ openingBalance: accounts.openingBalance, openingBalanceType: accounts.openingBalanceType })
      .from(accounts)
      .where(and(eq(accounts.id, accountId), eq(accounts.tenantId, tenantId)))
      .limit(1);
    if (!acc) return 0;
    const opening = parseFloat(acc.openingBalance || '0');
    const openingSign = acc.openingBalanceType === 'debit' ? 1 : -1;

    const [sumRow] = await this.db
      .select({
        sumDebit: sql<string>`COALESCE(SUM(${journalEntryLines.debit}), 0)::text`,
        sumCredit: sql<string>`COALESCE(SUM(${journalEntryLines.credit}), 0)::text`,
      })
      .from(journalEntryLines)
      .innerJoin(journalEntries, eq(journalEntryLines.journalEntryId, journalEntries.id))
      .where(
        and(
          eq(journalEntryLines.tenantId, tenantId),
          eq(journalEntryLines.accountId, accountId),
          eq(journalEntries.status, 'posted'),
          lte(journalEntries.entryDate, asOfDate)
        )
      );
    const debit = parseFloat(sumRow?.sumDebit || '0');
    const credit = parseFloat(sumRow?.sumCredit || '0');
    return opening * openingSign + (debit - credit);
  }

  async listReconciliations(tenantId: string, bankAccountId: string) {
    const [bank] = await this.db
      .select()
      .from(bankAccounts)
      .where(and(eq(bankAccounts.id, bankAccountId), eq(bankAccounts.tenantId, tenantId)))
      .limit(1);
    if (!bank) throw new NotFoundException('Bank account not found');
    return this.db
      .select()
      .from(bankReconciliations)
      .where(
        and(
          eq(bankReconciliations.tenantId, tenantId),
          eq(bankReconciliations.bankAccountId, bankAccountId)
        )
      )
      .orderBy(desc(bankReconciliations.statementDate), desc(bankReconciliations.createdAt));
  }

  async getReconciliation(tenantId: string, id: string) {
    const [rec] = await this.db
      .select()
      .from(bankReconciliations)
      .where(and(eq(bankReconciliations.id, id), eq(bankReconciliations.tenantId, tenantId)))
      .limit(1);
    if (!rec) throw new NotFoundException('Reconciliation not found');
    const lines = await this.db
      .select()
      .from(bankStatementLines)
      .where(and(eq(bankStatementLines.reconciliationId, id), eq(bankStatementLines.tenantId, tenantId)))
      .orderBy(asc(bankStatementLines.lineDate), asc(bankStatementLines.createdAt));
    const ledgerLinesForRecon = await this.getLedgerLinesForReconciliation(tenantId, rec.bankAccountId, rec.statementDate, lines);
    return { ...rec, statementLines: lines, ledgerLinesForRecon };
  }

  private async getLedgerLinesForReconciliation(
    tenantId: string,
    bankAccountId: string,
    statementDate: string,
    statementLines: { lineDate: string }[],
  ) {
    const [bank] = await this.db
      .select({ glAccountId: bankAccounts.glAccountId })
      .from(bankAccounts)
      .where(and(eq(bankAccounts.id, bankAccountId), eq(bankAccounts.tenantId, tenantId)))
      .limit(1);
    if (!bank) return [];
    const firstLine = statementLines[0];
    const startDate = firstLine
      ? statementLines.reduce((min, l) => (l.lineDate < min ? l.lineDate : min), firstLine.lineDate)
      : statementDate;
    const conditions = [
      eq(journalEntryLines.tenantId, tenantId),
      eq(journalEntryLines.accountId, bank.glAccountId),
      eq(journalEntries.status, 'posted'),
      gte(journalEntries.entryDate, startDate),
      lte(journalEntries.entryDate, statementDate),
    ];
    return this.db
      .select({
        id: journalEntryLines.id,
        entryDate: journalEntries.entryDate,
        entryNumber: journalEntries.entryNumber,
        description: journalEntries.description,
        lineDescription: journalEntryLines.description,
        debit: journalEntryLines.debit,
        credit: journalEntryLines.credit,
      })
      .from(journalEntryLines)
      .innerJoin(journalEntries, eq(journalEntryLines.journalEntryId, journalEntries.id))
      .where(and(...conditions))
      .orderBy(asc(journalEntries.entryDate), asc(journalEntryLines.createdAt));
  }

  async getReconciliationLedgerLines(tenantId: string, bankAccountId: string, recId: string) {
    const [rec] = await this.db
      .select()
      .from(bankReconciliations)
      .where(and(eq(bankReconciliations.id, recId), eq(bankReconciliations.tenantId, tenantId), eq(bankReconciliations.bankAccountId, bankAccountId)))
      .limit(1);
    if (!rec) throw new NotFoundException('Reconciliation not found');
    const lines = await this.db
      .select({ lineDate: bankStatementLines.lineDate })
      .from(bankStatementLines)
      .where(and(eq(bankStatementLines.reconciliationId, recId), eq(bankStatementLines.tenantId, tenantId)));
    return this.getLedgerLinesForReconciliation(tenantId, bankAccountId, rec.statementDate, lines);
  }

  async patchStatementLineMatch(tenantId: string, bankAccountId: string, recId: string, lineId: string, input: PatchStatementLineMatchInput) {
    const [rec] = await this.db
      .select()
      .from(bankReconciliations)
      .where(and(eq(bankReconciliations.id, recId), eq(bankReconciliations.tenantId, tenantId), eq(bankReconciliations.bankAccountId, bankAccountId)))
      .limit(1);
    if (!rec) throw new NotFoundException('Reconciliation not found');
    if (rec.status !== 'draft') throw new BadRequestException('Can only match lines in a draft reconciliation');
    const [line] = await this.db
      .select()
      .from(bankStatementLines)
      .where(and(eq(bankStatementLines.id, lineId), eq(bankStatementLines.reconciliationId, recId), eq(bankStatementLines.tenantId, tenantId)))
      .limit(1);
    if (!line) throw new NotFoundException('Statement line not found');
    if (input.matchedJournalLineId != null) {
      const [bank] = await this.db
        .select({ glAccountId: bankAccounts.glAccountId })
        .from(bankAccounts)
        .where(and(eq(bankAccounts.id, bankAccountId), eq(bankAccounts.tenantId, tenantId)))
        .limit(1);
      if (!bank) throw new NotFoundException('Bank account not found');
      const [jel] = await this.db
        .select({ id: journalEntryLines.id })
        .from(journalEntryLines)
        .innerJoin(journalEntries, eq(journalEntryLines.journalEntryId, journalEntries.id))
        .where(
          and(
            eq(journalEntryLines.id, input.matchedJournalLineId),
            eq(journalEntryLines.tenantId, tenantId),
            eq(journalEntryLines.accountId, bank.glAccountId),
            eq(journalEntries.status, 'posted')
          )
        )
        .limit(1);
      if (!jel) throw new BadRequestException('Journal line not found, or does not belong to this bank GL account');
    }
    const [updated] = await this.db
      .update(bankStatementLines)
      .set({ matchedJournalLineId: input.matchedJournalLineId ?? null })
      .where(and(eq(bankStatementLines.id, lineId), eq(bankStatementLines.tenantId, tenantId)))
      .returning();
    return updated;
  }

  async importStatementLines(tenantId: string, reconciliationId: string, input: ImportBankStatementLinesInput) {
    const [rec] = await this.db
      .select()
      .from(bankReconciliations)
      .where(and(eq(bankReconciliations.id, reconciliationId), eq(bankReconciliations.tenantId, tenantId)))
      .limit(1);
    if (!rec) throw new NotFoundException('Reconciliation not found');
    if (rec.status !== 'draft') throw new BadRequestException('Can only import lines into a draft reconciliation');
    if (input.lines.length === 0) return { imported: 0 };
    await this.db.insert(bankStatementLines).values(
      input.lines.map((l) => ({
        tenantId,
        reconciliationId,
        lineDate: l.lineDate,
        description: l.description ?? null,
        amount: l.amount ?? '0',
        reference: l.reference ?? null,
      }))
    );
    return { imported: input.lines.length };
  }

  async createReconciliation(tenantId: string, bankAccountId: string, input: CreateBankReconciliationInput, userId: string) {
    const companyId = await this.getCompanyId(tenantId);
    const [bank] = await this.db
      .select()
      .from(bankAccounts)
      .where(and(eq(bankAccounts.id, bankAccountId), eq(bankAccounts.tenantId, tenantId)))
      .limit(1);
    if (!bank) throw new NotFoundException('Bank account not found');
    const ledgerBalance = await this.getLedgerBalanceForAccount(tenantId, bank.glAccountId, input.statementDate);
    const statementBalance = parseFloat(input.statementBalance || '0');
    const difference = parseFloat((statementBalance - ledgerBalance).toFixed(4));
    const [rec] = await this.db
      .insert(bankReconciliations)
      .values({
        tenantId,
        companyId,
        bankAccountId,
        statementDate: input.statementDate,
        statementBalance: input.statementBalance,
        ledgerBalance: String(ledgerBalance.toFixed(4)),
        difference: String(difference),
        status: 'draft',
        notes: input.notes ?? null,
        createdBy: userId,
      })
      .returning();
    return rec;
  }

  async updateReconciliationStatus(tenantId: string, id: string, status: 'draft' | 'completed') {
    const [rec] = await this.db
      .select()
      .from(bankReconciliations)
      .where(and(eq(bankReconciliations.id, id), eq(bankReconciliations.tenantId, tenantId)))
      .limit(1);
    if (!rec) throw new NotFoundException('Reconciliation not found');
    const [updated] = await this.db
      .update(bankReconciliations)
      .set({ status, updatedAt: new Date() })
      .where(and(eq(bankReconciliations.id, id), eq(bankReconciliations.tenantId, tenantId)))
      .returning();
    return updated;
  }

  async getLedgerBalancePreview(tenantId: string, bankAccountId: string, asOfDate: string) {
    const [bank] = await this.db
      .select()
      .from(bankAccounts)
      .where(and(eq(bankAccounts.id, bankAccountId), eq(bankAccounts.tenantId, tenantId)))
      .limit(1);
    if (!bank) throw new NotFoundException('Bank account not found');
    const balance = await this.getLedgerBalanceForAccount(tenantId, bank.glAccountId, asOfDate);
    return { ledgerBalance: balance.toFixed(4), currency: bank.currency };
  }

  async createFundTransfer(tenantId: string, input: CreateFundTransferInput, userId: string) {
    if (input.fromBankAccountId === input.toBankAccountId) {
      throw new BadRequestException('Source and destination bank accounts must be different');
    }
    const amount = parseFloat(input.amount || '0');
    if (amount <= 0 || !Number.isFinite(amount)) {
      throw new BadRequestException('Amount must be a positive number');
    }
    const fromBank = await this.getOne(tenantId, input.fromBankAccountId);
    const toBank = await this.getOne(tenantId, input.toBankAccountId);
    const amountStr = amount.toFixed(4);
    await this.ledgerService.createAndPostJournalEntry(tenantId, userId, {
      entryDate: input.transferDate,
      entryType: JournalEntryType.MANUAL,
      description: `Transfer to ${toBank.name}`,
      reference: input.reference ?? undefined,
      lines: [
        { accountId: toBank.glAccountId, debit: amountStr, credit: '0', description: `Transfer from ${fromBank.name}` },
        { accountId: fromBank.glAccountId, debit: '0', credit: amountStr, description: `Transfer to ${toBank.name}` },
      ],
    });
    return { success: true, message: 'Transfer posted' };
  }
}
