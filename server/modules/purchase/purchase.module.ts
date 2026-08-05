import { Module } from '@nestjs/common';

import { PurchaseController } from './purchase.controller';
import { FeishuBaseSyncService } from './feishu-base-sync.service';
import { PurchaseService } from './purchase.service';

@Module({
  controllers: [PurchaseController],
  providers: [PurchaseService, FeishuBaseSyncService],
})
export class PurchaseModule {}
