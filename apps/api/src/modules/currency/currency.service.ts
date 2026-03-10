import { Injectable, Inject, NotFoundException, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { eq, and, desc } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import { currencies, exchangeRates, companies } from '@accounting/db';
import type { CreateExchangeRateInput, BulkExchangeRatesInput } from '@accounting/shared';

@Injectable()
export class CurrencyService {
  constructor(@Inject(DRIZZLE) private db: any) {}

  async listCurrencies() {
    return this.db.select().from(currencies).orderBy(currencies.code);
  }

  private async getCompanyId(tenantId: string) {
    const [c] = await this.db.select().from(companies).where(eq(companies.tenantId, tenantId)).limit(1);
    if (!c) throw new BadRequestException('Company not set up');
    return c.id;
  }

  async listExchangeRates(tenantId: string, fromCurrency?: string, toCurrency?: string) {
    const companyId = await this.getCompanyId(tenantId);
    const conditions = [
      eq(exchangeRates.tenantId, tenantId),
      eq(exchangeRates.companyId, companyId),
    ];
    if (fromCurrency) conditions.push(eq(exchangeRates.fromCurrency, fromCurrency));
    if (toCurrency) conditions.push(eq(exchangeRates.toCurrency, toCurrency));
    return this.db
      .select()
      .from(exchangeRates)
      .where(and(...conditions))
      .orderBy(desc(exchangeRates.effectiveDate), desc(exchangeRates.createdAt));
  }

  async createExchangeRate(tenantId: string, input: CreateExchangeRateInput) {
    const companyId = await this.getCompanyId(tenantId);
    const from = input.fromCurrency.toUpperCase();
    const to = input.toCurrency.toUpperCase();
    if (from === to) throw new BadRequestException('From and to currency must differ');
    const rate = parseFloat(input.rate);
    if (!Number.isFinite(rate) || rate <= 0) throw new BadRequestException('Rate must be a positive number');

    const [created] = await this.db
      .insert(exchangeRates)
      .values({
        tenantId,
        companyId,
        fromCurrency: from,
        toCurrency: to,
        rate: input.rate,
        effectiveDate: input.effectiveDate,
      })
      .returning();
    return created;
  }

  async deleteExchangeRate(tenantId: string, id: string) {
    const [existing] = await this.db
      .select()
      .from(exchangeRates)
      .where(and(eq(exchangeRates.id, id), eq(exchangeRates.tenantId, tenantId)))
      .limit(1);
    if (!existing) throw new NotFoundException('Exchange rate not found');
    await this.db
      .delete(exchangeRates)
      .where(and(eq(exchangeRates.id, id), eq(exchangeRates.tenantId, tenantId)));
    return { deleted: true };
  }

  async bulkCreateExchangeRates(tenantId: string, input: BulkExchangeRatesInput): Promise<{ count: number; ids: string[]; errors?: { index: number; message: string }[] }> {
    const companyId = await this.getCompanyId(tenantId);
    const ids: string[] = [];
    const errors: { index: number; message: string }[] = [];

    for (let i = 0; i < input.rates.length; i++) {
      const r = input.rates[i];
      if (!r) continue;
      const from = r.fromCurrency.trim().toUpperCase();
      const to = r.toCurrency.trim().toUpperCase();

      if (from === to) {
        errors.push({ index: i, message: 'From and to currency must differ' });
        continue;
      }
      const rate = parseFloat(r.rate);
      if (!Number.isFinite(rate) || rate <= 0) {
        errors.push({ index: i, message: 'Rate must be a positive number' });
        continue;
      }
      const dateStr = r.effectiveDate.trim();
      const dateMatch = /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
      if (!dateMatch) {
        errors.push({ index: i, message: 'Effective date must be YYYY-MM-DD' });
        continue;
      }
      const d = new Date(dateStr);
      if (Number.isNaN(d.getTime())) {
        errors.push({ index: i, message: 'Invalid effective date' });
        continue;
      }

      const [created] = await this.db
        .insert(exchangeRates)
        .values({
          tenantId,
          companyId,
          fromCurrency: from,
          toCurrency: to,
          rate: r.rate,
          effectiveDate: dateStr,
        })
        .returning();
      if (created?.id) ids.push(created.id);
    }

    return { count: ids.length, ids, ...(errors.length ? { errors } : {}) };
  }

  /** Fetch CSV from SBP URL, parse, and bulk-insert rates for the tenant's company. */
  async fetchSbpRates(tenantId: string, url?: string): Promise<{ count: number; message?: string }> {
    const resolvedUrl = url?.trim() || process.env.SBP_RATES_URL || process.env.SBP_RATES_CSV_URL;
    if (!resolvedUrl) {
      throw new BadRequestException(
        'SBP rates URL not configured. Set SBP_RATES_URL or provide url in request.',
      );
    }

    let text: string;
    try {
      const res = await fetch(resolvedUrl, { method: 'GET' });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      text = await res.text();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch SBP rates URL';
      throw new InternalServerErrorException(message);
    }

    const rates: { effectiveDate: string; fromCurrency: string; toCurrency: string; rate: string }[] = [];
    try {
      const lines = text.trim().split(/\r?\n/).filter(Boolean);
      if (lines.length === 0) {
        return { count: 0, message: 'No rows in CSV' };
      }
      const rows = lines.map((line) => line.split(',').map((c) => c.trim()));
      const rawHeader = (rows[0] ?? []).map((h) => (h ?? '').toLowerCase().replace(/\s+/g, '_'));
      const findCol = (names: string[]) => rawHeader.findIndex((h) => names.includes(h));
      const dateCol = findCol(['effective_date', 'date', 'effectivedate']);
      const fromCol = findCol(['from_currency', 'fromcurrency', 'from']);
      const toCol = findCol(['to_currency', 'tocurrency', 'to']);
      const rateCol = findCol(['rate', 'exchange_rate', 'exchangerate']);
      const hasHeader = dateCol >= 0 || fromCol >= 0 || toCol >= 0 || rateCol >= 0;
      const start = hasHeader ? 1 : 0;
      for (let i = start; i < rows.length; i++) {
        const row = rows[i];
        if (!row) continue;
        const effectiveDate = (dateCol >= 0 ? row[dateCol] : row[0])?.trim();
        const fromCurrency = (fromCol >= 0 ? row[fromCol] : row[1])?.trim();
        const toCurrency = (toCol >= 0 ? row[toCol] : row[2])?.trim();
        const rate = (rateCol >= 0 ? row[rateCol] : row[3])?.trim();
        if (!effectiveDate || !fromCurrency || !toCurrency || !rate) continue;
        rates.push({
          effectiveDate,
          fromCurrency,
          toCurrency,
          rate,
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to parse SBP rates CSV';
      throw new InternalServerErrorException(message);
    }

    if (rates.length === 0) {
      return { count: 0, message: 'No valid rate rows in CSV' };
    }
    const result = await this.bulkCreateExchangeRates(tenantId, { rates });
    return { count: result.count, ...(result.errors?.length ? { message: `${result.errors.length} row(s) skipped due to validation errors` } : {}) };
  }
}
