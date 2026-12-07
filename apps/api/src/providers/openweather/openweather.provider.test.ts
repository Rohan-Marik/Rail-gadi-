import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ApiDomainException } from '../../common/exceptions/api.exception.js';
import { OpenWeatherProvider } from './openweather.provider.js';

const originalApiKey = process.env.OPENWEATHER_API_KEY;

afterEach(() => {
  if (originalApiKey === undefined) delete process.env.OPENWEATHER_API_KEY;
  else process.env.OPENWEATHER_API_KEY = originalApiKey;
});

describe('OpenWeatherProvider', () => {
  it('does not fabricate weather when the API key is missing', async () => {
    delete process.env.OPENWEATHER_API_KEY;
    const provider = new OpenWeatherProvider();

    await assert.rejects(
      provider.getWeatherByCoordinates(28.6, 77.2),
      (error: unknown) =>
        error instanceof ApiDomainException &&
        error.code === 'PROVIDER_UNAVAILABLE' &&
        error.message.includes('OPENWEATHER_API_KEY'),
    );
  });
});
