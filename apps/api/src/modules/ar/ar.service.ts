import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { eq, and, asc, desc, gt, isNotNull } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import {
  salesInvoices,
  salesInvoiceLines,
  receipts,
  receiptAllocations,
  companies,
  customers,
} from '@accounting/db';
import type {
  CreateSalesInvoiceInput,
  UpdateSalesInvoiceInput,
  CreateReceiptInput,
} from '@accounting/shared';
import { JournalEntryType } from '@accounting/shared';
import { LedgerService } from '../ledger/ledger.service';

const DEFAULT_ACCOUNT_CODES = {
  receivable: '1121',
  revenue: '4101',
  cash: '1111',
};

@Injectable()
export class ArService {
  constructor(
    @Inject(DRIZZLE) private db: any,
    private ledgerService: LedgerService,
  ) {}

  private async getCompanyId(tenantId: string) {
    const [c] = await this.db.select().from(companies).where(eq(companies.tenantId, tenantId)).limit(1);
    if (!c) throw new BadRequestException('Company not set up');
    return c.id;
  }

  async listSalesInvoices(tenantId: string, customerId?: string) {
    const companyId = await this.getCompanyId(tenantId);
    const conditions = [
      eq(salesInvoices.tenantId, tenantId),
      eq(salesInvoices.companyId, companyId),
      ...(customerId ? [eq(salesInvoices.customerId, customerId)] : []),
    ];
    return this.db
      .select({
        id: salesInvoices.id,
        invoiceNumber: salesInvoices.invoiceNumber,
        invoiceDate: salesInvoices.invoiceDate,
        dueDate: salesInvoices.dueDate,
        total: salesInvoices.total,
        currency: salesInvoices.currency,
        status: salesInvoices.status,
        reference: salesInvoices.reference,
        customerId: salesInvoices.customerId,
        customerName: customers.name,
      })
      .from(salesInvoices)
      .leftJoin(customers, eq(salesInvoices.customerId, customers.id))
      .where(and(...conditions))
      .orderBy(desc(salesInvoices.invoiceDate), desc(salesInvoices.createdAt));
  }

  async getSalesInvoice(tenantId: string, id: string) {
    const [inv] = await this.db
      .select()
      .from(salesInvoices)
      .where(and(eq(salesInvoices.id, id), eq(salesInvoices.tenantId, tenantId)))
      .limit(1);
    if (!inv) throw new NotFoundException('Sales invoice not found');
    const lines = await this.db
      .select()
      .from(salesInvoiceLines)
      .where(and(eq(salesInvoiceLines.salesInvoiceId, id), eq(salesInvoiceLines.tenantId, tenantId)))
      .orderBy(asc(salesInvoiceLines.sortOrder), asc(salesInvoiceLines.createdAt));
    return { ...inv, lines };
  }

  async createSalesInvoice(tenantId: string, input: CreateSalesInvoiceInput) {
    const companyId = await this.getCompanyId(tenantId);
    const [existing] = await this.db
      .select()
      .from(salesInvoices)
      .where(
        and(
          eq(salesInvoices.tenantId, tenantId),
          eq(salesInvoices.companyId, companyId),
          eq(salesInvoices.invoiceNumber, input.invoiceNumber)
        )
      )
      .limit(1);
    if (existing) throw new BadRequestException(`Invoice number ${input.invoiceNumber} already exists`);

    const [inv] = await this.db
      .insert(salesInvoices)
      .values({
        tenantId,
        companyId,
        customerId: input.customerId,
        invoiceNumber: input.invoiceNumber,
        invoiceDate: input.invoiceDate,
        dueDate: input.dueDate,
        subtotal: input.subtotal ?? '0',
        taxTotal: input.taxTotal ?? '0',
        total: input.total ?? '0',
        currency: input.currency ?? 'PKR',
        exchangeRate: input.exchangeRate ?? '1',
        status: 'draft',
        reference: input.reference ?? null,
        notes: input.notes ?? null,
      })
      .returning();
    if (!inv) throw new BadRequestException('Failed to create invoice');

    if (input.lines && input.lines.length > 0) {
      await this.db.insert(salesInvoiceLines).values(
        input.lines.map((line, i) => ({
          tenantId,
          salesInvoiceId: inv.id,
          description: line.description,
          quantity: line.quantity ?? '1',
          unitPrice: line.unitPrice ?? '0',
          amount: line.amount ?? '0',
          sortOrder: String(i),
        }))
      );
    }
    return this.getSalesInvoice(tenantId, inv.id);
  }

