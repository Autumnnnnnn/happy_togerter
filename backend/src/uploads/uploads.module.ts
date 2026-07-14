import { Module } from '@nestjs/common';
import { UploadsController } from './uploads.controller';
import { UploadsService } from './uploads.service';
import { LocalStorageStrategy } from './local-storage.strategy';
import { OssStorageStrategy } from './oss-storage.strategy';

@Module({
  controllers: [UploadsController],
  providers: [
    UploadsService,
    LocalStorageStrategy,
    OssStorageStrategy,
  ],
  exports: [UploadsService],
})
export class UploadsModule {}
