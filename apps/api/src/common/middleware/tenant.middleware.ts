import { Injectable, NestMiddleware, Inject } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { eq, sql } from 'drizzle-orm';
import { tenants } from '@accounting/db';
import { DRIZZLE } from '../../database/database.module';

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  constructor(@Inject(DRIZZLE) private db: any) {}

  async use(req: Request, _res: Response, next: NextFunction) {
    const host = req.hostname || req.headers.host || '';
    const parts = host.split('.');

    let slug: string | undefined;
    if (parts.length >= 3) {
      slug = parts[0];
    }

    const tenantHeader = req.headers['x-tenant-slug'] as string;
    if (tenantHeader) {
      slug = tenantHeader;
    }

    if (slug && slug !== 'www' && slug !== 'accounting') {
      const [tenant] = await this.db
        .select()
        .from(tenants)
        .where(eq(tenants.slug, slug))
        .limit(1);

      if (tenant) {
        (req as any).tenant = tenant;
        try {
          await this.db.execute(
            sql`SELECT set_config('app.current_tenant', ${tenant.id}, false)`
          );
        } catch {
          // RLS context setting - non-fatal if it fails
        }
      }
    }

    next();
  }
}
