import type { RunningStatusCode } from '../types/domain.js';

const MAX_SEARCH_LENGTH = 60;

/**
 * Normalizes a train search query by trimming, collapsing whitespace,
 * and stripping unsupported special characters while preserving alphanumeric,
 * spaces, and hyphens.
 */
export function normalizeSearchQuery(raw: string): string {
  return raw
    .replace(/[^\w\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_SEARCH_LENGTH);
}

export interface SearchValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

/**
 * Validates train search input according to PRD FR-001 rules.
 */
export function validateTrainSearchQuery(raw: string): SearchValidationResult {
  const normalized = normalizeSearchQuery(raw);
  if (!normalized) {
    return {
      valid: false,
      normalized: '',
      error: 'Please enter a train number or name.',
    };
  }

  if (normalized.length < 2) {
    return {
      valid: false,
      normalized,
      error: 'Enter at least 2 characters to search.',
    };
  }

  const digitsOnly = /^\d+$/.test(normalized);
  if (digitsOnly && normalized.length > 5) {
    return {
      valid: false,
      normalized,
      error: 'Indian railway train numbers are up to 5 digits.',
    };
  }

  return {
    valid: true,
    normalized,
  };
}

export interface JourneyProgressResult {
  percentage: number;
  distanceCoveredKm: number;
  distanceRemainingKm: number;
}

/**
 * Calculates journey completion percentage from covered and total route distances
 * per PRD FR-005: Progress = (Completed Route Distance / Total Route Distance) * 100.
 */
export function calculateJourneyProgress(
  distanceCoveredKm: number,
  totalDistanceKm: number,
): JourneyProgressResult {
  if (!Number.isFinite(totalDistanceKm) || totalDistanceKm <= 0) {
    return {
      percentage: 0,
      distanceCoveredKm: 0,
      distanceRemainingKm: 0,
    };
  }

  const clampedCovered = Math.max(0, Math.min(distanceCoveredKm, totalDistanceKm));
  const remaining = Math.max(0, Number((totalDistanceKm - clampedCovered).toFixed(1)));
  const percentage = Math.round((clampedCovered / totalDistanceKm) * 1000) / 10;

  return {
    percentage,
    distanceCoveredKm: Number(clampedCovered.toFixed(1)),
    distanceRemainingKm: remaining,
  };
}

/**
 * Formats delay in minutes into a human-readable string.
 */
export function formatDelayLabel(delayMinutes: number): string {
  if (delayMinutes === 0) {
    return 'On Time';
  }
  if (delayMinutes < 0) {
    const abs = Math.abs(delayMinutes);
    const hrs = Math.floor(abs / 60);
    const mins = abs % 60;
    return hrs > 0 ? `${hrs}h ${mins}m early` : `${mins} min early`;
  }
  const hrs = Math.floor(delayMinutes / 60);
  const mins = delayMinutes % 60;
  return hrs > 0 ? `${hrs}h ${mins}m late` : `${mins} min late`;
}

export interface StatusDisplayMeta {
  label: string;
  tone: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  iconName: 'check' | 'clock' | 'alert' | 'flag' | 'help';
}

/**
 * Maps internal running status codes to accessible non-color-only labels and tones.
 */
export function getStatusMeta(status: RunningStatusCode): StatusDisplayMeta {
  switch (status) {
    case 'ON_TIME':
      return { label: 'On Time', tone: 'success', iconName: 'check' };
    case 'EARLY':
      return { label: 'Early', tone: 'info', iconName: 'check' };
    case 'DELAYED':
      return { label: 'Delayed', tone: 'warning', iconName: 'clock' };
    case 'ARRIVED':
      return { label: 'Arrived', tone: 'success', iconName: 'flag' };
    case 'COMPLETED':
      return { label: 'Completed', tone: 'success', iconName: 'flag' };
    case 'NOT_STARTED':
      return { label: 'Not Started', tone: 'neutral', iconName: 'clock' };
    case 'CANCELLED':
      return { label: 'Cancelled', tone: 'danger', iconName: 'alert' };
    case 'RESCHEDULED':
      return { label: 'Rescheduled', tone: 'warning', iconName: 'alert' };
    case 'UNKNOWN':
    default:
      return { label: 'Unknown', tone: 'neutral', iconName: 'help' };
  }
}
