import { Controller, Get, Post, Put, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApService } from './ap.service';
import { CurrentUser, RequirePermissions } from '../../common/decorators';
import { RbacGuard } from '../../common/guards';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  createPurchaseInvoiceSchema,
  updatePurchaseInvoiceSchema,
  createPaymentSchema,
  updatePaymentChequeStatusSchema,
} from '@accounting/shared';
import type {
  JwtPayload,
  CreatePurchaseInvoiceInput,
  UpdatePurchaseInvoiceInput,
  CreatePaymentInput,
  UpdatePaymentChequeStatusInput,
} from '@accounting/shared';

@Controller('ap')
@UseGuards(RbacGuard)
export class ApController {
  constructor(private apService: ApService) {}

  @Get('purchase-invoices')
  @RequirePermissions('ap:read')
  async listPurchaseInvoices(
    @CurrentUser() user: JwtPayload,
    @Query('vendorId') vendorId?: string,
  ) {
    return this.apService.listPurchaseInvoices(user.tenantId, vendorId);
  }

  @Get('purchase-invoices/:id')
  @RequirePermissions('ap:read')
  async getPurchaseInvoice(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.apService.getPurchaseInvoice(user.tenantId, id);
  }

  @Post('purchase-invoices')
  @RequirePermissions('ap:create')
  async createPurchaseInvoice(
    @CurrentUser() user: JwtPayload,
    @Body(new ZodValidationPipe(createPurchaseInvoiceSchema)) body: CreatePurchaseInvoiceInput,
  ) {
    return this.apService.createPurchaseInvoice(user.tenantId, body);
  }

  @Put('purchase-invoices/:id')
  @RequirePermissions('ap:update')
  async updatePurchaseInvoice(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updatePurchaseInvoiceSchema)) body: UpdatePurchaseInvoiceInput,
  ) {
    return this.apService.updatePurchaseInvoice(user.tenantId, id, body);
  }

  @Post('purchase-invoices/:id/approve')
  @RequirePermissions('ap:approve')
  async approvePurchaseInvoice(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.apService.approvePurchaseInvoice(user.tenantId, id, user.sub);
  }

  @Post('purchase-invoices/:id/post')
  @RequirePermissions('ap:post')
  async postPurchaseInvoice(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.apService.postPurchaseInvoice(user.tenantId, id, user.sub);
  }

  @Post('purchase-invoices/:id/void')
  @RequirePermissions('ap:void')
  async voidPurchaseInvoice(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.apService.voidPurchaseInvoice(user.tenantId, id);
  }

  @Get('aging')
  @RequirePermissions('ap:read')
  async getAgingReport(
    @CurrentUser() user: JwtPayload,
    @Query('asOfDate') asOfDate?: string,
  ) {
    return this.apService.getAgingReport(user.tenantId, asOfDate);
  }

  @Get('vendors/:vendorId/statement')
  @RequirePermissions('ap:read')
  async getVendorStatement(
    @CurrentUser() user: JwtPayload,
    @Param('vendorId') vendorId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.apService.getVendorStatement(user.tenantId, vendorId, startDate, endDate);
  }

  @Get('payments')
  @RequirePermissions('ap:read')
  async listPayments(
    @CurrentUser() user: JwtPayload,
    @Query('vendorId') vendorId?: string,
    @Query('postDated') postDated?: string,
  ) {
    const postDatedBool = postDated === 'true' || postDated === '1';
    return this.apService.listPayments(user.tenantId, vendorId, postDatedBool);
  }

  @Get('payments/:id')
  @RequirePermissions('ap:read')
  async getPayment(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.apService.getPayment(user.tenantId, id);
  }

  @Post('payments')
  @RequirePermissions('ap:create')
  async createPayment(
    @CurrentUser() user: JwtPayload,
    @Body(new ZodValidationPipe(createPaymentSchema)) body: CreatePaymentInput,
  ) {
    return this.apService.createPayment(user.tenantId, body, user.sub);
  }

  @Post('payments/:id/approve')
  @RequirePermissions('ap:approve')
  async approvePayment(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.apService.approvePayment(user.tenantId, id, user.sub);
  }

  @Post('payments/:id/post')
  @RequirePermissions('ap:post')
  async postPayment(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.apService.postPayment(user.tenantId, id, user.sub);
  }

  @Patch('payments/:id/cheque-status')
  @RequirePermissions('ap:update')
  async updatePaymentChequeStatus(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updatePaymentChequeStatusSchema)) body: UpdatePaymentChequeStatusInput,
  ) {
    return this.apService.updatePaymentChequeStatus(user.tenantId, id, body);
  }
}
