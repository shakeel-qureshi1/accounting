import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { eq, and, sql, between, inArray, gte, lte, asc } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import { accounts, journalEntries, journalEntryLines, fiscalPeriods, companies } from '@accounting/db';

@Injectable()
export class ReportService {
  constructor(@Inject(DRIZZLE) private db: any) {}

  async trialBalance(tenantId: string, params: { asOfDate?: string; fiscalPeriodId?: string }) {
    const conditions = [
      eq(journalEntries.tenantId, tenantId),
      eq(journalEntries.status, 'posted'),
    ];

    if (params.asOfDate) {
      conditions.push(sql`${journalEntries.entryDate} <= ${params.asOfDate}`);
    }

    const rows = await this.db
      .select({
        accountId: accounts.id,
        accountCode: accounts.code,
        accountName: accounts.name,
        accountType: accounts.accountType,
        level: accounts.level,
        isGroup: accounts.isGroup,
        openingBalance: accounts.openingBalance,
        openingBalanceType: accounts.openingBalanceType,
        totalDebit: sql<string>`COALESCE(SUM(${journalEntryLines.debit}), 0)::text`,
        totalCredit: sql<string>`COALESCE(SUM(${journalEntryLines.credit}), 0)::text`,
      })
      .from(accounts)
      .leftJoin(journalEntryLines, and(
        eq(journalEntryLines.accountId, accounts.id),
        sql`${journalEntryLines.journalEntryId} IN (
          SELECT id FROM journal_entries
          WHERE tenant_id = ${tenantId}
          AND status = 'posted'
          ${params.asOfDate ? sql`AND entry_date <= ${params.asOfDate}` : sql``}
        )`,
      ))
      .where(and(eq(accounts.tenantId, tenantId), eq(accounts.isGroup, false)))
      .groupBy(accounts.id, accounts.code, accounts.name, accounts.accountType,
        accounts.level, accounts.isGroup, accounts.openingBalance, accounts.openingBalanceType)
      .orderBy(accounts.code);

    let totalDebitSum = 0;
    let totalCreditSum = 0;

    const result = rows.map((row: any) => {
      let debit = parseFloat(row.totalDebit);
      let credit = parseFloat(row.totalCredit);

      const opening = parseFloat(row.openingBalance || '0');
      if (opening > 0) {
        if (row.openingBalanceType === 'debit') debit += opening;
        else credit += opening;
      }

      const net = debit - credit;
      const finalDebit = net > 0 ? net : 0;
      const finalCredit = net < 0 ? Math.abs(net) : 0;

      totalDebitSum += finalDebit;
      totalCreditSum += finalCredit;

      return {
        accountId: row.accountId,
        accountCode: row.accountCode,
        accountName: row.accountName,
        accountType: row.accountType,
        debit: finalDebit.toFixed(4),
        credit: finalCredit.toFixed(4),
      };
    }).filter((r: any) => parseFloat(r.debit) !== 0 || parseFloat(r.credit) !== 0);

    return {
      rows: result,
      totals: {
        debit: totalDebitSum.toFixed(4),
        credit: totalCreditSum.toFixed(4),
        balanced: Math.abs(totalDebitSum - totalCreditSum) < 0.01,
      },
    };
  }

  async generalLedger(tenantId: string, params: {
    accountId: string;
    startDate?: string;
    endDate?: string;
  }) {
    const conditions = [
      eq(journalEntryLines.accountId, params.accountId),
      eq(journalEntries.tenantId, tenantId),
      eq(journalEntries.status, 'posted'),
    ];

    if (params.startDate && params.endDate) {
      conditions.push(between(journalEntries.entryDate, params.startDate, params.endDate));
    }

    const rows = await this.db
      .select({
        date: journalEntries.entryDate,
        entryNumber: journalEntries.entryNumber,
        description: journalEntries.description,
        lineDescription: journalEntryLines.description,
        debit: journalEntryLines.debit,
        credit: journalEntryLines.credit,
      })
      .from(journalEntryLines)
      .innerJoin(journalEntries, eq(journalEntryLines.journalEntryId, journalEntries.id))
      .where(and(...conditions))
      .orderBy(journalEntries.entryDate, journalEntries.entryNumber);

    let balance = 0;
    const result = rows.map((row: any) => {
      const debit = parseFloat(row.debit);
      const credit = parseFloat(row.credit);
      balance += debit - credit;

      return {
        date: row.date,
        entryNumber: row.entryNumber,
        description: row.lineDescription || row.description,
        debit: debit.toFixed(4),
        credit: credit.toFixed(4),
        balance: balance.toFixed(4),
      };
    });

    return { rows: result, closingBalance: balance.toFixed(4) };
  }

