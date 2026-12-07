import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import {
  calculateJourneyProgress,
  formatDelayLabel,
  type RouteStation,
  type RunningStatusCode,
  type Station,
  type TrainRoute,
  type TrainSearchResult,
  type TrainStatus,
} from '@railgaadi/shared';
import { ApiDomainException } from '../../common/exceptions/api.exception.js';
import type { TrainProvider } from '../train-provider.interface.js';

type JsonRecord = Record<string, unknown>;

interface RailRadarResponse {
  data: unknown;
  meta?: unknown;
}

function asRecord(value: unknown): JsonRecord | undefined {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return undefined;
  return value as JsonRecord;
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function firstString(record: JsonRecord, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = asString(record[key]);
    if (value) return value;
  }
  return undefined;
}

function firstNumber(record: JsonRecord, ...keys: string[]): number | undefined {
  for (const key of keys) {
    const value = asNumber(record[key]);
    if (value !== undefined) return value;
  }
  return undefined;
}

function formatClock(value: unknown): string | undefined {
  const raw = asString(value);
  if (!raw) return undefined;
  const parsed = new Date(raw);
  if (raw.includes('T') && !Number.isNaN(parsed.getTime())) {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(parsed);
  }
  return raw;
}

function getTrainRecord(data: unknown): JsonRecord | undefined {
  return asRecord(asRecord(data)?.train);
}

function getRouteRecords(data: unknown): JsonRecord[] {
  const route = asRecord(data)?.route;
  return Array.isArray(route) ? route.map(asRecord).filter((item): item is JsonRecord => Boolean(item)) : [];
}

function getRouteStationParts(stop: JsonRecord): {
  station: JsonRecord;
  code?: string;
  name?: string;
  sequence?: number;
  latitude?: number;
  longitude?: number;
} {
  const station = asRecord(stop.station) ?? stop;
  return {
    station,
    code: firstString(stop, 'stationCode', 'code') ?? firstString(station, 'code', 'stationCode'),
    name: firstString(stop, 'stationName', 'name') ?? firstString(station, 'name', 'stationName'),
    sequence: firstNumber(stop, 'sequence', 'seq') ?? firstNumber(station, 'sequence'),
    latitude: firstNumber(stop, 'lat', 'latitude') ?? firstNumber(station, 'lat', 'latitude'),
    longitude: firstNumber(stop, 'lng', 'lon', 'longitude') ?? firstNumber(station, 'lng', 'lon', 'longitude'),
  };
}

function getStopStatus(
  stop: JsonRecord,
  sequence: number | undefined,
  stationCode: string | undefined,
  currentSequence: number | undefined,
  currentStationCode: string | undefined,
): RouteStation['status'] {
  if (
    (currentSequence !== undefined && sequence === currentSequence) ||
    (currentStationCode && stationCode === currentStationCode)
  ) {
    return 'CURRENT';
  }

  const state = firstString(stop, 'status', 'state')?.toLowerCase();
  if (state === 'departed' || state === 'passed' || state === 'completed') return 'COMPLETED';
  if (state === 'at-station' || state === 'arrived' || state === 'current') return 'CURRENT';
  return 'UPCOMING';
}

