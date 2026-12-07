import { describe, expect, it } from 'vitest';
import { splitRouteAtPosition } from './geospatial';
import type { GeoJsonLineString } from '@railgaadi/shared';

describe('splitRouteAtPosition', () => {
  const line: GeoJsonLineString = {
    type: 'LineString',
    coordinates: [
      [88.3426, 22.5839],
      [85.0002, 24.7914],
      [80.3319, 26.4499],
      [77.2197, 28.6419],
    ],
  };

  it('splits a verified route into non-empty completed and remaining segments', () => {
    const result = splitRouteAtPosition(line, { latitude: 25.5, longitude: 82.8 });
    expect(result.completed.coordinates.length).toBeGreaterThanOrEqual(2);
    expect(result.remaining.coordinates.length).toBeGreaterThanOrEqual(2);
  });

  it('returns entire line as remaining when position is absent', () => {
    const result = splitRouteAtPosition(line, undefined);
    expect(result.completed.coordinates.length).toBe(0);
    expect(result.remaining.coordinates.length).toBe(4);
  });
});
