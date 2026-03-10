import { Controller, Get, Post, Put, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { BankingService } from './banking.service';
import { CurrentUser, RequirePermissions } from '../../common/decorators';
import { RbacGuard } from '../../common/guards';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { createBankAccountSchema, updateBankAccountSchema, createBankReconciliationSchema, createFundTransferSchema, importBankStatementLinesSchema, patchStatementLineMatchSchema } from '@accounting/shared';
import type { JwtPayload, CreateBankAccountInput, UpdateBankAccountInput, CreateBankReconciliationInput, CreateFundTransferInput, ImportBankStatementLinesInput, PatchStatementLineMatchInput } from '@accounting/shared';

@Controller('bank-accounts')
@UseGuards(RbacGuard)
export class BankingController {
  constructor(private bankingService: BankingService) {}

  @Get()
  @RequirePermissions('banking:read')
  async list(@CurrentUser() user: JwtPayload) {
    return this.bankingService.list(user.tenantId);
  }

  @Post('transfers')
  @RequirePermissions('banking:update')
  async createFundTransfer(
    @CurrentUser() user: JwtPayload,
    @Body(new ZodValidationPipe(createFundTransferSchema)) body: CreateFundTransferInput,
  ) {
    return this.bankingService.createFundTransfer(user.tenantId, body, user.sub);
  }

  @Get(':id/reconciliations/ledger-balance')
  @RequirePermissions('banking:read')
  async getLedgerBalancePreview(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Query('asOfDate') asOfDate: string,
  ) {
    return this.bankingService.getLedgerBalancePreview(user.tenantId, id, asOfDate);
  }

  @Get(':id/reconciliations/:recId')
  @RequirePermissions('banking:read')
  async getReconciliation(
    @CurrentUser() user: JwtPayload,
    @Param('recId') recId: string,
  ) {
    return this.bankingService.getReconciliation(user.tenantId, recId);
  }

  @Post(':id/reconciliations/:recId/statement-lines')
  @RequirePermissions('banking:update')
  async importStatementLines(
    @CurrentUser() user: JwtPayload,
    @Param('recId') recId: string,
    @Body(new ZodValidationPipe(importBankStatementLinesSchema)) body: ImportBankStatementLinesInput,
  ) {
    return this.bankingService.importStatementLines(user.tenantId, recId, body);
  }

  @Get(':id/reconciliations/:recId/ledger-lines')
  @RequirePermissions('banking:read')
  async getReconciliationLedgerLines(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Param('recId') recId: string,
  ) {
    return this.bankingService.getReconciliationLedgerLines(user.tenantId, id, recId);
  }

  @Patch(':id/reconciliations/:recId/statement-lines/:lineId')
  @RequirePermissions('banking:update')
  async patchStatementLineMatch(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Param('recId') recId: string,
    @Param('lineId') lineId: string,
    @Body(new ZodValidationPipe(patchStatementLineMatchSchema)) body: PatchStatementLineMatchInput,
  ) {
    return this.bankingService.patchStatementLineMatch(user.tenantId, id, recId, lineId, body);
  }

  @Put(':id/reconciliations/:recId/status')
  @RequirePermissions('banking:update')
  async updateReconciliationStatus(
    @CurrentUser() user: JwtPayload,
    @Param('recId') recId: string,
    @Body('status') status: 'draft' | 'completed',
  ) {
    return this.bankingService.updateReconciliationStatus(user.tenantId, recId, status);
  }

  @Get(':id/reconciliations')
  @RequirePermissions('banking:read')
  async listReconciliations(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
  ) {
    return this.bankingService.listReconciliations(user.tenantId, id);
  }

  @Post(':id/reconciliations')
  @RequirePermissions('banking:update')
  async createReconciliation(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(createBankReconciliationSchema)) body: CreateBankReconciliationInput,
  ) {
    return this.bankingService.createReconciliation(user.tenantId, id, body, user.sub);
  }

  @Get(':id/register')
  @RequirePermissions('banking:read')
  async getRegister(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.bankingService.getRegister(user.tenantId, id, startDate, endDate);
  }

  @Get(':id')
  @RequirePermissions('banking:read')
  async getOne(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.bankingService.getOne(user.tenantId, id);
  }

  @Post()
  @RequirePermissions('banking:create')
  async create(
    @CurrentUser() user: JwtPayload,
    @Body(new ZodValidationPipe(createBankAccountSchema)) body: CreateBankAccountInput,
  ) {
    return this.bankingService.create(user.tenantId, body);
  }

  @Put(':id')
  @RequirePermissions('banking:update')
  async update(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateBankAccountSchema)) body: UpdateBankAccountInput,
  ) {
    return this.bankingService.update(user.tenantId, id, body);
  }

  @Delete(':id')
  @RequirePermissions('banking:delete')
  async delete(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.bankingService.delete(user.tenantId, id);
  }
}
