import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { eq, and, asc } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import { customers, companies } from '@accounting/db';
import type { CreateCustomerInput, UpdateCustomerInput } from '@accounting/shared';

@Injectable()
export class CustomerService {
  constructor(@Inject(DRIZZLE) private db: any) {}

  async list(tenantId: string, search?: string) {
    const [company] = await this.db
      .select()
      .from(companies)
      .where(eq(companies.tenantId, tenantId))
      .limit(1);
    if (!company) return [];

    let query = this.db
      .select()
      .from(customers)
      .where(and(eq(customers.tenantId, tenantId), eq(customers.companyId, company.id)))
      .orderBy(asc(customers.name));

    const all = await query;
    if (!search?.trim()) return all;
    const s = search.trim().toLowerCase();
    return all.filter(
      (c: any) =>
        (c.name && c.name.toLowerCase().includes(s)) ||
        (c.code && c.code.toLowerCase().includes(s)) ||
        (c.contactName && c.contactName.toLowerCase().includes(s)) ||
        (c.email && c.email.toLowerCase().includes(s))
    );
  }

  async getOne(tenantId: string, id: string) {
    const [row] = await this.db
      .select()
      .from(customers)
      .where(and(eq(customers.id, id), eq(customers.tenantId, tenantId)))
      .limit(1);
    if (!row) throw new NotFoundException('Customer not found');
    return row;
  }

  async create(tenantId: string, input: CreateCustomerInput) {
    const [company] = await this.db
      .select()
      .from(companies)
      .where(eq(companies.tenantId, tenantId))
      .limit(1);
    if (!company) throw new BadRequestException('Company not set up');

    if (input.code) {
      const [existing] = await this.db
        .select()
        .from(customers)
        .where(
          and(
            eq(customers.tenantId, tenantId),
            eq(customers.companyId, company.id),
            eq(customers.code, input.code)
          )
        )
        .limit(1);
      if (existing) throw new BadRequestException(`Customer code ${input.code} already exists`);
    }

    const [created] = await this.db
      .insert(customers)
      .values({
        tenantId,
        companyId: company.id,
        code: input.code || null,
        name: input.name,
        contactName: input.contactName || null,
        email: input.email && input.email !== '' ? input.email : null,
        phone: input.phone || null,
        address: input.address || null,
        city: input.city || null,
        country: input.country || 'Pakistan',
        ntn: input.ntn || null,
        strn: input.strn || null,
        isFiler: input.isFiler ?? false,
        creditTermsDays: input.creditTermsDays ?? null,
        isActive: true,
      })
      .returning();
    return created;
  }

  async update(tenantId: string, id: string, input: UpdateCustomerInput) {
    const [existing] = await this.db
      .select()
      .from(customers)
      .where(and(eq(customers.id, id), eq(customers.tenantId, tenantId)))
      .limit(1);
    if (!existing) throw new NotFoundException('Customer not found');

    if (input.code !== undefined && input.code !== existing.code) {
      const [dupe] = await this.db
        .select()
        .from(customers)
        .where(
          and(
            eq(customers.tenantId, tenantId),
            eq(customers.companyId, existing.companyId),
            eq(customers.code, input.code)
          )
        )
        .limit(1);
      if (dupe) throw new BadRequestException(`Customer code ${input.code} already exists`);
    }

    const [updated] = await this.db
      .update(customers)
      .set({
        ...input,
        email: input.email === '' ? null : input.email,
        updatedAt: new Date(),
      })
      .where(and(eq(customers.id, id), eq(customers.tenantId, tenantId)))
      .returning();
    return updated;
  }

  async delete(tenantId: string, id: string) {
    const [existing] = await this.db
      .select()
      .from(customers)
      .where(and(eq(customers.id, id), eq(customers.tenantId, tenantId)))
      .limit(1);
    if (!existing) throw new NotFoundException('Customer not found');
    await this.db
      .delete(customers)
      .where(and(eq(customers.id, id), eq(customers.tenantId, tenantId)));
    return { deleted: true };
  }
}
