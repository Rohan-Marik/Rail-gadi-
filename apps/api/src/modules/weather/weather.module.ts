import { Module } from '@nestjs/common';
import { OpenWeatherProvider } from '../../providers/openweather/openweather.provider.js';
import { TrainsModule } from '../trains/trains.module.js';
import { WeatherController } from './weather.controller.js';

@Module({
  imports: [TrainsModule],
  controllers: [WeatherController],
  providers: [OpenWeatherProvider],
})
export class WeatherModule {}
