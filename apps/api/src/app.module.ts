import { Global, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { CacheService } from './common/cache/cache.service.js';
import { GlobalApiExceptionFilter } from './common/filters/http-exception.filter.js';
import { RateLimitGuard } from './common/guards/rate-limit.guard.js';
import { DatabaseService } from './database/database.service.js';
import { HealthController } from './modules/health/health.controller.js';
import { SharingModule } from './modules/sharing/sharing.module.js';
import { StationsModule } from './modules/stations/stations.module.js';
import { TrainsModule } from './modules/trains/trains.module.js';
import { WeatherModule } from './modules/weather/weather.module.js';

@Global()
@Module({
  imports: [TrainsModule, StationsModule, WeatherModule, SharingModule],
  controllers: [HealthController],
  providers: [
    CacheService,
    DatabaseService,
    {
      provide: APP_FILTER,
      useClass: GlobalApiExceptionFilter,
    },
    {
      provide: APP_GUARD,
      useClass: RateLimitGuard,
    },
  ],
  exports: [CacheService, DatabaseService],
})
export class AppModule {}
