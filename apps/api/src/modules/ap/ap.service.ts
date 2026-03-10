import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { eq, and, asc, desc, sql } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import {
  purchaseInvoices,
  purchaseInvoiceLines,
  payments,
  paymentAllocations,
  companies,
  vendors,
  whtRates,
  withholdingTransactions,
} from '@accounting/db';
import type {
  CreatePurchaseInvoiceInput,
  UpdatePurchaseInvoiceInput,
  CreatePaymentInput,
  UpdatePaymentChequeStatusInput,
} from '@accounting/shared';
import { JournalEntryType } from '@accounting/shared';
import { LedgerService } from '../ledger/ledger.service';

const DEFAULT_ACCOUNT_CODES = {
  payable: '2111',
  expense: '5101',
  cash: '1111',
};

@Injectable()
export class ApService {
  constructor(
    @Inject(DRIZZLE) private db: any,
    private ledgerService: LedgerService,
  ) {}

  private async getCompanyId(tenantId: string) {
    const [c] = await this.db.select().from(companies).where(eq(companies.tenantId, tenantId)).limit(1);
    if (!c) throw new BadRequestException('Company not set up');
    return c.id;
  }

  async listPurchaseInvoices(tenantId: string, vendorId?: string) {
    const companyId = await this.getCompanyId(tenantId);
    const conditions = [
      eq(purchaseInvoices.tenantId, tenantId),
      eq(purchaseInvoices.companyId, companyId),
      ...(vendorId ? [eq(purchaseInvoices.vendorId, vendorId)] : []),
    ];
    return this.db
      .select({
        id: purchaseInvoices.id,
        invoiceNumber: purchaseInvoices.invoiceNumber,
        invoiceDate: purchaseInvoices.invoiceDate,
        dueDate: purchaseInvoices.dueDate,
        total: purchaseInvoices.total,
        currency: purchaseInvoices.currency,
        status: purchaseInvoices.status,
        reference: purchaseInvoices.reference,
        vendorId: purchaseInvoices.vendorId,
        vendorName: vendors.name,
        approvedAt: purchaseInvoices.approvedAt,
      })
      .from(purchaseInvoices)
      .leftJoin(vendors, eq(purchaseInvoices.vendorId, vendors.id))
      .where(and(...conditions))
      .orderBy(desc(purchaseInvoices.invoiceDate), desc(purchaseInvoices.createdAt));
  }

  async getPurchaseInvoice(tenantId: string, id: string) {
    const [inv] = await this.db
      .select()
      .from(purchaseInvoices)
      .where(and(eq(purchaseInvoices.id, id), eq(purchaseInvoices.tenantId, tenantId)))
      .limit(1);
    if (!inv) throw new NotFoundException('Purchase invoice not found');
    const lines = await this.db
      .select()
      .from(purchaseInvoiceLines)
      .where(and(eq(purchaseInvoiceLines.purchaseInvoiceId, id), eq(purchaseInvoiceLines.tenantId, tenantId)))
      .orderBy(asc(purchaseInvoiceLines.sortOrder), asc(purchaseInvoiceLines.createdAt));
    return { ...inv, lines };
  }

