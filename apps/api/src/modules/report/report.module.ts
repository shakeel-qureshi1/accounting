import { Module } from '@nestjs/common';
import { ReportController } from './report.controller';
import { ReportService } from './report.service';
import { ReportExportService } from './report-export.service';

@Module({
  controllers: [ReportController],
  providers: [ReportService, ReportExportService],
  exports: [ReportService],
})
export class ReportModule {}
