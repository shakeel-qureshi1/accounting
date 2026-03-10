import { Controller, Get, Put, Param, Query, UseGuards } from '@nestjs/common';
import { FiscalService } from './fiscal.service';
import { CurrentUser, RequirePermissions } from '../../common/decorators';
import { RbacGuard } from '../../common/guards';
import type { JwtPayload } from '@accounting/shared';

@Controller()
@UseGuards(RbacGuard)
export class FiscalController {
  constructor(private fiscalService: FiscalService) {}

  @Get('fiscal-years')
  @RequirePermissions('period:read')
  async getFiscalYears(@CurrentUser() user: JwtPayload) {
    return this.fiscalService.getFiscalYears(user.tenantId);
  }

  @Get('fiscal-periods')
  @RequirePermissions('period:read')
  async getFiscalPeriods(
    @CurrentUser() user: JwtPayload,
    @Query('fiscalYearId') fiscalYearId?: string,
  ) {
    return this.fiscalService.getFiscalPeriods(user.tenantId, fiscalYearId);
  }

  @Put('fiscal-periods/:id/lock')
  @RequirePermissions('period:lock')
  async lockPeriod(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.fiscalService.lockPeriod(user.tenantId, id);
  }

  @Put('fiscal-periods/:id/unlock')
  @RequirePermissions('period:unlock')
  async unlockPeriod(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.fiscalService.unlockPeriod(user.tenantId, id);
  }
}
