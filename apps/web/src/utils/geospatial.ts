import * as turf from '@turf/turf';
import type { GeoJsonLineString } from '@railgaadi/shared';

export interface SplitRouteSegments {
  completed: GeoJsonLineString;
  remaining: GeoJsonLineString;
}

/**
 * Splits a verified LineString route into completed and remaining segments
 * around the train's latest coordinates using Turf.js lineSlice.
 */
export function splitRouteAtPosition(
  geometry: GeoJsonLineString,
  position?: { latitude: number; longitude: number },
): SplitRouteSegments {
  const coords = geometry.coordinates;
  if (coords.length < 2) {
    return {
      completed: geometry,
      remaining: { type: 'LineString', coordinates: [] },
    };
  }

  if (!position) {
    return {
      completed: { type: 'LineString', coordinates: [] },
      remaining: geometry,
    };
  }

  try {
    const fullLine = turf.lineString(coords);
    const startPt = turf.point(coords[0]);
    const endPt = turf.point(coords[coords.length - 1]);
    const currentPt = turf.point([position.longitude, position.latitude]);
    const snapped = turf.nearestPointOnLine(fullLine, currentPt);

    const completedSlice = turf.lineSlice(startPt, snapped, fullLine);
    const remainingSlice = turf.lineSlice(snapped, endPt, fullLine);

    return {
      completed: {
        type: 'LineString',
        coordinates: completedSlice.geometry.coordinates as [number, number][],
      },
      remaining: {
        type: 'LineString',
        coordinates: remainingSlice.geometry.coordinates as [number, number][],
      },
    };
  } catch {
    return {
      completed: { type: 'LineString', coordinates: [] },
      remaining: geometry,
    };
  }
}
