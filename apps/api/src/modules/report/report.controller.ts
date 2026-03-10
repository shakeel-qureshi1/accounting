import { Controller, Get, Query, UseGuards, Res } from '@nestjs/common';
import { Response } from 'express';
import { ReportService } from './report.service';
import { ReportExportService } from './report-export.service';
import { CurrentUser, RequirePermissions } from '../../common/decorators';
import { RbacGuard } from '../../common/guards';
import type { JwtPayload } from '@accounting/shared';

@Controller('reports')
@UseGuards(RbacGuard)
export class ReportController {
  constructor(
    private reportService: ReportService,
    private reportExportService: ReportExportService,
  ) {}

  @Get('trial-balance')
  @RequirePermissions('report:trial_balance')
  async trialBalance(
    @CurrentUser() user: JwtPayload,
    @Res({ passthrough: true }) res: Response,
    @Query('asOfDate') asOfDate?: string,
    @Query('fiscalPeriodId') fiscalPeriodId?: string,
    @Query('format') format?: string,
  ) {
    const data = await this.reportService.trialBalance(user.tenantId, { asOfDate, fiscalPeriodId });
    if (format === 'xlsx') {
      const buffer = await this.reportExportService.trialBalanceExcel(data);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="trial-balance-${asOfDate || 'report'}.xlsx"`);
      res.send(buffer);
      return;
    }
    if (format === 'pdf') {
      const buffer = await this.reportExportService.trialBalancePdf(data, `Trial Balance${asOfDate ? ` as of ${asOfDate}` : ''}`);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="trial-balance-${asOfDate || 'report'}.pdf"`);
      res.send(buffer);
      return;
    }
    return data;
  }

  @Get('cash-book')
  @RequirePermissions('report:day_book')
  async cashBook(
    @CurrentUser() user: JwtPayload,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.reportService.cashBook(user.tenantId, { startDate, endDate });
  }

  @Get('general-ledger')
  @RequirePermissions('report:general_ledger')
  async generalLedger(
    @CurrentUser() user: JwtPayload,
    @Res({ passthrough: true }) res: Response,
    @Query('accountId') accountId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('format') format?: string,
  ) {
    const data = await this.reportService.generalLedger(user.tenantId, { accountId, startDate, endDate });
    if (format === 'xlsx') {
      const buffer = await this.reportExportService.generalLedgerExcel(data);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="general-ledger-${accountId}.xlsx"`);
      res.send(buffer);
      return;
    }
    return data;
  }

  @Get('day-book')
  @RequirePermissions('report:day_book')
  async dayBook(
    @CurrentUser() user: JwtPayload,
    @Res({ passthrough: true }) res: Response,
    @Query('date') date?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('format') format?: string,
  ) {
    const data = await this.reportService.dayBook(user.tenantId, { date, startDate, endDate });
    if (format === 'xlsx') {
      const buffer = await this.reportExportService.dayBookExcel(data);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="day-book.xlsx"`);
      res.send(buffer);
      return;
    }
    return data;
  }

  @Get('balance-sheet')
  @RequirePermissions('report:balance_sheet')
  async balanceSheet(
    @CurrentUser() user: JwtPayload,
    @Res({ passthrough: true }) res: Response,
    @Query('asOfDate') asOfDate: string,
    @Query('format') format?: string,
  ) {
    const data = await this.reportService.balanceSheet(user.tenantId, { asOfDate });
    if (format === 'xlsx') {
      const buffer = await this.reportExportService.balanceSheetExcel(data);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="balance-sheet-${asOfDate}.xlsx"`);
      res.send(buffer);
      return;
    }
    return data;
  }

  @Get('pnl')
  @RequirePermissions('report:pnl')
  async profitAndLoss(
    @CurrentUser() user: JwtPayload,
    @Res({ passthrough: true }) res: Response,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('format') format?: string,
  ) {
    const data = await this.reportService.profitAndLoss(user.tenantId, { startDate, endDate });
    if (format === 'xlsx') {
      const buffer = await this.reportExportService.pnlExcel(data);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="pnl-${startDate}-${endDate}.xlsx"`);
      res.send(buffer);
      return;
    }
    return data;
  }
}
