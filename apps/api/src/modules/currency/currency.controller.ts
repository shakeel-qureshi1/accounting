import { Controller, Get, Post, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { CurrencyService } from './currency.service';
import { CurrentUser, RequirePermissions } from '../../common/decorators';
import { RbacGuard } from '../../common/guards';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { createExchangeRateSchema, bulkExchangeRatesSchema, fetchSbpRatesSchema } from '@accounting/shared';
import type { JwtPayload, CreateExchangeRateInput, BulkExchangeRatesInput, FetchSbpRatesInput } from '@accounting/shared';

@Controller('currencies')
@UseGuards(RbacGuard)
export class CurrencyController {
  constructor(private currencyService: CurrencyService) {}

  @Get()
  @RequirePermissions('currency:read')
  async listCurrencies() {
    return this.currencyService.listCurrencies();
  }

  @Get('rates')
  @RequirePermissions('currency:read')
  async listRates(
    @CurrentUser() user: JwtPayload,
    @Query('from') fromCurrency?: string,
    @Query('to') toCurrency?: string,
  ) {
    return this.currencyService.listExchangeRates(user.tenantId, fromCurrency, toCurrency);
  }

  @Post('rates')
  @RequirePermissions('currency:create')
  async createRate(
    @CurrentUser() user: JwtPayload,
    @Body(new ZodValidationPipe(createExchangeRateSchema)) body: CreateExchangeRateInput,
  ) {
    return this.currencyService.createExchangeRate(user.tenantId, body);
  }

  @Post('rates/bulk')
  @RequirePermissions('currency:create')
  async bulkCreateRates(
    @CurrentUser() user: JwtPayload,
    @Body(new ZodValidationPipe(bulkExchangeRatesSchema)) body: BulkExchangeRatesInput,
  ) {
    return this.currencyService.bulkCreateExchangeRates(user.tenantId, body);
  }

  @Post('rates/fetch-sbp')
  @RequirePermissions('currency:create')
  async fetchSbpRates(
    @CurrentUser() user: JwtPayload,
    @Body(new ZodValidationPipe(fetchSbpRatesSchema)) body: FetchSbpRatesInput,
  ) {
    return this.currencyService.fetchSbpRates(user.tenantId, body.url);
  }

  @Delete('rates/:id')
  @RequirePermissions('currency:delete')
  async deleteRate(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.currencyService.deleteExchangeRate(user.tenantId, id);
  }
}