  async cashBook(tenantId: string, params: { startDate?: string; endDate?: string }) {
    const [company] = await this.db
      .select()
      .from(companies)
      .where(eq(companies.tenantId, tenantId))
      .limit(1);
    if (!company) throw new NotFoundException('Company not set up');
    const settings = (company.settings as Record<string, unknown>) ?? {};
    const defaultCodes = (settings.defaultAccountCodes as Record<string, string>) ?? {};
    const cashCode = defaultCodes.cash ?? '1111';

    const [cashAccount] = await this.db
      .select()
      .from(accounts)
      .where(
        and(
          eq(accounts.tenantId, tenantId),
          eq(accounts.companyId, company.id),
          eq(accounts.code, cashCode),
          eq(accounts.isGroup, false)
        )
      )
      .limit(1);
    if (!cashAccount) throw new NotFoundException(`Cash account (${cashCode}) not found. Set default accounts in Company settings.`);

    const conditions = [
      eq(journalEntryLines.tenantId, tenantId),
      eq(journalEntryLines.accountId, cashAccount.id),
      eq(journalEntries.status, 'posted'),
    ];
    if (params.startDate) conditions.push(gte(journalEntries.entryDate, params.startDate));
    if (params.endDate) conditions.push(lte(journalEntries.entryDate, params.endDate));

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

    return {
      account: {
        id: cashAccount.id,
        code: cashAccount.code,
        name: cashAccount.name,
        currency: company.baseCurrency ?? 'PKR',
      },
      transactions: rows,
    };
  }

  async dayBook(tenantId: string, params: { date?: string; startDate?: string; endDate?: string }) {
    const conditions = [
      eq(journalEntries.tenantId, tenantId),
      eq(journalEntries.status, 'posted'),
    ];

    if (params.date) {
      conditions.push(eq(journalEntries.entryDate, params.date));
    } else if (params.startDate && params.endDate) {
      conditions.push(between(journalEntries.entryDate, params.startDate, params.endDate));
    }

    const entries = await this.db
      .select()
      .from(journalEntries)
      .where(and(...conditions))
      .orderBy(journalEntries.entryDate, journalEntries.entryNumber);

    const result = [];
    for (const entry of entries) {
      const lines = await this.db
        .select({
          accountCode: accounts.code,
          accountName: accounts.name,
          debit: journalEntryLines.debit,
          credit: journalEntryLines.credit,
          description: journalEntryLines.description,
        })
        .from(journalEntryLines)
        .innerJoin(accounts, eq(journalEntryLines.accountId, accounts.id))
        .where(eq(journalEntryLines.journalEntryId, entry.id));

      result.push({ ...entry, lines });
    }

    return result;
  }

  async balanceSheet(tenantId: string, params: { asOfDate: string }) {
    const tb = await this.trialBalance(tenantId, { asOfDate: params.asOfDate });

    const assets: any[] = [];
    const liabilities: any[] = [];
    const equity: any[] = [];

    let totalAssets = 0;
    let totalLiabilities = 0;
    let totalEquity = 0;

    for (const row of tb.rows) {
      const debit = parseFloat(row.debit);
      const credit = parseFloat(row.credit);
      const balance = debit - credit;

      switch (row.accountType) {
        case 'asset':
          assets.push({ ...row, balance: balance.toFixed(4) });
          totalAssets += balance;
          break;
        case 'liability':
          liabilities.push({ ...row, balance: Math.abs(balance).toFixed(4) });
          totalLiabilities += Math.abs(balance);
          break;
        case 'equity':
          equity.push({ ...row, balance: Math.abs(balance).toFixed(4) });
          totalEquity += Math.abs(balance);
          break;
      }
    }

    const netIncome = await this.calculateNetIncome(tenantId, params.asOfDate);
    totalEquity += netIncome;

    return {
      asOfDate: params.asOfDate,
      assets: { items: assets, total: totalAssets.toFixed(4) },
      liabilities: { items: liabilities, total: totalLiabilities.toFixed(4) },
      equity: {
        items: [...equity, { accountCode: '', accountName: 'Net Income (Current Year)', accountType: 'equity', balance: netIncome.toFixed(4) }],
        total: totalEquity.toFixed(4),
      },
      liabilitiesAndEquity: (totalLiabilities + totalEquity).toFixed(4),
      balanced: Math.abs(totalAssets - (totalLiabilities + totalEquity)) < 0.01,
    };
  }

