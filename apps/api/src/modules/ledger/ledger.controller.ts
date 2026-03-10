import { Controller, Get, Post, Put, Body, Param, Query, UseGuards, UsePipes } from '@nestjs/common';
import { LedgerService } from './ledger.service';
import { CurrentUser, RequirePermissions } from '../../common/decorators';
import { RbacGuard } from '../../common/guards';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { createJournalEntrySchema } from '@accounting/shared';
import type { JwtPayload, CreateJournalEntryInput, UpdateJournalEntryInput } from '@accounting/shared';

@Controller('journal-entries')
@UseGuards(RbacGuard)
export class LedgerController {
  constructor(private ledgerService: LedgerService) {}

  @Get()
  @RequirePermissions('journal:read')
  async list(
    @CurrentUser() user: JwtPayload,
    @Query('status') status?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.ledgerService.listJournalEntries(user.tenantId, {
      status,
      startDate,
      endDate,
      page: page ? parseInt(page) : undefined,
      pageSize: pageSize ? parseInt(pageSize) : undefined,
    });
  }

  @Get(':id')
  @RequirePermissions('journal:read')
  async get(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.ledgerService.getJournalEntry(user.tenantId, id);
  }

  @Post()
  @RequirePermissions('journal:create')
  async create(@CurrentUser() user: JwtPayload, @Body(new ZodValidationPipe(createJournalEntrySchema)) body: CreateJournalEntryInput) {
    return this.ledgerService.createJournalEntry(user.tenantId, user.sub, body);
  }

  @Put(':id')
  @RequirePermissions('journal:update')
  async update(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() body: UpdateJournalEntryInput,
  ) {
    return this.ledgerService.updateJournalEntry(user.tenantId, id, body);
  }

  @Post(':id/post')
  @RequirePermissions('journal:post')
  async post(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.ledgerService.postJournalEntry(user.tenantId, id, user.sub);
  }

  @Post(':id/void')
  @RequirePermissions('journal:void')
  async void(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.ledgerService.voidJournalEntry(user.tenantId, id);
  }
}
