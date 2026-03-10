import { Module } from '@nestjs/common';
import { LedgerModule } from '../ledger/ledger.module';
import { ApController } from './ap.controller';
import { ApService } from './ap.service';

@Module({
  imports: [LedgerModule],
  controllers: [ApController],
  providers: [ApService],
  exports: [ApService],
})
export class ApModule {}