  async profitAndLoss(tenantId: string, params: { startDate: string; endDate: string }) {
    const conditions = [
      eq(journalEntries.tenantId, tenantId),
      eq(journalEntries.status, 'posted'),
      between(journalEntries.entryDate, params.startDate, params.endDate),
    ];

    const rows = await this.db
      .select({
        accountId: accounts.id,
        accountCode: accounts.code,
        accountName: accounts.name,
        accountType: accounts.accountType,
        totalDebit: sql<string>`COALESCE(SUM(${journalEntryLines.debit}), 0)::text`,
        totalCredit: sql<string>`COALESCE(SUM(${journalEntryLines.credit}), 0)::text`,
      })
      .from(journalEntryLines)
      .innerJoin(journalEntries, eq(journalEntryLines.journalEntryId, journalEntries.id))
      .innerJoin(accounts, eq(journalEntryLines.accountId, accounts.id))
      .where(and(
        ...conditions,
        inArray(accounts.accountType, ['revenue', 'cogs', 'expense']),
      ))
      .groupBy(accounts.id, accounts.code, accounts.name, accounts.accountType)
      .orderBy(accounts.code);

    const revenue: any[] = [];
    const cogs: any[] = [];
    const expenses: any[] = [];
    let totalRevenue = 0;
    let totalCogs = 0;
    let totalExpenses = 0;

    for (const row of rows) {
      const credit = parseFloat(row.totalCredit);
      const debit = parseFloat(row.totalDebit);

      switch (row.accountType) {
        case 'revenue': {
          const amount = credit - debit;
          revenue.push({ ...row, amount: amount.toFixed(4) });
          totalRevenue += amount;
          break;
        }
        case 'cogs': {
          const amount = debit - credit;
          cogs.push({ ...row, amount: amount.toFixed(4) });
          totalCogs += amount;
          break;
        }
        case 'expense': {
          const amount = debit - credit;
          expenses.push({ ...row, amount: amount.toFixed(4) });
          totalExpenses += amount;
          break;
        }
      }
    }

    const grossProfit = totalRevenue - totalCogs;
    const netIncome = grossProfit - totalExpenses;

    return {
      period: { startDate: params.startDate, endDate: params.endDate },
      revenue: { items: revenue, total: totalRevenue.toFixed(4) },
      costOfGoodsSold: { items: cogs, total: totalCogs.toFixed(4) },
      grossProfit: grossProfit.toFixed(4),
      operatingExpenses: { items: expenses, total: totalExpenses.toFixed(4) },
      netIncome: netIncome.toFixed(4),
    };
  }

  private async calculateNetIncome(tenantId: string, asOfDate: string): Promise<number> {
    const rows = await this.db
      .select({
        accountType: accounts.accountType,
        totalDebit: sql<string>`COALESCE(SUM(${journalEntryLines.debit}), 0)::text`,
        totalCredit: sql<string>`COALESCE(SUM(${journalEntryLines.credit}), 0)::text`,
      })
      .from(journalEntryLines)
      .innerJoin(journalEntries, eq(journalEntryLines.journalEntryId, journalEntries.id))
      .innerJoin(accounts, eq(journalEntryLines.accountId, accounts.id))
      .where(and(
        eq(journalEntries.tenantId, tenantId),
        eq(journalEntries.status, 'posted'),
        sql`${journalEntries.entryDate} <= ${asOfDate}`,
        inArray(accounts.accountType, ['revenue', 'cogs', 'expense']),
      ))
      .groupBy(accounts.accountType);

    let revenue = 0;
    let expenses = 0;

    for (const row of rows) {
      const debit = parseFloat(row.totalDebit);
      const credit = parseFloat(row.totalCredit);

      if (row.accountType === 'revenue') {
        revenue += credit - debit;
      } else {
        expenses += debit - credit;
      }
    }

    return revenue - expenses;
  }
}
