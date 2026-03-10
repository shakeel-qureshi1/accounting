import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { TenantService } from './tenant.service';
import { CurrentUser } from '../../common/decorators';
import { TenantGuard } from '../../common/guards';
import type { JwtPayload } from '@accounting/shared';

@Controller('tenant')
@UseGuards(TenantGuard)
export class TenantController {
  constructor(private tenantService: TenantService) {}

  @Get('current')
  async getCurrent(@CurrentUser() user: JwtPayload) {
    return this.tenantService.getCurrent(user.tenantId);
  }

  @Put('settings')
  async updateSettings(
    @CurrentUser() user: JwtPayload,
    @Body() body: { settings: Record<string, unknown> },
  ) {
    return this.tenantService.updateSettings(user.tenantId, body.settings);
  }
}
