import { Controller, Get, Post, Put, Body, UseGuards, UsePipes } from '@nestjs/common';
import { CompanyService } from './company.service';
import { CurrentUser, RequirePermissions } from '../../common/decorators';
import { RbacGuard } from '../../common/guards';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { companySetupSchema } from '@accounting/shared';
import type { JwtPayload, CompanySetupInput } from '@accounting/shared';

@Controller('company')
@UseGuards(RbacGuard)
export class CompanyController {
  constructor(private companyService: CompanyService) {}

  @Post('setup')
  @RequirePermissions('company:create')
  async setup(@CurrentUser() user: JwtPayload, @Body(new ZodValidationPipe(companySetupSchema)) body: CompanySetupInput) {
    return this.companyService.setup(user.tenantId, body);
  }

  @Get()
  @RequirePermissions('company:read')
  async get(@CurrentUser() user: JwtPayload) {
    return this.companyService.getCompany(user.tenantId);
  }

  @Put()
  @RequirePermissions('company:update')
  async update(
    @CurrentUser() user: JwtPayload,
    @Body() body: Partial<CompanySetupInput> & { settings?: Record<string, unknown> },
  ) {
    return this.companyService.updateCompany(user.tenantId, body);
  }
}
