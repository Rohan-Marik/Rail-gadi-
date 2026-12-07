import { Module } from '@nestjs/common';
import { RailRadarProvider } from '../../providers/railradar/railradar.provider.js';
import { TRAIN_PROVIDER_TOKEN } from '../../providers/train-provider.interface.js';
import { TrainsController } from './trains.controller.js';
import { TrainsService } from './trains.service.js';

@Module({
  controllers: [TrainsController],
  providers: [
    TrainsService,
    RailRadarProvider,
    {
      provide: TRAIN_PROVIDER_TOKEN,
      useExisting: RailRadarProvider,
    },
  ],
  exports: [TrainsService, TRAIN_PROVIDER_TOKEN],
})
export class TrainsModule {}
