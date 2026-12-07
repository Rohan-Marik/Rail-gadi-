import { Controller, Get } from '@nestjs/common';
import { CacheService } from '../../common/cache/cache.service.js';
import { DatabaseService } from '../../database/database.service.js';

@Controller('health')
export class HealthController {
  constructor(
    private readonly db: DatabaseService,
    private readonly cache: CacheService,
  ) {}

  @Get()
  check() {
    return {
      success: true,
      data: {
        status: 'ok',
        postgresConnected: this.db.isPostgresConnected(),
        redisConnected: this.cache.isRedisConnected(),
        railwayProvider: 'RailRadar',
        railwayApiConfigured: Boolean(process.env.RAILRADAR_API_KEY?.trim()),
        weatherApiConfigured: Boolean(process.env.OPENWEATHER_API_KEY?.trim()),
      },
      meta: {
        timestamp: new Date().toISOString(),
        cached: false,
      },
    };
  }
}
