import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { VendorService } from './vendor.service';
import { CurrentUser, RequirePermissions } from '../../common/decorators';
import { RbacGuard } from '../../common/guards';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { createVendorSchema, updateVendorSchema } from '@accounting/shared';
import type { JwtPayload, CreateVendorInput, UpdateVendorInput } from '@accounting/shared';

@Controller('vendors')
@UseGuards(RbacGuard)
export class VendorController {
  constructor(private vendorService: VendorService) {}

  @Get()
  @RequirePermissions('vendor:read')
  async list(@CurrentUser() user: JwtPayload, @Query('search') search?: string) {
    return this.vendorService.list(user.tenantId, search);
  }

  @Get(':id')
  @RequirePermissions('vendor:read')
  async getOne(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.vendorService.getOne(user.tenantId, id);
  }

  @Post()
  @RequirePermissions('vendor:create')
  async create(
    @CurrentUser() user: JwtPayload,
    @Body(new ZodValidationPipe(createVendorSchema)) body: CreateVendorInput,
  ) {
    return this.vendorService.create(user.tenantId, body);
  }

  @Put(':id')
  @RequirePermissions('vendor:update')
  async update(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateVendorSchema)) body: UpdateVendorInput,
  ) {
    return this.vendorService.update(user.tenantId, id, body);
  }

  @Delete(':id')
  @RequirePermissions('vendor:delete')
  async delete(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.vendorService.delete(user.tenantId, id);
  }
}
