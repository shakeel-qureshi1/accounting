import { Controller, Get, Post, Put, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ArService } from './ar.service';
import { CurrentUser, RequirePermissions } from '../../common/decorators';
import { RbacGuard } from '../../common/guards';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  createSalesInvoiceSchema,
  updateSalesInvoiceSchema,
  createReceiptSchema,
} from '@accounting/shared';
import type {
  JwtPayload,
  CreateSalesInvoiceInput,
  UpdateSalesInvoiceInput,
  CreateReceiptInput,
} from '@accounting/shared';

@Controller('ar')
@UseGuards(RbacGuard)
export class ArController {
  constructor(private arService: ArService) {}

  @Get('sales-invoices')
  @RequirePermissions('ar:read')
  async listSalesInvoices(
    @CurrentUser() user: JwtPayload,
    @Query('customerId') customerId?: string,
  ) {
    return this.arService.listSalesInvoices(user.tenantId, customerId);
  }

  @Get('sales-invoices/:id')
  @RequirePermissions('ar:read')
  async getSalesInvoice(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.arService.getSalesInvoice(user.tenantId, id);
  }

  @Post('sales-invoices')
  @RequirePermissions('ar:create')
  async createSalesInvoice(
    @CurrentUser() user: JwtPayload,
    @Body(new ZodValidationPipe(createSalesInvoiceSchema)) body: CreateSalesInvoiceInput,
  ) {
    return this.arService.createSalesInvoice(user.tenantId, body);
  }

  @Put('sales-invoices/:id')
  @RequirePermissions('ar:update')
  async updateSalesInvoice(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateSalesInvoiceSchema)) body: UpdateSalesInvoiceInput,
  ) {
    return this.arService.updateSalesInvoice(user.tenantId, id, body);
  }

  @Post('sales-invoices/:id/post')
  @RequirePermissions('ar:post')
  async postSalesInvoice(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.arService.postSalesInvoice(user.tenantId, id, user.sub);
  }

  @Post('sales-invoices/:id/void')
  @RequirePermissions('ar:void')
  async voidSalesInvoice(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.arService.voidSalesInvoice(user.tenantId, id);
  }

  @Get('aging')
  @RequirePermissions('ar:read')
  async getAgingReport(
    @CurrentUser() user: JwtPayload,
    @Query('asOfDate') asOfDate?: string,
  ) {
    return this.arService.getAgingReport(user.tenantId, asOfDate);
  }

  @Get('customers/:customerId/statement')
  @RequirePermissions('ar:read')
  async getCustomerStatement(
    @CurrentUser() user: JwtPayload,
    @Param('customerId') customerId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.arService.getCustomerStatement(user.tenantId, customerId, startDate, endDate);
  }

  @Get('receipts')
  @RequirePermissions('ar:read')
  async listReceipts(
    @CurrentUser() user: JwtPayload,
    @Query('customerId') customerId?: string,
    @Query('postDated') postDated?: string,
  ) {
    return this.arService.listReceipts(user.tenantId, customerId, postDated === 'true');
  }

  @Post('receipts')
  @RequirePermissions('ar:create')
  async createReceipt(
    @CurrentUser() user: JwtPayload,
    @Body(new ZodValidationPipe(createReceiptSchema)) body: CreateReceiptInput,
  ) {
    return this.arService.createReceipt(user.tenantId, body, user.sub);
  }
}
