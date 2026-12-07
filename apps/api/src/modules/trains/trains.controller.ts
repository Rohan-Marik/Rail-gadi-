import { Controller, Get, Param, Query } from '@nestjs/common';
import { RateLimit } from '../../common/guards/rate-limit.guard.js';
import { TrainsService } from './trains.service.js';

@Controller('trains')
export class TrainsController {
  constructor(private readonly trainsService: TrainsService) {}

  @Get('search')
  @RateLimit(30, 60)
  async search(@Query('q') q = '') {
    return this.trainsService.searchTrains(q);
  }

  @Get(':trainNumber/status')
  @RateLimit(60, 60)
  async getStatus(
    @Param('trainNumber') trainNumber: string,
    @Query('date') date?: string,
  ) {
    return this.trainsService.getStatus(trainNumber, date);
  }

  @Get(':trainNumber/route')
  @RateLimit(60, 60)
  async getRoute(
    @Param('trainNumber') trainNumber: string,
    @Query('date') date?: string,
  ) {
    return this.trainsService.getRoute(trainNumber, date);
  }
}
