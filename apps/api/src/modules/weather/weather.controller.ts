import { Controller, Get, HttpStatus, Inject, Param, Query } from '@nestjs/common';
import type { ApiSuccessResponse, Weather } from '@railgaadi/shared';
import { CacheService } from '../../common/cache/cache.service.js';
import { ApiDomainException } from '../../common/exceptions/api.exception.js';
import { OpenWeatherProvider } from '../../providers/openweather/openweather.provider.js';
import { TRAIN_PROVIDER_TOKEN, type TrainProvider } from '../../providers/train-provider.interface.js';

@Controller('weather')
export class WeatherController {
  constructor(
    private readonly weatherProvider: OpenWeatherProvider,
    @Inject(TRAIN_PROVIDER_TOKEN) private readonly trainProvider: TrainProvider,
    private readonly cache: CacheService,
  ) {}

  @Get('station/:stationCode')
  async getStationWeather(
    @Param('stationCode') stationCode: string,
    @Query('forecast') forecast?: string,
  ): Promise<ApiSuccessResponse<Weather>> {
    const code = (stationCode ?? '').trim().toUpperCase();
    const station = await this.trainProvider.getStation(code);
    if (!station) {
      throw new ApiDomainException('STATION_NOT_FOUND', `Station ${code} was not found.`, HttpStatus.NOT_FOUND);
    }

    const isForecast = forecast === 'true';
    const ttl = isForecast ? 1800 : 600;
    const result = await this.cache.getOrSet(
      `weather:v2:station:${code}:${isForecast ? 'forecast' : 'current'}`,
      ttl,
      () =>
        this.weatherProvider.getWeatherByCoordinates(
          station.latitude,
          station.longitude,
          station.stationName,
          isForecast,
        ),
      { allowStaleOnError: true },
    );

    return {
      success: true,
      data: result.data,
      meta: {
        timestamp: new Date().toISOString(),
        cached: result.cached,
        provider: result.data.providerName,
      },
    };
  }

  @Get('coordinates')
  async getWeatherByCoordinates(
    @Query('lat') latStr: string,
    @Query('lon') lonStr: string,
    @Query('name') name?: string,
    @Query('forecast') forecast?: string,
  ): Promise<ApiSuccessResponse<Weather>> {
    const lat = Number(latStr);
    const lon = Number(lonStr);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      throw new ApiDomainException('INVALID_REQUEST', 'Valid lat and lon parameters are required.', HttpStatus.BAD_REQUEST);
    }

    const isForecast = forecast === 'true';
    const ttl = isForecast ? 1800 : 600;
    const key = `weather:v2:coords:${lat.toFixed(2)}:${lon.toFixed(2)}:${isForecast ? 'forecast' : 'current'}`;

    const result = await this.cache.getOrSet(
      key,
      ttl,
      () => this.weatherProvider.getWeatherByCoordinates(lat, lon, name, isForecast),
      { allowStaleOnError: true },
    );

    return {
      success: true,
      data: result.data,
      meta: {
        timestamp: new Date().toISOString(),
        cached: result.cached,
        provider: result.data.providerName,
      },
    };
  }
}
