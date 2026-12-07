import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateJourneyProgress,
  formatDelayLabel,
  normalizeSearchQuery,
  validateTrainSearchQuery,
} from './journey.js';

describe('journey utilities', () => {
  it('normalizes search queries and collapses whitespace', () => {
    assert.equal(normalizeSearchQuery('  12301   Rajdhani! '), '12301 Rajdhani');
    assert.equal(normalizeSearchQuery('   '), '');
  });

  it('validates train search inputs', () => {
    assert.equal(validateTrainSearchQuery('').valid, false);
    assert.equal(validateTrainSearchQuery('1').valid, false);
    assert.equal(validateTrainSearchQuery('123456').valid, false);
    assert.equal(validateTrainSearchQuery('12301').valid, true);
    assert.equal(validateTrainSearchQuery('Rajdhani').valid, true);
  });

  it('calculates clamped journey progress accurately', () => {
    assert.deepEqual(calculateJourneyProgress(500, 1000), {
      percentage: 50,
      distanceCoveredKm: 500,
      distanceRemainingKm: 500,
    });

    assert.deepEqual(calculateJourneyProgress(1500, 1400), {
      percentage: 100,
      distanceCoveredKm: 1400,
      distanceRemainingKm: 0,
    });

    assert.deepEqual(calculateJourneyProgress(100, 0), {
      percentage: 0,
      distanceCoveredKm: 0,
      distanceRemainingKm: 0,
    });
  });

  it('formats delay labels cleanly', () => {
    assert.equal(formatDelayLabel(0), 'On Time');
    assert.equal(formatDelayLabel(25), '25 min late');
    assert.equal(formatDelayLabel(85), '1h 25m late');
    assert.equal(formatDelayLabel(-10), '10 min early');
  });
});
