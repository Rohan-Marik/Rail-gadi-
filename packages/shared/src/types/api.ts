import type {
  ElevationProfile,
  GeographicalFeature,
  ShareRecord,
  Station,
  TrainRoute,
  TrainSearchResult,
  TrainStatus,
  Weather,
} from './domain.js';

export type ApiErrorCode =
  | 'INVALID_REQUEST'
  | 'TRAIN_NOT_FOUND'
  | 'TRAIN_NOT_RUNNING'
  | 'ROUTE_NOT_FOUND'
  | 'STATION_NOT_FOUND'
  | 'PROVIDER_TIMEOUT'
  | 'PROVIDER_UNAVAILABLE'
  | 'RATE_LIMITED'
  | 'CACHE_UNAVAILABLE'
  | 'SHARE_NOT_FOUND'
  | 'INTERNAL_ERROR';

export interface ApiMeta {
  timestamp: string;
  cached: boolean;
  provider?: string;
  stale?: boolean;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta: ApiMeta;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: ApiErrorCode;
    message: string;
    details?: Record<string, unknown>;
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export type SearchTrainsResponse = ApiSuccessResponse<TrainSearchResult[]>;
export type TrainStatusResponse = ApiSuccessResponse<TrainStatus>;
export type TrainRouteResponse = ApiSuccessResponse<TrainRoute>;
export type StationResponse = ApiSuccessResponse<Station>;
export type WeatherResponse = ApiSuccessResponse<Weather>;
export type ElevationResponse = ApiSuccessResponse<ElevationProfile>;
export type FeaturesResponse = ApiSuccessResponse<GeographicalFeature[]>;

export interface CreateShareRequest {
  trainNumber: string;
  journeyDate: string;
}

export interface SharedJourneyPayload {
  share: ShareRecord;
  status: TrainStatus;
  route: TrainRoute;
}
