import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuditService } from './audit.service';
import { CurrentUser, RequirePermissions } from '../../common/decorators';
import { RbacGuard } from '../../common/guards';
import type { JwtPayload } from '@accounting/shared';

@Controller('audit-logs')
@UseGuards(RbacGuard)
export class AuditController {
  constructor(private auditService: AuditService) {}

  @Get()
  @RequirePermissions('audit:read')
  async list(
    @CurrentUser() user: JwtPayload,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('tableName') tableName?: string,
  ) {
    const limitNum = limit != null ? parseInt(limit, 10) : undefined;
    const offsetNum = offset != null ? parseInt(offset, 10) : undefined;
    return this.auditService.list(user.tenantId, {
      limit: Number.isNaN(limitNum) ? undefined : limitNum,
      offset: Number.isNaN(offsetNum) ? undefined : offsetNum,
      tableName: tableName?.trim() || undefined,
    });
  }
}
