import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { CustomerService } from './customer.service';
import { CurrentUser, RequirePermissions } from '../../common/decorators';
import { RbacGuard } from '../../common/guards';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { createCustomerSchema, updateCustomerSchema } from '@accounting/shared';
import type { JwtPayload, CreateCustomerInput, UpdateCustomerInput } from '@accounting/shared';

@Controller('customers')
@UseGuards(RbacGuard)
export class CustomerController {
  constructor(private customerService: CustomerService) {}

  @Get()
  @RequirePermissions('customer:read')
  async list(@CurrentUser() user: JwtPayload, @Query('search') search?: string) {
    return this.customerService.list(user.tenantId, search);
  }

  @Get(':id')
  @RequirePermissions('customer:read')
  async getOne(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.customerService.getOne(user.tenantId, id);
  }

  @Post()
  @RequirePermissions('customer:create')
  async create(
    @CurrentUser() user: JwtPayload,
    @Body(new ZodValidationPipe(createCustomerSchema)) body: CreateCustomerInput,
  ) {
    return this.customerService.create(user.tenantId, body);
  }

  @Put(':id')
  @RequirePermissions('customer:update')
  async update(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateCustomerSchema)) body: UpdateCustomerInput,
  ) {
    return this.customerService.update(user.tenantId, id, body);
  }

  @Delete(':id')
  @RequirePermissions('customer:delete')
  async delete(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.customerService.delete(user.tenantId, id);
  }
}
