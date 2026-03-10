import { Module } from '@nestjs/common';
import { LedgerModule } from '../ledger/ledger.module';
import { ArController } from './ar.controller';
import { ArService } from './ar.service';

@Module({
  imports: [LedgerModule],
  controllers: [ArController],
  providers: [ArService],
  exports: [ArService],
})
export class ArModule {}