  async createPurchaseInvoice(tenantId: string, input: CreatePurchaseInvoiceInput) {
    const companyId = await this.getCompanyId(tenantId);
    const [existing] = await this.db
      .select()
      .from(purchaseInvoices)
      .where(
        and(
          eq(purchaseInvoices.tenantId, tenantId),
          eq(purchaseInvoices.companyId, companyId),
          eq(purchaseInvoices.invoiceNumber, input.invoiceNumber)
        )
      )
      .limit(1);
    if (existing) throw new BadRequestException(`Invoice number ${input.invoiceNumber} already exists`);

    const [inv] = await this.db
      .insert(purchaseInvoices)
      .values({
        tenantId,
        companyId,
        vendorId: input.vendorId,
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
      await this.db.insert(purchaseInvoiceLines).values(
        input.lines.map((line, i) => ({
          tenantId,
          purchaseInvoiceId: inv.id,
          description: line.description,
          quantity: line.quantity ?? '1',
          unitPrice: line.unitPrice ?? '0',
          amount: line.amount ?? '0',
          sortOrder: String(i),
        }))
      );
    }
    return this.getPurchaseInvoice(tenantId, inv.id);
  }

  async updatePurchaseInvoice(tenantId: string, id: string, input: UpdatePurchaseInvoiceInput) {
    const [existing] = await this.db
      .select()
      .from(purchaseInvoices)
      .where(and(eq(purchaseInvoices.id, id), eq(purchaseInvoices.tenantId, tenantId)))
      .limit(1);
    if (!existing) throw new NotFoundException('Purchase invoice not found');
    if (existing.status !== 'draft') throw new BadRequestException('Only draft invoices can be updated');

    if (input.invoiceNumber !== undefined && input.invoiceNumber !== existing.invoiceNumber) {
      const [dupe] = await this.db
        .select()
        .from(purchaseInvoices)
        .where(
          and(
            eq(purchaseInvoices.tenantId, tenantId),
            eq(purchaseInvoices.companyId, existing.companyId),
            eq(purchaseInvoices.invoiceNumber, input.invoiceNumber)
          )
        )
        .limit(1);
      if (dupe) throw new BadRequestException(`Invoice number ${input.invoiceNumber} already exists`);
    }

    const updatePayload: Record<string, unknown> = { ...input, updatedAt: new Date() };
    if (input.exchangeRate === undefined) delete updatePayload.exchangeRate;
    await this.db
      .update(purchaseInvoices)
      .set(updatePayload as any)
      .where(and(eq(purchaseInvoices.id, id), eq(purchaseInvoices.tenantId, tenantId)));

    if (input.lines !== undefined) {
      await this.db
        .delete(purchaseInvoiceLines)
        .where(and(eq(purchaseInvoiceLines.purchaseInvoiceId, id), eq(purchaseInvoiceLines.tenantId, tenantId)));
      if (input.lines.length > 0) {
        await this.db.insert(purchaseInvoiceLines).values(
          input.lines.map((line, i) => ({
            tenantId,
            purchaseInvoiceId: id,
            description: line.description,
            quantity: line.quantity ?? '1',
            unitPrice: line.unitPrice ?? '0',
            amount: line.amount ?? '0',
            sortOrder: String(i),
          }))
        );
      }
    }
    return this.getPurchaseInvoice(tenantId, id);
  }

  private async getDefaultAccountCodes(tenantId: string): Promise<{ payable: string; expense: string; cash: string }> {
    const [c] = await this.db.select().from(companies).where(eq(companies.tenantId, tenantId)).limit(1);
    const settings = (c?.settings as Record<string, unknown>) ?? {};
    const codes = (settings.defaultAccountCodes as Record<string, string>) ?? DEFAULT_ACCOUNT_CODES;
    return {
      payable: codes.payable ?? DEFAULT_ACCOUNT_CODES.payable,
      expense: codes.expense ?? DEFAULT_ACCOUNT_CODES.expense,
      cash: codes.cash ?? DEFAULT_ACCOUNT_CODES.cash,
    };
  }

  /** Returns WHT withholding for a payment if company has WHT enabled, vendor has section, and rate exists. */
  private async getWhtWithholding(
    tenantId: string,
    companyId: string,
    vendorId: string,
    amountStr: string,
    paymentDate: string,
  ): Promise<{ withheld: number; rate: number; sectionCode: string; whtAccountId: string } | null> {
    const [company] = await this.db.select().from(companies).where(eq(companies.tenantId, tenantId)).limit(1);
    const settings = (company?.settings as Record<string, unknown>) ?? {};
    if (settings.enableWhtOnPayments !== true) return null;
    const whtAccountId = settings.withholdingTaxPayableAccountId as string | undefined;
    if (!whtAccountId) return null;

    const [vendor] = await this.db
      .select({ whtSection: vendors.whtSection, isFiler: vendors.isFiler })
      .from(vendors)
      .where(and(eq(vendors.id, vendorId), eq(vendors.tenantId, tenantId)))
      .limit(1);
    if (!vendor?.whtSection?.trim()) return null;

    const asOf = paymentDate.slice(0, 10);
    const [rateRow] = await this.db
      .select()
      .from(whtRates)
      .where(
        and(
          eq(whtRates.tenantId, tenantId),
          eq(whtRates.companyId, companyId),
          eq(whtRates.sectionCode, vendor.whtSection.trim()),
          sql`${whtRates.effectiveFrom} <= ${asOf}`,
        ),
      )
      .orderBy(desc(whtRates.effectiveFrom))
      .limit(1);
    if (!rateRow) return null;

    const amount = parseFloat(amountStr || '0');
    if (amount <= 0) return null;
    const rate = vendor.isFiler ? parseFloat(String(rateRow.rateFiler ?? 0)) : parseFloat(String(rateRow.rateNonFiler ?? 0));
    if (rate <= 0) return null;
    const withheld = Math.round((amount * rate) / 100 * 10000) / 10000;
    if (withheld <= 0) return null;

    return {
      withheld,
      rate,
      sectionCode: vendor.whtSection.trim(),
      whtAccountId,
    };
  }

  async approvePurchaseInvoice(tenantId: string, id: string, userId: string) {
    const [inv] = await this.db
      .select()
      .from(purchaseInvoices)
      .where(and(eq(purchaseInvoices.id, id), eq(purchaseInvoices.tenantId, tenantId)))
      .limit(1);
    if (!inv) throw new NotFoundException('Purchase invoice not found');
    if (inv.status !== 'draft') throw new BadRequestException('Only draft invoices can be approved');
    const [updated] = await this.db
      .update(purchaseInvoices)
      .set({ approvedBy: userId, approvedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(purchaseInvoices.id, id), eq(purchaseInvoices.tenantId, tenantId)))
      .returning();
    return updated;
  }

  async postPurchaseInvoice(tenantId: string, id: string, userId: string) {
    const [inv] = await this.db
      .select()
      .from(purchaseInvoices)
      .where(and(eq(purchaseInvoices.id, id), eq(purchaseInvoices.tenantId, tenantId)))
      .limit(1);
    if (!inv) throw new NotFoundException('Purchase invoice not found');
    if (inv.status !== 'draft') throw new BadRequestException('Only draft invoices can be posted');
    const [company] = await this.db.select().from(companies).where(eq(companies.tenantId, tenantId)).limit(1);
    const requireApproval = (company?.settings as Record<string, unknown>)?.apRequiresApproval === true;
    if (requireApproval && !(inv as any).approvedAt) {
      throw new BadRequestException('Purchase invoice must be approved before posting. Enable maker-checker in Company settings.');
    }
    const [updated] = await this.db
      .update(purchaseInvoices)
      .set({ status: 'posted', updatedAt: new Date() })
      .where(and(eq(purchaseInvoices.id, id), eq(purchaseInvoices.tenantId, tenantId)))
      .returning();
    const total = String(inv.total ?? '0');
    if (parseFloat(total) > 0) {
      const codes = await this.getDefaultAccountCodes(tenantId);
      const ids = await this.ledgerService.getAccountIdsByCodes(tenantId, [codes.payable, codes.expense]);
      const payableId = ids[codes.payable];
      const expenseId = ids[codes.expense];
      if (payableId && expenseId) {
        await this.ledgerService.createAndPostJournalEntry(tenantId, userId, {
          entryDate: inv.invoiceDate,
          entryType: JournalEntryType.MANUAL,
          description: `Purchase Invoice ${inv.invoiceNumber}`,
          reference: inv.invoiceNumber,
          lines: [
            { accountId: expenseId, debit: total, credit: '0', description: `Purchase ${inv.invoiceNumber}` },
            { accountId: payableId, debit: '0', credit: total, description: `Invoice ${inv.invoiceNumber}` },
          ],
        });
      }
    }
    return updated;
  }

  async voidPurchaseInvoice(tenantId: string, id: string) {
    const [inv] = await this.db
      .select()
      .from(purchaseInvoices)
      .where(and(eq(purchaseInvoices.id, id), eq(purchaseInvoices.tenantId, tenantId)))
      .limit(1);
    if (!inv) throw new NotFoundException('Purchase invoice not found');
    if (inv.status === 'void') throw new BadRequestException('Invoice is already void');
    const [updated] = await this.db
      .update(purchaseInvoices)
      .set({ status: 'void', updatedAt: new Date() })
      .where(and(eq(purchaseInvoices.id, id), eq(purchaseInvoices.tenantId, tenantId)))
      .returning();
    return updated;
  }

  async listPayments(tenantId: string, vendorId?: string, postDated?: boolean) {
    const companyId = await this.getCompanyId(tenantId);
    const conditions = [
      eq(payments.tenantId, tenantId),
      eq(payments.companyId, companyId),
      ...(vendorId ? [eq(payments.vendorId, vendorId)] : []),
      ...(postDated === true
        ? [
            eq(payments.paymentMethod, 'cheque'),
            sql`${payments.chequeDate} IS NOT NULL`,
            sql`${payments.chequeDate} > CURRENT_DATE`,
          ]
        : []),
    ];
    return this.db
      .select({
        id: payments.id,
        paymentDate: payments.paymentDate,
        amount: payments.amount,
        paymentMethod: payments.paymentMethod,
        reference: payments.reference,
        chequeNumber: payments.chequeNumber,
        chequeDate: payments.chequeDate,
        chequeStatus: payments.chequeStatus,
        chequeClearedAt: payments.chequeClearedAt,
        withheldAmount: payments.withheldAmount,
        vendorId: payments.vendorId,
        vendorName: vendors.name,
        approvedAt: payments.approvedAt,
        postedAt: payments.postedAt,
      })
      .from(payments)
      .leftJoin(vendors, eq(payments.vendorId, vendors.id))
      .where(and(...conditions))
      .orderBy(desc(payments.paymentDate), desc(payments.createdAt));
  }

  async getPayment(tenantId: string, id: string) {
    const [pay] = await this.db
      .select()
      .from(payments)
      .where(and(eq(payments.id, id), eq(payments.tenantId, tenantId)))
      .limit(1);
    if (!pay) throw new NotFoundException('Payment not found');
    return pay;
  }

  async updatePaymentChequeStatus(tenantId: string, id: string, input: UpdatePaymentChequeStatusInput) {
    const [pay] = await this.db
      .select()
      .from(payments)
      .where(and(eq(payments.id, id), eq(payments.tenantId, tenantId)))
      .limit(1);
    if (!pay) throw new NotFoundException('Payment not found');
    const method = String((pay as any).paymentMethod ?? '').toLowerCase();
    if (method !== 'cheque') {
      throw new BadRequestException('Cheque status can only be updated for payments with payment method cheque');
    }
    const updates: { chequeStatus: string; chequeClearedAt?: Date | null } = {
      chequeStatus: input.status,
    };
    if (input.status === 'cleared') {
      updates.chequeClearedAt = new Date();
    } else if (input.status === 'bounced') {
      updates.chequeClearedAt = null;
    }
    const [updated] = await this.db
      .update(payments)
      .set(updates)
      .where(and(eq(payments.id, id), eq(payments.tenantId, tenantId)))
      .returning();
    return updated!;
  }

  async approvePayment(tenantId: string, id: string, userId: string) {
    const [pay] = await this.db
      .select()
      .from(payments)
      .where(and(eq(payments.id, id), eq(payments.tenantId, tenantId)))
      .limit(1);
    if (!pay) throw new NotFoundException('Payment not found');
    if ((pay as any).approvedAt) throw new BadRequestException('Payment is already approved');
    const [updated] = await this.db
      .update(payments)
      .set({ approvedBy: userId, approvedAt: new Date() })
      .where(and(eq(payments.id, id), eq(payments.tenantId, tenantId)))
      .returning();
    return updated;
  }

  async postPayment(tenantId: string, id: string, userId: string) {
    const [pay] = await this.db
      .select()
      .from(payments)
      .where(and(eq(payments.id, id), eq(payments.tenantId, tenantId)))
      .limit(1);
    if (!pay) throw new NotFoundException('Payment not found');
    const payRow = pay as any;
    if (payRow.postedAt) throw new BadRequestException('Payment is already posted');
    const [company] = await this.db.select().from(companies).where(eq(companies.tenantId, tenantId)).limit(1);
    const paymentsRequireApproval = (company?.settings as Record<string, unknown>)?.apPaymentsRequireApproval === true;
    if (paymentsRequireApproval && !payRow.approvedAt) {
      throw new BadRequestException('Payment must be approved before posting. Enable AP payments approval in Company settings.');
    }
    const amount = String(pay.amount ?? '0');
    let withheldAmount = '0';
    if (parseFloat(amount) > 0) {
      const codes = await this.getDefaultAccountCodes(tenantId);
      const ids = await this.ledgerService.getAccountIdsByCodes(tenantId, [codes.payable, codes.cash]);
      const payableId = ids[codes.payable];
      const cashId = ids[codes.cash];
      if (payableId && cashId) {
        let lines = await this.buildPaymentJournalLines(
          tenantId,
          id,
          amount,
          payRow.settlementExchangeRate != null ? String(payRow.settlementExchangeRate) : undefined,
        );
        if (!lines) {
          lines = [
            { accountId: payableId, debit: amount, credit: '0', description: 'Vendor payment' },
            { accountId: cashId, debit: '0', credit: amount, description: 'Vendor payment' },
          ];
        }
        const wht = await this.getWhtWithholding(tenantId, pay.companyId, pay.vendorId, amount, pay.paymentDate);
        if (wht && wht.withheld > 0) {
          const cashLine = lines.find((l) => l.accountId === cashId && parseFloat(l.credit || '0') > 0);
          if (cashLine) {
            const newCredit = parseFloat(cashLine.credit || '0') - wht.withheld;
            cashLine.credit = newCredit.toFixed(4);
          }
          lines.push({
            accountId: wht.whtAccountId,
            debit: '0',
            credit: wht.withheld.toFixed(4),
            description: 'WHT withheld',
          });
          withheldAmount = wht.withheld.toFixed(4);
        }
        await this.ledgerService.createAndPostJournalEntry(tenantId, userId, {
          entryDate: pay.paymentDate,
          entryType: JournalEntryType.MANUAL,
          description: `Payment ${pay.reference ?? pay.id.slice(0, 8)}`,
          reference: pay.reference ?? undefined,
          lines,
        });
        if (wht && wht.withheld > 0) {
          await this.db.insert(withholdingTransactions).values({
            tenantId,
            companyId: pay.companyId,
            paymentId: id,
            vendorId: pay.vendorId,
            sectionCode: wht.sectionCode,
            rateUsed: wht.rate.toFixed(4),
            amountWithheld: wht.withheld.toFixed(4),
            whtPayableAccountId: wht.whtAccountId,
          });
        }
      }
    }
    await this.db
      .update(payments)
      .set({ postedAt: new Date(), withheldAmount })
      .where(and(eq(payments.id, id), eq(payments.tenantId, tenantId)));
    return this.getPayment(tenantId, id);
  }

  /** Build JE lines for payment posting; when settlementExchangeRate and FC allocations exist, includes realized G/L. Returns null to use simple two-line JE. */
  private async buildPaymentJournalLines(
    tenantId: string,
    paymentId: string,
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
        amountAllocated: paymentAllocations.amountAllocated,
        currency: purchaseInvoices.currency,
        exchangeRate: purchaseInvoices.exchangeRate,
      })
      .from(paymentAllocations)
      .innerJoin(purchaseInvoices, eq(paymentAllocations.purchaseInvoiceId, purchaseInvoices.id))
      .where(and(eq(paymentAllocations.paymentId, paymentId), eq(paymentAllocations.tenantId, tenantId)));