function mapRouteStations(
  stops: JsonRecord[],
  geometryStops: JsonRecord[] = [],
  currentLocation?: JsonRecord,
): RouteStation[] {
  const currentSequence = firstNumber(currentLocation ?? {}, 'sequence');
  const currentStationCode = firstString(currentLocation ?? {}, 'stationCode', 'code');
  const geometryByKey = new Map<string, JsonRecord>();

  for (const stop of geometryStops) {
    const parts = getRouteStationParts(stop);
    if (parts.code) geometryByKey.set(parts.code, stop);
    if (parts.sequence !== undefined) geometryByKey.set(String(parts.sequence), stop);
  }

  return stops.flatMap((stop, index) => {
    const parts = getRouteStationParts(stop);
    const geometryStop =
      (parts.code ? geometryByKey.get(parts.code) : undefined) ??
      (parts.sequence !== undefined ? geometryByKey.get(String(parts.sequence)) : undefined);
    const geometryParts = geometryStop ? getRouteStationParts(geometryStop) : undefined;
    const latitude = parts.latitude ?? geometryParts?.latitude;
    const longitude = parts.longitude ?? geometryParts?.longitude;
    if (!parts.code || !parts.name || latitude === undefined || longitude === undefined) return [];

    const scheduledArrival = formatClock(stop.scheduledArrival ?? stop.arrival);
    const scheduledDeparture = formatClock(stop.scheduledDeparture ?? stop.departure);
    const actualArrival = formatClock(stop.actualArrival ?? stop.actualArrivalTime);
    const actualDeparture = formatClock(stop.actualDeparture ?? stop.actualDepartureTime);
    const estimatedArrival = formatClock(
      stop.estimatedArrival ?? stop.expectedArrival ?? stop.expectedArrivalTime,
    );
    const estimatedDeparture = formatClock(
      stop.estimatedDeparture ?? stop.expectedDeparture ?? stop.expectedDepartureTime,
    );

    return [
      {
        stationCode: parts.code,
        stationName: parts.name,
        sequence: parts.sequence ?? index + 1,
        latitude,
        longitude,
        distanceFromSourceKm:
          firstNumber(stop, 'distanceFromOriginKm', 'distanceFromSourceKm', 'distance') ?? 0,
        scheduledArrival,
        scheduledDeparture,
        actualArrival,
        actualDeparture,
        estimatedArrival,
        estimatedDeparture,
        arrivalType: actualArrival ? 'ACTUAL' : estimatedArrival ? 'ESTIMATED' : 'SCHEDULED',
        departureType: actualDeparture ? 'ACTUAL' : estimatedDeparture ? 'ESTIMATED' : 'SCHEDULED',
        delayMinutes: firstNumber(stop, 'delayMinutes', 'delayArrivalMinutes'),
        platform: firstString(stop, 'platform'),
        haltMinutes: firstNumber(stop, 'haltMinutes'),
        status: getStopStatus(
          stop,
          parts.sequence,
          parts.code,
          currentSequence,
          currentStationCode,
        ),
      },
    ];
  });
}

function mapRunningStatus(value: unknown, delayMinutes: number): RunningStatusCode {
  const status = asString(value)?.toLowerCase().replace(/[_\s]+/g, '-') ?? '';
  if (status.includes('cancel')) return 'CANCELLED';
  if (status.includes('reschedul')) return 'RESCHEDULED';
  if (status.includes('not-start') || status.includes('upcoming')) return 'NOT_STARTED';
  if (status.includes('complete')) return 'COMPLETED';
  if (status.includes('arriv')) return 'ARRIVED';
  if (status.includes('run') || status.includes('halt') || status.includes('station')) {
    if (delayMinutes > 0) return 'DELAYED';
    if (delayMinutes < 0) return 'EARLY';
    return 'ON_TIME';
  }
  if (delayMinutes > 0) return 'DELAYED';
  if (delayMinutes < 0) return 'EARLY';
  return 'UNKNOWN';
}

function extractLineString(data: unknown): [number, number][] | undefined {
  const record = asRecord(data);
  const feature = asRecord(record?.geojson) ?? asRecord(record?.geometry) ?? asRecord(record?.routeGeometry);
  const geometry = feature?.type === 'Feature' ? asRecord(feature.geometry) : feature;
  const rawCoordinates = geometry?.coordinates;
  if (!Array.isArray(rawCoordinates)) return undefined;

  const coordinates = rawCoordinates.flatMap((pair): [number, number][] => {
    if (!Array.isArray(pair) || pair.length < 2) return [];
    const longitude = asNumber(pair[0]);
    const latitude = asNumber(pair[1]);
    return longitude === undefined || latitude === undefined ? [] : [[longitude, latitude]];
  });
  return coordinates.length >= 2 ? coordinates : undefined;
}