  async updateSalesInvoice(tenantId: string, id: string, input: UpdateSalesInvoiceInput) {
    const [existing] = await this.db
      .select()
      .from(salesInvoices)
      .where(and(eq(salesInvoices.id, id), eq(salesInvoices.tenantId, tenantId)))
      .limit(1);
    if (!existing) throw new NotFoundException('Sales invoice not found');
    if (existing.status !== 'draft') throw new BadRequestException('Only draft invoices can be updated');

    if (input.invoiceNumber !== undefined && input.invoiceNumber !== existing.invoiceNumber) {
      const [dupe] = await this.db
        .select()
        .from(salesInvoices)
        .where(
          and(
            eq(salesInvoices.tenantId, tenantId),
            eq(salesInvoices.companyId, existing.companyId),
            eq(salesInvoices.invoiceNumber, input.invoiceNumber)
          )
        )
        .limit(1);
      if (dupe) throw new BadRequestException(`Invoice number ${input.invoiceNumber} already exists`);
    }

    const updatePayload: Record<string, unknown> = { ...input, updatedAt: new Date() };
    if (input.exchangeRate === undefined) delete updatePayload.exchangeRate;
    await this.db
      .update(salesInvoices)
      .set(updatePayload as any)
      .where(and(eq(salesInvoices.id, id), eq(salesInvoices.tenantId, tenantId)));

    if (input.lines !== undefined) {
      await this.db
        .delete(salesInvoiceLines)
        .where(and(eq(salesInvoiceLines.salesInvoiceId, id), eq(salesInvoiceLines.tenantId, tenantId)));
      if (input.lines.length > 0) {
        await this.db.insert(salesInvoiceLines).values(
          input.lines.map((line, i) => ({
            tenantId,
            salesInvoiceId: id,
            description: line.description,
            quantity: line.quantity ?? '1',
            unitPrice: line.unitPrice ?? '0',
            amount: line.amount ?? '0',
            sortOrder: String(i),
          }))
        );
      }
    }
    return this.getSalesInvoice(tenantId, id);
  }

  private async getDefaultAccountCodes(tenantId: string): Promise<{ receivable: string; revenue: string; cash: string }> {
    const [c] = await this.db.select().from(companies).where(eq(companies.tenantId, tenantId)).limit(1);
    const settings = (c?.settings as Record<string, unknown>) ?? {};
    const codes = (settings.defaultAccountCodes as Record<string, string>) ?? DEFAULT_ACCOUNT_CODES;
    return {
      receivable: codes.receivable ?? DEFAULT_ACCOUNT_CODES.receivable,
      revenue: codes.revenue ?? DEFAULT_ACCOUNT_CODES.revenue,
      cash: codes.cash ?? DEFAULT_ACCOUNT_CODES.cash,
    };
  }

  async postSalesInvoice(tenantId: string, id: string, userId: string) {
    const [inv] = await this.db
      .select()
      .from(salesInvoices)
      .where(and(eq(salesInvoices.id, id), eq(salesInvoices.tenantId, tenantId)))
      .limit(1);
    if (!inv) throw new NotFoundException('Sales invoice not found');
    if (inv.status !== 'draft') throw new BadRequestException('Only draft invoices can be posted');
    const [updated] = await this.db
      .update(salesInvoices)
      .set({ status: 'posted', updatedAt: new Date() })
      .where(and(eq(salesInvoices.id, id), eq(salesInvoices.tenantId, tenantId)))
      .returning();
    const total = String(inv.total ?? '0');
    if (parseFloat(total) > 0) {
      const codes = await this.getDefaultAccountCodes(tenantId);
      const ids = await this.ledgerService.getAccountIdsByCodes(tenantId, [
        codes.receivable,
        codes.revenue,
      ]);
      const receivableId = ids[codes.receivable];
      const revenueId = ids[codes.revenue];
      if (receivableId && revenueId) {
        await this.ledgerService.createAndPostJournalEntry(tenantId, userId, {
          entryDate: inv.invoiceDate,
          entryType: JournalEntryType.MANUAL,
          description: `Sales Invoice ${inv.invoiceNumber}`,
          reference: inv.invoiceNumber,
          lines: [
            { accountId: receivableId, debit: total, credit: '0', description: `Invoice ${inv.invoiceNumber}` },
            { accountId: revenueId, debit: '0', credit: total, description: `Sales ${inv.invoiceNumber}` },
          ],
        });
      }
    }
    return updated;
  }