    if (allocationsWithInv.length === 0) return null;

    let payableInBase = 0;
    let hasFcWithRate = false;
    for (const a of allocationsWithInv) {
      const amt = parseFloat(a.amountAllocated || '0');
      const invRate = a.exchangeRate != null ? parseFloat(String(a.exchangeRate)) : 1;
      payableInBase += amt * invRate;
      if (a.currency !== baseCurrency && a.exchangeRate != null) hasFcWithRate = true;
    }
    const cashInBase = parseFloat(amountStr || '0') * settlementRate;
    const realizedGL = payableInBase - cashInBase;
    const addGL = hasFcWithRate && realizedGainLossAccountId && Math.abs(realizedGL) > 0.0001;

    const codes = await this.getDefaultAccountCodes(tenantId);
    const ids = await this.ledgerService.getAccountIdsByCodes(tenantId, [codes.payable, codes.cash]);
    const payableId = ids[codes.payable];
    const cashId = ids[codes.cash];
    if (!payableId || !cashId) return null;

    const lines: { accountId: string; debit: string; credit: string; description: string }[] = [
      { accountId: payableId, debit: payableInBase.toFixed(4), credit: '0', description: 'Vendor payment' },
      { accountId: cashId, debit: '0', credit: cashInBase.toFixed(4), description: 'Vendor payment' },
    ];
    if (addGL) {
      if (realizedGL > 0) {
        lines.push({ accountId: realizedGainLossAccountId, debit: '0', credit: realizedGL.toFixed(4), description: 'Realized FX gain' });
      } else {
        lines.push({ accountId: realizedGainLossAccountId, debit: (-realizedGL).toFixed(4), credit: '0', description: 'Realized FX loss' });
      }
    }
    return lines;
  }

  async createPayment(tenantId: string, input: CreatePaymentInput, userId: string) {
    const companyId = await this.getCompanyId(tenantId);
    const [company] = await this.db.select().from(companies).where(eq(companies.tenantId, tenantId)).limit(1);
    const paymentsRequireApproval = (company?.settings as Record<string, unknown>)?.apPaymentsRequireApproval === true;

    const [pay] = await this.db
      .insert(payments)
      .values({
        tenantId,
        companyId,
        vendorId: input.vendorId,
        paymentDate: input.paymentDate,
        amount: input.amount,
        paymentMethod: input.paymentMethod ?? 'cash',
        reference: input.reference ?? null,
        notes: input.notes ?? null,
        chequeNumber: input.chequeNumber ?? null,
        chequeDate: input.chequeDate ?? null,
        settlementExchangeRate: input.settlementExchangeRate ?? null,
        ...((input.paymentMethod ?? 'cash').toLowerCase() === 'cheque' ? { chequeStatus: 'issued' } : {}),
        ...(paymentsRequireApproval ? {} : { postedAt: new Date() }),
      })
      .returning();
    if (!pay) throw new BadRequestException('Failed to create payment');

    if (input.allocations && input.allocations.length > 0) {
      await this.db.insert(paymentAllocations).values(
        input.allocations.map((a) => ({
          tenantId,
          paymentId: pay.id,
          purchaseInvoiceId: a.purchaseInvoiceId,
          amountAllocated: a.amountAllocated ?? '0',
        }))
      );
    }

    if (!paymentsRequireApproval) {
      const amount = String(input.amount ?? '0');
      let withheldAmount = '0';
      if (parseFloat(amount) > 0) {
        const codes = await this.getDefaultAccountCodes(tenantId);
        const ids = await this.ledgerService.getAccountIdsByCodes(tenantId, [codes.payable, codes.cash]);
        const payableId = ids[codes.payable];
        const cashId = ids[codes.cash];
        if (payableId && cashId) {
          let lines = await this.buildPaymentJournalLines(
            tenantId,
            pay.id,
            amount,
            input.settlementExchangeRate,
          );
          if (!lines) {
            lines = [
              { accountId: payableId, debit: amount, credit: '0', description: 'Vendor payment' },
              { accountId: cashId, debit: '0', credit: amount, description: 'Vendor payment' },
            ];
          }
          const wht = await this.getWhtWithholding(tenantId, companyId, input.vendorId, amount, input.paymentDate);
          if (wht && wht.withheld > 0) {
            const cashLine = lines.find((l) => l.accountId === cashId && parseFloat(l.credit || '0') > 0);
            if (cashLine) {
              const newCredit = parseFloat(cashLine.credit || '0') - wht.withheld;
              cashLine.credit = newCredit.toFixed(4);
            }
            lines.push({
              accountId: wht.whtAccountId,
              debit: '0',
              credit: wht.withheld.toFixed(4),
              description: 'WHT withheld',
            });
            withheldAmount = wht.withheld.toFixed(4);
          }
          await this.ledgerService.createAndPostJournalEntry(tenantId, userId, {
            entryDate: input.paymentDate,
            entryType: JournalEntryType.MANUAL,
            description: `Payment ${pay.reference ?? pay.id.slice(0, 8)}`,
            reference: pay.reference ?? undefined,
            lines,
          });
          if (wht && wht.withheld > 0) {
            await this.db.insert(withholdingTransactions).values({
              tenantId,
              companyId,
              paymentId: pay.id,
              vendorId: input.vendorId,
              sectionCode: wht.sectionCode,
              rateUsed: wht.rate.toFixed(4),
              amountWithheld: wht.withheld.toFixed(4),
              whtPayableAccountId: wht.whtAccountId,
            });
            await this.db
              .update(payments)
              .set({ withheldAmount })
              .where(and(eq(payments.id, pay.id), eq(payments.tenantId, tenantId)));
          }
        }
      }
    }
    return pay;
  }

  async getAgingReport(tenantId: string, asOfDateStr?: string) {
    const companyId = await this.getCompanyId(tenantId);
    const asOf = asOfDateStr ? new Date(asOfDateStr) : new Date();
    const asOfDate = asOf.toISOString().slice(0, 10);

    const invoices = await this.db
      .select({
        id: purchaseInvoices.id,
        vendorId: purchaseInvoices.vendorId,
        vendorName: vendors.name,
        total: purchaseInvoices.total,
        dueDate: purchaseInvoices.dueDate,
      })
      .from(purchaseInvoices)
      .leftJoin(vendors, eq(purchaseInvoices.vendorId, vendors.id))
      .where(
        and(
          eq(purchaseInvoices.tenantId, tenantId),
          eq(purchaseInvoices.companyId, companyId),
          eq(purchaseInvoices.status, 'posted')
        )
      );

    const allocations = await this.db
      .select({
        purchaseInvoiceId: paymentAllocations.purchaseInvoiceId,
        amountAllocated: paymentAllocations.amountAllocated,
      })
      .from(paymentAllocations)
      .where(eq(paymentAllocations.tenantId, tenantId));

    const allocatedByInvoice = new Map<string, number>();
    for (const a of allocations) {
      const current = allocatedByInvoice.get(a.purchaseInvoiceId) ?? 0;
      allocatedByInvoice.set(a.purchaseInvoiceId, current + parseFloat(a.amountAllocated || '0'));
    }

    type BucketKey = 'current' | 'days1_30' | 'days31_60' | 'days61_90' | 'days90Plus';
    const byVendor = new Map<
      string,
      { vendorId: string; vendorName: string | null; totalOutstanding: number; current: number; days1_30: number; days31_60: number; days61_90: number; days90Plus: number }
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

      const vid = inv.vendorId;
      if (!byVendor.has(vid)) {
        byVendor.set(vid, {
          vendorId: vid,
          vendorName: inv.vendorName,
          totalOutstanding: 0,
          current: 0,
          days1_30: 0,
          days31_60: 0,
          days61_90: 0,
          days90Plus: 0,
        });
      }
      const row = byVendor.get(vid)!;
      row.totalOutstanding += outstanding;
      row[bucket] += outstanding;
    }

    return {
      asOfDate,
      rows: Array.from(byVendor.values()).sort((a, b) => b.totalOutstanding - a.totalOutstanding),
    };
  }

  async getVendorStatement(tenantId: string, vendorId: string, startDate?: string, endDate?: string) {
    const companyId = await this.getCompanyId(tenantId);
    const [vendor] = await this.db
      .select()
      .from(vendors)
      .where(and(eq(vendors.id, vendorId), eq(vendors.tenantId, tenantId)))
      .limit(1);
    if (!vendor) throw new NotFoundException('Vendor not found');

    const invoiceList = await this.db
      .select({ id: purchaseInvoices.id, invoiceNumber: purchaseInvoices.invoiceNumber, invoiceDate: purchaseInvoices.invoiceDate, total: purchaseInvoices.total })
      .from(purchaseInvoices)
      .where(
        and(
          eq(purchaseInvoices.tenantId, tenantId),
          eq(purchaseInvoices.companyId, companyId),
          eq(purchaseInvoices.vendorId, vendorId),
          eq(purchaseInvoices.status, 'posted')
        )
      );
    const payList = await this.db
      .select({ id: payments.id, paymentDate: payments.paymentDate, reference: payments.reference, amount: payments.amount })
      .from(payments)
      .where(
        and(
          eq(payments.tenantId, tenantId),
          eq(payments.companyId, companyId),
          eq(payments.vendorId, vendorId)
        )
      );

    type Tx = { date: string; type: 'invoice' | 'payment'; reference: string; debit: number; credit: number };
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
    for (const pay of payList) {
      const inRange = (!startDate || pay.paymentDate >= startDate) && (!endDate || pay.paymentDate <= endDate);
      if (inRange) {
        transactions.push({
          date: pay.paymentDate,
          type: 'payment',
          reference: pay.reference || `Payment ${pay.id.slice(0, 8)}`,
          debit: 0,
          credit: parseFloat(pay.amount || '0'),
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
      vendor: { id: vendor.id, name: vendor.name, code: vendor.code },
      startDate: startDate ?? null,
      endDate: endDate ?? null,
      transactions: rows,
    };
  }
}
