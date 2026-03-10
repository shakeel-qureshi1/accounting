import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { PettyCashService } from './petty-cash.service';
import { CurrentUser, RequirePermissions } from '../../common/decorators';
import { RbacGuard } from '../../common/guards';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { createPettyCashAccountSchema, updatePettyCashAccountSchema, replenishPettyCashSchema } from '@accounting/shared';
import type { JwtPayload, CreatePettyCashAccountInput, UpdatePettyCashAccountInput, ReplenishPettyCashInput } from '@accounting/shared';

@Controller('petty-cash-accounts')
@UseGuards(RbacGuard)
export class PettyCashController {
  constructor(private pettyCashService: PettyCashService) {}

  @Get()
  @RequirePermissions('petty_cash:read')
  async list(@CurrentUser() user: JwtPayload) {
    return this.pettyCashService.list(user.tenantId);
  }

  @Get(':id/register')
  @RequirePermissions('petty_cash:read')
  async getRegister(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.pettyCashService.getRegister(user.tenantId, id, startDate, endDate);
  }

  @Get(':id')
  @RequirePermissions('petty_cash:read')
  async getOne(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.pettyCashService.getOne(user.tenantId, id);
  }

  @Post(':id/replenish')
  @RequirePermissions('petty_cash:update')
  async replenish(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(replenishPettyCashSchema)) body: ReplenishPettyCashInput,
  ) {
    return this.pettyCashService.replenish(user.tenantId, id, body, user.sub);
  }

  @Post()
  @RequirePermissions('petty_cash:create')
  async create(
    @CurrentUser() user: JwtPayload,
    @Body(new ZodValidationPipe(createPettyCashAccountSchema)) body: CreatePettyCashAccountInput,
  ) {
    return this.pettyCashService.create(user.tenantId, body);
  }

  @Put(':id')
  @RequirePermissions('petty_cash:update')
  async update(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updatePettyCashAccountSchema)) body: UpdatePettyCashAccountInput,
  ) {
    return this.pettyCashService.update(user.tenantId, id, body);
  }

  @Delete(':id')
  @RequirePermissions('petty_cash:delete')
  async delete(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.pettyCashService.delete(user.tenantId, id);
  }
}
