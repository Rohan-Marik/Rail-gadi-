import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import type { Weather } from '@railgaadi/shared';
import { ApiDomainException } from '../../common/exceptions/api.exception.js';

interface OpenWeatherResponse {
  main?: {
    temp?: number;
    feels_like?: number;
    humidity?: number;
  };
  weather?: Array<{
    main?: string;
    description?: string;
  }>;
  wind?: {
    speed?: number;
  };
  name?: string;
  list?: Array<{
    dt?: number;
    main?: { temp?: number; feels_like?: number; humidity?: number };
    weather?: Array<{ main?: string; description?: string }>;
    wind?: { speed?: number };
  }>;
}

@Injectable()
export class OpenWeatherProvider {
  private readonly logger = new Logger(OpenWeatherProvider.name);

  async getWeatherByCoordinates(
    latitude: number,
    longitude: number,
    locationName?: string,
    forecast = false,
  ): Promise<Weather> {
    const apiKey = process.env.OPENWEATHER_API_KEY?.trim();
    const retrievedAt = new Date().toISOString();
    if (!apiKey) {
      throw new ApiDomainException(
        'PROVIDER_UNAVAILABLE',
        'Weather data is not configured. Add OPENWEATHER_API_KEY to the project root .env file.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    try {
      const endpoint = forecast ? 'forecast' : 'weather';
      const params = new URLSearchParams({
        lat: String(latitude),
        lon: String(longitude),
        appid: apiKey,
        units: 'metric',
      });
      const response = await fetch(`https://api.openweathermap.org/data/2.5/${endpoint}?${params}`);
      if (!response.ok) {
        throw new Error(`OpenWeather returned HTTP ${response.status}`);
      }

      const payload = (await response.json()) as OpenWeatherResponse;
      const firstForecast = forecast ? payload.list?.[0] : undefined;
      const weather = firstForecast?.weather?.[0] ?? payload.weather?.[0];
      const main = firstForecast?.main ?? payload.main;
      const wind = firstForecast?.wind ?? payload.wind;
      if (
        typeof main?.temp !== 'number' ||
        typeof main.humidity !== 'number' ||
        typeof wind?.speed !== 'number' ||
        !(weather?.description || weather?.main)
      ) {
        throw new Error('OpenWeather returned an incomplete response');
      }

      return {
        latitude,
        longitude,
        locationName: locationName ?? payload.name,
        temperature: main.temp,
        feelsLike: main.feels_like,
        humidity: main.humidity,
        windSpeed: Math.round(wind.speed * 3.6),
        condition: weather.description ?? weather.main ?? '',
        isForecast: forecast,
        forecastTime: firstForecast?.dt
          ? new Date(firstForecast.dt * 1000).toISOString()
          : retrievedAt,
        providerName: 'OpenWeather',
        retrievedAt,
      };
    } catch (error) {
      this.logger.warn(`OpenWeather request failed: ${(error as Error).message}`);
      throw new ApiDomainException(
        'PROVIDER_UNAVAILABLE',
        'Weather provider is temporarily unavailable. Please retry.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }
}
