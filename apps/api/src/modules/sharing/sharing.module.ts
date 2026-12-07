import { Module } from '@nestjs/common';
import { TrainsModule } from '../trains/trains.module.js';
import { SharingController } from './sharing.controller.js';
import { SharingService } from './sharing.service.js';

@Module({
  imports: [TrainsModule],
  controllers: [SharingController],
  providers: [SharingService],
})
export class SharingModule {}