@Injectable()
export class RailRadarProvider implements TrainProvider {
  readonly name = 'RailRadar';
  private readonly logger = new Logger(RailRadarProvider.name);
  private readonly apiKey = process.env.RAILRADAR_API_KEY?.trim() ?? '';
  private readonly baseUrl = (
    process.env.RAILRADAR_BASE_URL?.trim() || 'https://api.railradar.in'
  ).replace(/\/+$/, '').replace(/\/v1$/i, '');
  private readonly liveCache = new Map<string, { expiresAt: number; data: JsonRecord }>();
  private readonly liveRequests = new Map<string, Promise<JsonRecord>>();

  private requireApiKey(): void {
    if (!this.apiKey) {
      throw new ApiDomainException(
        'PROVIDER_UNAVAILABLE',
        'RailRadar is not configured. Add RAILRADAR_API_KEY to the project root .env file.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }

  private async request<T>(path: string, retries = 2): Promise<RailRadarResponse & { data: T }> {
    this.requireApiKey();
    let lastError: unknown;

    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch(`${this.baseUrl}${path}`, {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            Accept: 'application/json',
          },
          signal: controller.signal,
        });
        const payload: unknown = await response.json().catch(() => undefined);
        clearTimeout(timer);

        const upstreamError = asRecord(asRecord(payload)?.error);
        if (!response.ok || asRecord(payload)?.success === false) {
          const upstreamCode = asString(upstreamError?.code);
          const upstreamMessage = asString(upstreamError?.message);

          if (upstreamCode === 'TRAIN_NOT_FOUND' || (response.status === 404 && path.includes('/trains/') && !path.includes('/route'))) {
            throw new ApiDomainException('TRAIN_NOT_FOUND', 'Train was not found by RailRadar.', HttpStatus.NOT_FOUND);
          }
          if (response.status === 404 && path.includes('/route')) {
            throw new ApiDomainException('ROUTE_NOT_FOUND', 'RailRadar route was not found.', HttpStatus.NOT_FOUND);
          }
          if (upstreamCode === 'STATION_NOT_FOUND') {
            throw new ApiDomainException('STATION_NOT_FOUND', 'Station was not found by RailRadar.', HttpStatus.NOT_FOUND);
          }
          if (upstreamCode === 'TRAIN_NOT_RUNNING') {
            throw new ApiDomainException(
              'TRAIN_NOT_RUNNING',
              upstreamMessage ?? 'This train is not scheduled to run on the selected date.',
              HttpStatus.UNPROCESSABLE_ENTITY,
            );
          }
          if (response.status === 429 || upstreamCode === 'TOO_MANY_REQUESTS') {
            throw new ApiDomainException(
              'RATE_LIMITED',
              'RailRadar request limit reached. Try again later.',
              HttpStatus.TOO_MANY_REQUESTS,
            );
          }
          if (response.status === 401 || response.status === 403) {
            throw new ApiDomainException(
              'PROVIDER_UNAVAILABLE',
              'RailRadar rejected the configured API key or subscription. Check your developer account.',
              HttpStatus.SERVICE_UNAVAILABLE,
            );
          }
          if (response.status >= 400 && response.status < 500) {
            throw new ApiDomainException(
              'INVALID_REQUEST',
              upstreamMessage ?? 'RailRadar rejected the request.',
              HttpStatus.BAD_REQUEST,
            );
          }
          throw new Error(`RailRadar returned HTTP ${response.status}`);
        }

        const envelope = asRecord(payload);
        if (!envelope || !('data' in envelope)) {
          throw new Error('RailRadar returned an invalid response envelope');
        }
        return { data: envelope.data as T, meta: envelope.meta };
      } catch (error) {
        clearTimeout(timer);
        if (error instanceof ApiDomainException) throw error;
        lastError = error;
        if (attempt < retries) {
          await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** attempt));
        }
      }
    }

    const reason = lastError instanceof Error ? lastError.message : 'network request failed';
    this.logger.warn(`RailRadar request failed: ${reason}`);
    throw new ApiDomainException(
      'PROVIDER_UNAVAILABLE',
      'RailRadar is temporarily unavailable. Please retry shortly.',
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }

  async searchTrains(query: string): Promise<TrainSearchResult[]> {
    const params = new URLSearchParams({ q: query, limit: '50' });
    const response = await this.request<unknown[]>(`/v1/lookup/search/trains?${params}`);
    if (!Array.isArray(response.data)) {
      throw new ApiDomainException(
        'PROVIDER_UNAVAILABLE',
        'RailRadar returned an invalid train search response.',
        HttpStatus.BAD_GATEWAY,
      );
    }

    return response.data.flatMap((item): TrainSearchResult[] => {
      const train = asRecord(item);
      if (!train) return [];
      const trainNumber = firstString(train, 'number', 'trainNumber');
      const trainName = firstString(train, 'name', 'trainName');
      if (!trainNumber || !trainName) return [];
      const runDays = Array.isArray(train.runDays)
        ? train.runDays.flatMap((day) => {
            const value = asString(day);
            return value ? [value.charAt(0).toUpperCase() + value.slice(1).toLowerCase()] : [];
          })
        : undefined;

      return [
        {
          trainNumber,
          trainName,
          source: firstString(train, 'sourceName', 'source') ?? 'Unknown',
          sourceCode: firstString(train, 'source', 'sourceCode') ?? '',
          destination: firstString(train, 'destName', 'destination', 'destinationName') ?? 'Unknown',
          destinationCode: firstString(train, 'dest', 'destinationCode') ?? '',
          runningDays: runDays,
          trainType: firstString(train, 'type', 'trainType'),
        },
      ];
    });
  }

  private async getLiveData(trainNumber: string, journeyDate: string): Promise<JsonRecord> {
    const cacheKey = `${trainNumber}:${journeyDate}`;
    const cached = this.liveCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) return cached.data;

    const inflight = this.liveRequests.get(cacheKey);
    if (inflight) return inflight;

    const params = new URLSearchParams({
      date: journeyDate,
      geometry: 'true',
      format: 'geojson',
      includeCoordinates: 'true',
    });
    const request = this.request<unknown>(
      `/v1/trains/${encodeURIComponent(trainNumber)}/live?${params}`,
    ).then((response) => {
      const data = asRecord(response.data);
      if (!data) {
        throw new ApiDomainException(
          'PROVIDER_UNAVAILABLE',
          'RailRadar returned an invalid live status response.',
          HttpStatus.BAD_GATEWAY,
        );
      }
      this.liveCache.set(cacheKey, {
        data: { ...data, _railRadarMeta: response.meta },
        expiresAt: Date.now() + 15_000,
      });
      while (this.liveCache.size > 50) {
        const oldestKey = this.liveCache.keys().next().value;
        if (oldestKey) this.liveCache.delete(oldestKey);
        else break;
      }
      return data;
    }).finally(() => {
      this.liveRequests.delete(cacheKey);
    });

    this.liveRequests.set(cacheKey, request);
    return request;
  }

  async getRunningStatus(trainNumber: string, journeyDate: string): Promise<TrainStatus> {
    const data = await this.getLiveData(trainNumber, journeyDate);
    const train = getTrainRecord(data) ?? {};
    const currentLocation = asRecord(data.currentLocation) ?? asRecord(data.position);
    const routeStops = getRouteRecords(data);
    const geometryStops = Array.isArray(asRecord(data.geometry)?.stops)
      ? (asRecord(data.geometry)?.stops as unknown[]).map(asRecord).filter((item): item is JsonRecord => Boolean(item))
      : [];
    const stations = mapRouteStations(routeStops, geometryStops, currentLocation);
    const currentSequence = firstNumber(currentLocation ?? {}, 'sequence');
    const currentCode = firstString(currentLocation ?? {}, 'stationCode', 'code');
    const currentStation =
      stations.find(
        (station) =>
          (currentCode && station.stationCode === currentCode) ||
          (currentSequence !== undefined && station.sequence === currentSequence),
      ) ?? stations.find((station) => station.status === 'CURRENT');
    const previousHalt = asRecord(data.previousHalt);
    const nextHalt = asRecord(data.nextHalt);
    const nextCode = firstString(nextHalt ?? {}, 'stationCode', 'code');
    const nextSequence = firstNumber(nextHalt ?? {}, 'sequence');
    const nextStation =
      stations.find(
        (station) =>
          (nextCode && station.stationCode === nextCode) ||
          (nextSequence !== undefined && station.sequence === nextSequence),
      ) ??
      (currentStation
        ? stations.find((station) => station.sequence > currentStation.sequence)
        : undefined);

    const delayMinutes = firstNumber(data, 'delayMinutes') ?? 0;
    const totalDistanceKm = firstNumber(train, 'distance', 'totalDistanceKm') ?? 0;
    const distanceCoveredKm =
      firstNumber(currentLocation ?? {}, 'distanceFromOriginKm', 'distanceCoveredKm') ??
      (currentStation ? currentStation.distanceFromSourceKm : undefined) ??
      (previousHalt ? firstNumber(previousHalt, 'distanceFromOriginKm', 'distance') : undefined) ??
      0;
    const progress = calculateJourneyProgress(distanceCoveredKm, totalDistanceKm);
    const rawStatus = firstString(data, 'status');
    const status = mapRunningStatus(rawStatus, delayMinutes);
    const retrievedAt =
      firstString(asRecord(data._railRadarMeta) ?? {}, 'timestamp') ??
      new Date().toISOString();
    const lastUpdatedAt = firstString(data, 'lastUpdatedAt') ?? retrievedAt;

    const directPosition =
      asRecord(currentLocation?.position) ??
      asRecord(currentLocation?.coordinates) ??
      currentLocation;
    let latitude = firstNumber(directPosition ?? {}, 'latitude', 'lat');
    let longitude = firstNumber(directPosition ?? {}, 'longitude', 'lng', 'lon');
    const coordinates = currentLocation?.coordinates;
    if (
      (latitude === undefined || longitude === undefined) &&
      Array.isArray(coordinates) &&
      coordinates.length >= 2
    ) {
      longitude = asNumber(coordinates[0]);
      latitude = asNumber(coordinates[1]);
    }

    let position: TrainStatus['position'];
    if (latitude !== undefined && longitude !== undefined) {
      position = {
        latitude,
        longitude,
        bearing: firstNumber(currentLocation ?? {}, 'bearingDegrees', 'bearing'),
        source: 'PROVIDER',
        isEstimated: data.isLive !== true,
        label: data.isLive === true ? 'RailRadar live position' : 'RailRadar-reported position',
      };
    } else if (currentLocation?.status === 'at-station' && currentStation) {
      position = {
        latitude: currentStation.latitude,
        longitude: currentStation.longitude,
        source: 'STATION_DERIVED',
        isEstimated: true,
        label: 'Train reported at this station',
      };
    }

    return {
      trainNumber: firstString(data, 'trainNumber') ?? trainNumber,
      trainName: firstString(data, 'trainName') ?? firstString(train, 'name') ?? `Train ${trainNumber}`,
      journeyDate: firstString(data, 'startDate', 'journeyDate') ?? journeyDate,
      status,
      statusMessage: formatDelayLabel(delayMinutes),
      currentStation,
      nextStation,
      position,
      delayMinutes,
      distanceCoveredKm: progress.distanceCoveredKm,
      distanceRemainingKm: progress.distanceRemainingKm,
      totalDistanceKm,
      progressPercentage: progress.percentage,
      progressIsEstimated:
        firstNumber(currentLocation ?? {}, 'distanceFromOriginKm', 'distanceCoveredKm') === undefined,
      providerName: this.name,
      lastUpdatedAt,
      retrievedAt,
      isStale: false,
    };
  }

  async getRoute(trainNumber: string, _journeyDate: string): Promise<TrainRoute> {
    const scheduleResponse = await this.request<unknown>(
      `/v1/trains/${encodeURIComponent(trainNumber)}`,
    );
    const schedule = asRecord(scheduleResponse.data);
    if (!schedule) {
      throw new ApiDomainException(
        'PROVIDER_UNAVAILABLE',
        'RailRadar returned an invalid train schedule response.',
        HttpStatus.BAD_GATEWAY,
      );
    }
    const train = asRecord(schedule.train) ?? schedule;
    const routeStops = Array.isArray(schedule.route)
      ? schedule.route.map(asRecord).filter((item): item is JsonRecord => Boolean(item))
      : [];
    const params = new URLSearchParams({ format: 'geojson', stops: 'true' });
    const geometryResponse = await this.request<unknown>(
      `/v1/trains/${encodeURIComponent(trainNumber)}/route?${params}`,
    );
    const geometryData = asRecord(geometryResponse.data);
    const geometry = extractLineString(geometryData);
    if (!geometry) {
      throw new ApiDomainException(
        'ROUTE_NOT_FOUND',
        'RailRadar did not provide route geometry for this train.',
        HttpStatus.NOT_FOUND,
      );
    }

    const geometryStops = Array.isArray(geometryData?.stops)
      ? geometryData.stops.map(asRecord).filter((item): item is JsonRecord => Boolean(item))
      : [];
    const stations = mapRouteStations(routeStops, geometryStops);
    if (!stations.length) {
      throw new ApiDomainException(
        'ROUTE_NOT_FOUND',
        'RailRadar did not provide usable station coordinates for this route.',
        HttpStatus.NOT_FOUND,
      );
    }

    const source = asRecord(train.source);
    const destination = asRecord(train.destination);
    const first = stations[0];
    const last = stations[stations.length - 1];
    const totalDistanceKm =
      firstNumber(train, 'distance', 'totalDistanceKm') ??
      last.distanceFromSourceKm;

    return {
      id: `railradar-${trainNumber}`,
      trainNumber,
      trainName: firstString(train, 'name', 'trainName') ?? `Train ${trainNumber}`,
      sourceStationCode: firstString(source ?? {}, 'code') ?? first.stationCode,
      sourceStationName: firstString(source ?? {}, 'name') ?? first.stationName,
      destinationStationCode: firstString(destination ?? {}, 'code') ?? last.stationCode,
      destinationStationName: firstString(destination ?? {}, 'name') ?? last.stationName,
      totalDistanceKm,
      scheduledDurationMinutes: firstNumber(train, 'duration', 'scheduledDurationMinutes') ?? 0,
      geometry: {
        type: 'LineString',
        coordinates: geometry,
      },
      geometryVerified: true,
      stations,
      geometryVersion: 1,
      providerName: this.name,
      retrievedAt:
        firstString(asRecord(geometryResponse.meta) ?? {}, 'timestamp') ??
        new Date().toISOString(),
    };
  }

  async getStation(stationCode: string): Promise<Station | null> {
    const query = new URLSearchParams({ q: stationCode, limit: '10' });
    const response = await this.request<unknown[]>(`/v1/lookup/search/stations?${query}`);
    if (!Array.isArray(response.data)) {
      throw new ApiDomainException(
        'PROVIDER_UNAVAILABLE',
        'RailRadar returned an invalid station lookup response.',
        HttpStatus.BAD_GATEWAY,
      );
    }

    const match = response.data
      .map(asRecord)
      .find((station) => firstString(station ?? {}, 'code')?.toUpperCase() === stationCode.toUpperCase());
    if (!match) return null;

    const latitude = firstNumber(match, 'lat', 'latitude');
    const longitude = firstNumber(match, 'lng', 'lon', 'longitude');
    const code = firstString(match, 'code');
    const name = firstString(match, 'name');
    if (!code || !name || latitude === undefined || longitude === undefined) {
      throw new ApiDomainException(
        'PROVIDER_UNAVAILABLE',
        'RailRadar returned incomplete station coordinates.',
        HttpStatus.BAD_GATEWAY,
      );
    }

    return {
      stationCode: code,
      stationName: name,
      latitude,
      longitude,
      city: firstString(match, 'city'),
    };
  }
}