  async voidSalesInvoice(tenantId: string, id: string) {
    const [inv] = await this.db
      .select()
      .from(salesInvoices)
      .where(and(eq(salesInvoices.id, id), eq(salesInvoices.tenantId, tenantId)))
      .limit(1);
    if (!inv) throw new NotFoundException('Sales invoice not found');
    if (inv.status === 'void') throw new BadRequestException('Invoice is already void');
    const [updated] = await this.db
      .update(salesInvoices)
      .set({ status: 'void', updatedAt: new Date() })
      .where(and(eq(salesInvoices.id, id), eq(salesInvoices.tenantId, tenantId)))
      .returning();
    return updated;
  }

  async listReceipts(tenantId: string, customerId?: string, postDated?: boolean) {
    const companyId = await this.getCompanyId(tenantId);
    const conditions = [
      eq(receipts.tenantId, tenantId),
      eq(receipts.companyId, companyId),
      ...(customerId ? [eq(receipts.customerId, customerId)] : []),
      ...(postDated
        ? [
            eq(receipts.paymentMethod, 'cheque'),
            isNotNull(receipts.chequeDate),
            gt(receipts.chequeDate, new Date().toISOString().slice(0, 10)),
          ]
        : []),
    ];
    return this.db
      .select({
        id: receipts.id,
        receiptDate: receipts.receiptDate,
        amount: receipts.amount,
        paymentMethod: receipts.paymentMethod,
        reference: receipts.reference,
        chequeNumber: receipts.chequeNumber,
        chequeDate: receipts.chequeDate,
        customerId: receipts.customerId,
        customerName: customers.name,
      })
      .from(receipts)
      .leftJoin(customers, eq(receipts.customerId, customers.id))
      .where(and(...conditions))
      .orderBy(desc(receipts.receiptDate), desc(receipts.createdAt));
  }

  async createReceipt(tenantId: string, input: CreateReceiptInput, userId: string) {
    const companyId = await this.getCompanyId(tenantId);
    const [rec] = await this.db
      .insert(receipts)
      .values({
        tenantId,
        companyId,
        customerId: input.customerId,
        receiptDate: input.receiptDate,
        amount: input.amount,
        paymentMethod: input.paymentMethod ?? 'cash',
        reference: input.reference ?? null,
        notes: input.notes ?? null,
        chequeNumber: input.chequeNumber ?? null,
        chequeDate: input.chequeDate ?? null,
        settlementExchangeRate: input.settlementExchangeRate ?? null,
      })
      .returning();
    if (!rec) throw new BadRequestException('Failed to create receipt');

    if (input.allocations && input.allocations.length > 0) {
      await this.db.insert(receiptAllocations).values(
        input.allocations.map((a) => ({
          tenantId,
          receiptId: rec.id,
          salesInvoiceId: a.salesInvoiceId,
          amountAllocated: a.amountAllocated ?? '0',
        }))
      );
    }
    const amount = String(input.amount ?? '0');
    if (parseFloat(amount) > 0) {
      const codes = await this.getDefaultAccountCodes(tenantId);
      const ids = await this.ledgerService.getAccountIdsByCodes(tenantId, [codes.cash, codes.receivable]);
      const cashId = ids[codes.cash];
      const receivableId = ids[codes.receivable];
      if (cashId && receivableId) {
        const lines = await this.buildReceiptJournalLines(
          tenantId,
          rec.id,
          input.amount!,
          input.settlementExchangeRate,
        );
        if (lines) {
          await this.ledgerService.createAndPostJournalEntry(tenantId, userId, {
            entryDate: input.receiptDate,
            entryType: JournalEntryType.MANUAL,
            description: `Receipt ${rec.reference ?? rec.id.slice(0, 8)}`,
            reference: rec.reference ?? undefined,
            lines,
          });
        } else {
          await this.ledgerService.createAndPostJournalEntry(tenantId, userId, {
            entryDate: input.receiptDate,
            entryType: JournalEntryType.MANUAL,
            description: `Receipt ${rec.reference ?? rec.id.slice(0, 8)}`,
            reference: rec.reference ?? undefined,
            lines: [
              { accountId: cashId, debit: amount, credit: '0', description: 'Customer receipt' },
              { accountId: receivableId, debit: '0', credit: amount, description: 'Customer receipt' },
            ],
          });
        }
      }
    }
    return rec;
  }

