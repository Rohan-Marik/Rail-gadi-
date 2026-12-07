import { Module } from '@nestjs/common';
import { TrainsModule } from '../trains/trains.module.js';
import { StationsController } from './stations.controller.js';

@Module({
  imports: [TrainsModule],
  controllers: [StationsController],
})
export class StationsModule {}
