import { Controller, Get, HttpStatus, Inject, Param } from '@nestjs/common';
import type { ApiSuccessResponse, Station } from '@railgaadi/shared';
import { CacheService } from '../../common/cache/cache.service.js';
import { ApiDomainException } from '../../common/exceptions/api.exception.js';
import { TRAIN_PROVIDER_TOKEN, type TrainProvider } from '../../providers/train-provider.interface.js';

@Controller('stations')
export class StationsController {
  constructor(
    @Inject(TRAIN_PROVIDER_TOKEN) private readonly trainProvider: TrainProvider,
    private readonly cache: CacheService,
  ) {}

  @Get(':stationCode')
  async getStation(@Param('stationCode') stationCode: string): Promise<ApiSuccessResponse<Station>> {
    const code = (stationCode ?? '').trim().toUpperCase();
    if (!code) {
      throw new ApiDomainException('INVALID_REQUEST', 'Station code is required.', HttpStatus.BAD_REQUEST);
    }

    const result = await this.cache.getOrSet(`station:${code}`, 86400, async () => {
      const station = await this.trainProvider.getStation(code);
      if (!station) {
        throw new ApiDomainException(
          'STATION_NOT_FOUND',
          `Station ${code} was not found.`,
          HttpStatus.NOT_FOUND,
        );
      }
      return station;
    });

    return {
      success: true,
      data: result.data,
      meta: {
        timestamp: new Date().toISOString(),
        cached: result.cached,
        provider: this.trainProvider.name,
      },
    };
  }
}