  /** Build JE lines for receipt posting; when settlementExchangeRate and FC allocations exist, includes realized G/L. Returns null to use simple two-line JE. */
  private async buildReceiptJournalLines(
    tenantId: string,
    receiptId: string,
    amountStr: string,
    settlementExchangeRateStr: string | undefined,
  ): Promise<{ accountId: string; debit: string; credit: string; description: string }[] | null> {
    const [company] = await this.db.select().from(companies).where(eq(companies.tenantId, tenantId)).limit(1);
    const baseCurrency = (company?.baseCurrency as string) ?? 'PKR';
    const settings = (company?.settings as Record<string, unknown>) ?? {};
    const realizedGainLossAccountId = settings.realizedGainLossAccountId as string | undefined;
    const settlementRate = settlementExchangeRateStr ? parseFloat(settlementExchangeRateStr) : null;
    if (settlementRate == null || settlementRate <= 0) return null;

    const allocationsWithInv = await this.db
      .select({
        amountAllocated: receiptAllocations.amountAllocated,
        currency: salesInvoices.currency,
        exchangeRate: salesInvoices.exchangeRate,
      })
      .from(receiptAllocations)
      .innerJoin(salesInvoices, eq(receiptAllocations.salesInvoiceId, salesInvoices.id))
      .where(and(eq(receiptAllocations.receiptId, receiptId), eq(receiptAllocations.tenantId, tenantId)));

    if (allocationsWithInv.length === 0) return null;

    let receivableInBase = 0;
    let hasFcWithRate = false;
    for (const a of allocationsWithInv) {
      const amt = parseFloat(a.amountAllocated || '0');
      const invRate = a.exchangeRate != null ? parseFloat(String(a.exchangeRate)) : 1;
      receivableInBase += amt * invRate;
      if (a.currency !== baseCurrency && a.exchangeRate != null) hasFcWithRate = true;
    }
    const cashInBase = parseFloat(amountStr || '0') * settlementRate;
    const realizedGL = cashInBase - receivableInBase;
    const addGL = hasFcWithRate && realizedGainLossAccountId && Math.abs(realizedGL) > 0.0001;

    const codes = await this.getDefaultAccountCodes(tenantId);
    const ids = await this.ledgerService.getAccountIdsByCodes(tenantId, [codes.cash, codes.receivable]);
    const cashId = ids[codes.cash];
    const receivableId = ids[codes.receivable];
    if (!cashId || !receivableId) return null;

    const lines: { accountId: string; debit: string; credit: string; description: string }[] = [
      { accountId: cashId, debit: cashInBase.toFixed(4), credit: '0', description: 'Customer receipt' },
      { accountId: receivableId, debit: '0', credit: receivableInBase.toFixed(4), description: 'Customer receipt' },
    ];
    if (addGL) {
      const glId = realizedGainLossAccountId;
      if (realizedGL > 0) {
        lines.push({ accountId: glId, debit: '0', credit: realizedGL.toFixed(4), description: 'Realized FX gain' });
      } else {
        lines.push({ accountId: glId, debit: (-realizedGL).toFixed(4), credit: '0', description: 'Realized FX loss' });
      }
    }
    return lines;
  }

