import type {
  ApiResponse,
  CreateShareRequest,
  SharedJourneyPayload,
  ShareRecord,
  TrainRoute,
  TrainSearchResult,
  TrainStatus,
  Weather,
} from '@railgaadi/shared';

export function resolveApiBase(configuredApiBase: string | undefined, isProduction: boolean): string {
  const normalizedApiBase = configuredApiBase?.replace(/\/$/, '');
  const isLocalApiBase = /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(?:\/|$)/i.test(
    normalizedApiBase ?? '',
  );

  return isProduction && (!normalizedApiBase || isLocalApiBase)
    ? '/api/v1'
    : normalizedApiBase || 'http://localhost:4000/api/v1';
}

const API_BASE = resolveApiBase(
  process.env.NEXT_PUBLIC_API_BASE_URL,
  process.env.NODE_ENV === 'production',
);

export class ApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<{ data: T; cached: boolean; stale?: boolean; provider?: string }> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const payload = (await res.json().catch(() => null)) as ApiResponse<T> | null;
  if (!res.ok || !payload || !payload.success) {
    const code = payload && !payload.success ? payload.error.code : 'PROVIDER_UNAVAILABLE';
    const message =
      payload && !payload.success
        ? payload.error.message
        : `Request failed with status ${res.status}`;
    throw new ApiClientError(code, message, res.status);
  }

  return {
    data: payload.data,
    cached: payload.meta.cached,
    stale: payload.meta.stale,
    provider: payload.meta.provider,
  };
}

export async function searchTrainsApi(query: string): Promise<TrainSearchResult[]> {
  const res = await requestJson<TrainSearchResult[]>(`/trains/search?q=${encodeURIComponent(query)}`);
  return res.data;
}

export async function getTrainStatusApi(trainNumber: string, date?: string): Promise<TrainStatus> {
  const qs = date ? `?date=${encodeURIComponent(date)}` : '';
  const res = await requestJson<TrainStatus>(`/trains/${encodeURIComponent(trainNumber)}/status${qs}`);
  return res.data;
}

export async function getTrainRouteApi(trainNumber: string, date?: string): Promise<TrainRoute> {
  const qs = date ? `?date=${encodeURIComponent(date)}` : '';
  const res = await requestJson<TrainRoute>(`/trains/${encodeURIComponent(trainNumber)}/route${qs}`);
  return res.data;
}

export async function getStationWeatherApi(
  stationCode: string,
  forecast = false,
): Promise<Weather> {
  const qs = forecast ? '?forecast=true' : '';
  const res = await requestJson<Weather>(`/weather/station/${encodeURIComponent(stationCode)}${qs}`);
  return res.data;
}

export async function createShareApi(body: CreateShareRequest): Promise<ShareRecord> {
  const res = await requestJson<ShareRecord>('/shares', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return res.data;
}

export async function getSharedJourneyApi(shareId: string): Promise<SharedJourneyPayload> {
  const res = await requestJson<SharedJourneyPayload>(`/shares/${encodeURIComponent(shareId)}`);
  return res.data;
}
