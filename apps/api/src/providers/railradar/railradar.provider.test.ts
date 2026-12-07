import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ApiDomainException } from '../../common/exceptions/api.exception.js';
import { RailRadarProvider } from './railradar.provider.js';

const originalApiKey = process.env.RAILRADAR_API_KEY;
const originalBaseUrl = process.env.RAILRADAR_BASE_URL;
const originalFetch = globalThis.fetch;

afterEach(() => {
  if (originalApiKey === undefined) delete process.env.RAILRADAR_API_KEY;
  else process.env.RAILRADAR_API_KEY = originalApiKey;
  if (originalBaseUrl === undefined) delete process.env.RAILRADAR_BASE_URL;
  else process.env.RAILRADAR_BASE_URL = originalBaseUrl;
  globalThis.fetch = originalFetch;
});

describe('RailRadarProvider', () => {
  it('fails explicitly when the live API key is not configured', async () => {
    delete process.env.RAILRADAR_API_KEY;
    const provider = new RailRadarProvider();

    await assert.rejects(
      provider.searchTrains('12345'),
      (error: unknown) =>
        error instanceof ApiDomainException &&
        error.code === 'PROVIDER_UNAVAILABLE' &&
        error.message.includes('RAILRADAR_API_KEY'),
    );
  });

  it('searches through the configured RailRadar API without duplicating its version path', async () => {
    process.env.RAILRADAR_API_KEY = 'test-key';
    process.env.RAILRADAR_BASE_URL = 'https://railradar.test/v1/';
    let requestedUrl = '';
    globalThis.fetch = (async (...args: Parameters<typeof fetch>) => {
      requestedUrl = String(args[0]);
      return new Response(
        JSON.stringify({
          success: true,
          data: [
            {
              number: '12345',
              name: 'API Test Express',
              source: 'SRC',
              sourceName: 'Source Station',
              dest: 'DST',
              destName: 'Destination Station',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }) as typeof fetch;

    const provider = new RailRadarProvider();
    const results = await provider.searchTrains('12345');

    assert.equal(
      requestedUrl,
      'https://railradar.test/v1/lookup/search/trains?q=12345&limit=50',
    );
    assert.equal(results.length, 1);
    assert.equal(results[0].trainName, 'API Test Express');
    assert.equal(results[0].sourceCode, 'SRC');
    assert.equal(results[0].destinationCode, 'DST');
  });
});
