import 'reflect-metadata';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { NestFactory } from '@nestjs/core';
import type { INestApplicationContext } from '@nestjs/common';
import { AppModule } from './app.module.js';
import { HealthController } from './modules/health/health.controller.js';
import { TrainsController } from './modules/trains/trains.controller.js';

describe('RailGaadi API integration', () => {
  let app: INestApplicationContext;
  let healthController: HealthController;
  let trainsController: TrainsController;
  const originalRailRadarKey = process.env.RAILRADAR_API_KEY;
  const originalWeatherKey = process.env.OPENWEATHER_API_KEY;

  before(async () => {
    delete process.env.RAILRADAR_API_KEY;
    delete process.env.OPENWEATHER_API_KEY;
    app = await NestFactory.createApplicationContext(AppModule, { logger: false });
    healthController = app.get(HealthController);
    trainsController = app.get(TrainsController);
  });

  after(async () => {
    await app.close();
    if (originalRailRadarKey === undefined) delete process.env.RAILRADAR_API_KEY;
    else process.env.RAILRADAR_API_KEY = originalRailRadarKey;
    if (originalWeatherKey === undefined) delete process.env.OPENWEATHER_API_KEY;
    else process.env.OPENWEATHER_API_KEY = originalWeatherKey;
  });

  it('reports health and makes live provider configuration visible', () => {
    const res = healthController.check();
    assert.equal(res.success, true);
    assert.equal(res.data.status, 'ok');
    assert.equal(res.data.railwayApiConfigured, false);
    assert.equal(res.data.weatherApiConfigured, false);
  });

  it('returns a clear configuration error instead of sample train data', async () => {
    await assert.rejects(
      trainsController.search('12345'),
      /RAILRADAR_API_KEY/,
    );
  });
});
