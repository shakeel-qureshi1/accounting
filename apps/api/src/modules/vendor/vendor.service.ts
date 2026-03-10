import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { eq, and, asc } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import { vendors, companies } from '@accounting/db';
import type { CreateVendorInput, UpdateVendorInput } from '@accounting/shared';

@Injectable()
export class VendorService {
  constructor(@Inject(DRIZZLE) private db: any) {}

  async list(tenantId: string, search?: string) {
    const [company] = await this.db
      .select()
      .from(companies)
      .where(eq(companies.tenantId, tenantId))
      .limit(1);
    if (!company) return [];

    const all = await this.db
      .select()
      .from(vendors)
      .where(and(eq(vendors.tenantId, tenantId), eq(vendors.companyId, company.id)))
      .orderBy(asc(vendors.name));

    if (!search?.trim()) return all;
    const s = search.trim().toLowerCase();
    return all.filter(
      (v: any) =>
        (v.name && v.name.toLowerCase().includes(s)) ||
        (v.code && v.code.toLowerCase().includes(s)) ||
        (v.contactName && v.contactName.toLowerCase().includes(s)) ||
        (v.email && v.email.toLowerCase().includes(s))
    );
  }

  async getOne(tenantId: string, id: string) {
    const [row] = await this.db
      .select()
      .from(vendors)
      .where(and(eq(vendors.id, id), eq(vendors.tenantId, tenantId)))
      .limit(1);
    if (!row) throw new NotFoundException('Vendor not found');
    return row;
  }

  async create(tenantId: string, input: CreateVendorInput) {
    const [company] = await this.db
      .select()
      .from(companies)
      .where(eq(companies.tenantId, tenantId))
      .limit(1);
    if (!company) throw new BadRequestException('Company not set up');

    if (input.code) {
      const [existing] = await this.db
        .select()
        .from(vendors)
        .where(
          and(
            eq(vendors.tenantId, tenantId),
            eq(vendors.companyId, company.id),
            eq(vendors.code, input.code)
          )
        )
        .limit(1);
      if (existing) throw new BadRequestException(`Vendor code ${input.code} already exists`);
    }

    const [created] = await this.db
      .insert(vendors)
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
        bankAccountName: input.bankAccountName || null,
        bankAccountIban: input.bankAccountIban || null,
        whtSection: input.whtSection || null,
        isFiler: input.isFiler ?? false,
        isActive: true,
      })
      .returning();
    return created;
  }

  async update(tenantId: string, id: string, input: UpdateVendorInput) {
    const [existing] = await this.db
      .select()
      .from(vendors)
      .where(and(eq(vendors.id, id), eq(vendors.tenantId, tenantId)))
      .limit(1);
    if (!existing) throw new NotFoundException('Vendor not found');

    if (input.code !== undefined && input.code !== existing.code) {
      const [dupe] = await this.db
        .select()
        .from(vendors)
        .where(
          and(
            eq(vendors.tenantId, tenantId),
            eq(vendors.companyId, existing.companyId),
            eq(vendors.code, input.code)
          )
        )
        .limit(1);
      if (dupe) throw new BadRequestException(`Vendor code ${input.code} already exists`);
    }

    const [updated] = await this.db
      .update(vendors)
      .set({
        ...input,
        email: input.email === '' ? null : input.email,
        updatedAt: new Date(),
      })
      .where(and(eq(vendors.id, id), eq(vendors.tenantId, tenantId)))
      .returning();
    return updated;
  }

  async delete(tenantId: string, id: string) {
    const [existing] = await this.db
      .select()
      .from(vendors)
      .where(and(eq(vendors.id, id), eq(vendors.tenantId, tenantId)))
      .limit(1);
    if (!existing) throw new NotFoundException('Vendor not found');
    await this.db
      .delete(vendors)
      .where(and(eq(vendors.id, id), eq(vendors.tenantId, tenantId)));
    return { deleted: true };
  }
}