  async getAgingReport(tenantId: string, asOfDateStr?: string) {
    const companyId = await this.getCompanyId(tenantId);
    const asOf = asOfDateStr ? new Date(asOfDateStr) : new Date();
    const asOfDate = asOf.toISOString().slice(0, 10);

    const invoices = await this.db
      .select({
        id: salesInvoices.id,
        customerId: salesInvoices.customerId,
        customerName: customers.name,
        total: salesInvoices.total,
        dueDate: salesInvoices.dueDate,
      })
      .from(salesInvoices)
      .leftJoin(customers, eq(salesInvoices.customerId, customers.id))
      .where(
        and(
          eq(salesInvoices.tenantId, tenantId),
          eq(salesInvoices.companyId, companyId),
          eq(salesInvoices.status, 'posted')
        )
      );

    const allocations = await this.db
      .select({
        salesInvoiceId: receiptAllocations.salesInvoiceId,
        amountAllocated: receiptAllocations.amountAllocated,
      })
      .from(receiptAllocations)
      .where(eq(receiptAllocations.tenantId, tenantId));

    const allocatedByInvoice = new Map<string, number>();
    for (const a of allocations) {
      const current = allocatedByInvoice.get(a.salesInvoiceId) ?? 0;
      allocatedByInvoice.set(a.salesInvoiceId, current + parseFloat(a.amountAllocated || '0'));
    }

    const buckets = { current: 0, days1_30: 0, days31_60: 0, days61_90: 0, days90Plus: 0 };
    type BucketKey = keyof typeof buckets;
    const byCustomer = new Map<
      string,
      { customerId: string; customerName: string | null; totalOutstanding: number; current: number; days1_30: number; days31_60: number; days61_90: number; days90Plus: number }
    >();

    for (const inv of invoices) {
      const total = parseFloat(inv.total || '0');
      const allocated = allocatedByInvoice.get(inv.id) ?? 0;
      const outstanding = total - allocated;
      if (outstanding <= 0) continue;

      const due = new Date(inv.dueDate);
      const daysOverdue = Math.floor((asOf.getTime() - due.getTime()) / (24 * 60 * 60 * 1000));
      let bucket: BucketKey = 'current';
      if (daysOverdue <= 0) bucket = 'current';
      else if (daysOverdue <= 30) bucket = 'days1_30';
      else if (daysOverdue <= 60) bucket = 'days31_60';
      else if (daysOverdue <= 90) bucket = 'days61_90';
      else bucket = 'days90Plus';

      const cid = inv.customerId;
      if (!byCustomer.has(cid)) {
        byCustomer.set(cid, {
          customerId: cid,
          customerName: inv.customerName,
          totalOutstanding: 0,
          current: 0,
          days1_30: 0,
          days31_60: 0,
          days61_90: 0,
          days90Plus: 0,
        });
      }
      const row = byCustomer.get(cid)!;
      row.totalOutstanding += outstanding;
      row[bucket] += outstanding;
    }

    return {
      asOfDate,
      rows: Array.from(byCustomer.values()).sort((a, b) => b.totalOutstanding - a.totalOutstanding),
    };
  }

  async getCustomerStatement(tenantId: string, customerId: string, startDate?: string, endDate?: string) {
    const companyId = await this.getCompanyId(tenantId);
    const [customer] = await this.db
      .select()
      .from(customers)
      .where(and(eq(customers.id, customerId), eq(customers.tenantId, tenantId)))
      .limit(1);
    if (!customer) throw new NotFoundException('Customer not found');

    const invoiceList = await this.db
      .select({ id: salesInvoices.id, invoiceNumber: salesInvoices.invoiceNumber, invoiceDate: salesInvoices.invoiceDate, total: salesInvoices.total })
      .from(salesInvoices)
      .where(
        and(
          eq(salesInvoices.tenantId, tenantId),
          eq(salesInvoices.companyId, companyId),
          eq(salesInvoices.customerId, customerId),
          eq(salesInvoices.status, 'posted')
        )
      );
    const recList = await this.db
      .select({ id: receipts.id, receiptDate: receipts.receiptDate, reference: receipts.reference, amount: receipts.amount })
      .from(receipts)
      .where(
        and(
          eq(receipts.tenantId, tenantId),
          eq(receipts.companyId, companyId),
          eq(receipts.customerId, customerId)
        )
      );

    type Tx = { date: string; type: 'invoice' | 'receipt'; reference: string; debit: number; credit: number };
    const transactions: Tx[] = [];
    for (const inv of invoiceList) {
      const inRange = (!startDate || inv.invoiceDate >= startDate) && (!endDate || inv.invoiceDate <= endDate);
      if (inRange) {
        transactions.push({
          date: inv.invoiceDate,
          type: 'invoice',
          reference: inv.invoiceNumber,
          debit: parseFloat(inv.total || '0'),
          credit: 0,
        });
      }
    }
    for (const rec of recList) {
      const inRange = (!startDate || rec.receiptDate >= startDate) && (!endDate || rec.receiptDate <= endDate);
      if (inRange) {
        transactions.push({
          date: rec.receiptDate,
          type: 'receipt',
          reference: rec.reference || `Receipt ${rec.id.slice(0, 8)}`,
          debit: 0,
          credit: parseFloat(rec.amount || '0'),
        });
      }
    }
    transactions.sort((a, b) => a.date.localeCompare(b.date));

    let balance = 0;
    const rows = transactions.map((t) => {
      balance += t.debit - t.credit;
      return { ...t, balance };
    });

    return {
      customer: { id: customer.id, name: customer.name, code: customer.code },
      startDate: startDate ?? null,
      endDate: endDate ?? null,
      transactions: rows,
    };
  }
}
