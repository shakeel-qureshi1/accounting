import { Controller, Get, Post, Put, Body, Param, UseGuards, UsePipes, SetMetadata } from '@nestjs/common';
import { CoaService } from './coa.service';
import { CurrentUser, RequirePermissions } from '../../common/decorators';
import { RbacGuard } from '../../common/guards';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { createAccountSchema, updateAccountSchema } from '@accounting/shared';
import type { JwtPayload, CreateAccountInput, UpdateAccountInput } from '@accounting/shared';

@Controller('accounts')
@UseGuards(RbacGuard)
export class CoaController {
  constructor(private coaService: CoaService) {}

  @Get()
  @RequirePermissions('coa:read')
  async list(@CurrentUser() user: JwtPayload) {
    return this.coaService.listAccounts(user.tenantId);
  }

  @Get('tree')
  @RequirePermissions('coa:read')
  async tree(@CurrentUser() user: JwtPayload) {
    return this.coaService.getAccountTree(user.tenantId);
  }

  @Get('templates')
  @SetMetadata('isPublic', true)
  async templates() {
    return this.coaService.getTemplates();
  }

  @Post()
  @RequirePermissions('coa:create')
  async create(@CurrentUser() user: JwtPayload, @Body(new ZodValidationPipe(createAccountSchema)) body: CreateAccountInput) {
    return this.coaService.createAccount(user.tenantId, body);
  }

  @Put(':id')
  @RequirePermissions('coa:update')
  async update(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() body: UpdateAccountInput,
  ) {
    return this.coaService.updateAccount(user.tenantId, id, body);
  }

  @Post('import')
  @RequirePermissions('coa:import')
  async importAccounts(@CurrentUser() user: JwtPayload, @Body() body: { data: any[] }) {
    return this.coaService.importAccounts(user.tenantId, body.data);
  }

  @Post('opening-balances')
  @RequirePermissions('coa:update')
  async importOpeningBalances(
    @CurrentUser() user: JwtPayload,
    @Body() body: { data: { code: string; openingBalance: string; openingBalanceType: 'debit' | 'credit' }[] },
  ) {
    return this.coaService.importOpeningBalances(user.tenantId, body.data);
  }
}
