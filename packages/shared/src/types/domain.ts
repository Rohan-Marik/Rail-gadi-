export type RunningStatusCode =
  | 'ON_TIME'
  | 'DELAYED'
  | 'EARLY'
  | 'NOT_STARTED'
  | 'ARRIVED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'RESCHEDULED'
  | 'UNKNOWN';

export type PositionSource = 'PROVIDER' | 'STATION_DERIVED' | 'INTERPOLATED' | 'UNAVAILABLE';

export type TimeSourceType = 'ACTUAL' | 'ESTIMATED' | 'SCHEDULED';

export interface GeoJsonLineString {
  type: 'LineString';
  coordinates: [number, number][];
}

export interface TrainSearchResult {
  trainNumber: string;
  trainName: string;
  source: string;
  sourceCode: string;
  destination: string;
  destinationCode: string;
  runningDays?: string[];
  trainType?: string;
}

export interface Train {
  id: string;
  trainNumber: string;
  trainName: string;
  sourceStationCode: string;
  destinationStationCode: string;
  createdAt: string;
  updatedAt: string;
}

export interface Station {
  id?: string;
  stationCode: string;
  stationName: string;
  latitude: number;
  longitude: number;
  city?: string;
  state?: string;
}

export interface RouteStation {
  stationCode: string;
  stationName: string;
  sequence: number;
  latitude: number;
  longitude: number;
  distanceFromSourceKm: number;
  scheduledArrival?: string;
  scheduledDeparture?: string;
  actualArrival?: string;
  actualDeparture?: string;
  estimatedArrival?: string;
  estimatedDeparture?: string;
  arrivalType?: TimeSourceType;
  departureType?: TimeSourceType;
  delayMinutes?: number;
  platform?: string;
  haltMinutes?: number;
  status: 'COMPLETED' | 'CURRENT' | 'UPCOMING';
}

export interface TrainPosition {
  latitude: number;
  longitude: number;
  bearing?: number;
  source: PositionSource;
  isEstimated: boolean;
  label: string;
}

export interface TrainStatus {
  trainNumber: string;
  trainName: string;
  journeyDate: string;
  status: RunningStatusCode;
  statusMessage: string;
  currentStation?: RouteStation;
  nextStation?: RouteStation;
  position?: TrainPosition;
  delayMinutes: number;
  distanceCoveredKm: number;
  distanceRemainingKm: number;
  totalDistanceKm: number;
  progressPercentage: number;
  progressIsEstimated: boolean;
  providerName: string;
  lastUpdatedAt: string;
  retrievedAt: string;
  isStale?: boolean;
}

export interface TrainRoute {
  id: string;
  trainNumber: string;
  trainName: string;
  sourceStationCode: string;
  sourceStationName: string;
  destinationStationCode: string;
  destinationStationName: string;
  totalDistanceKm: number;
  scheduledDurationMinutes: number;
  geometry: GeoJsonLineString;
  geometryVerified: boolean;
  stations: RouteStation[];
  geometryVersion: number;
  providerName: string;
  retrievedAt: string;
}

export interface Weather {
  latitude: number;
  longitude: number;
  locationName?: string;
  temperature: number;
  feelsLike?: number;
  humidity: number;
  windSpeed: number;
  condition: string;
  conditionCode?: string;
  rainProbability?: number;
  isForecast: boolean;
  forecastTime: string;
  providerName: string;
  retrievedAt: string;
}

export interface ElevationSample {
  distanceKm: number;
  latitude: number;
  longitude: number;
  elevationMeters: number;
}

export interface ElevationProfile {
  routeId: string;
  highestElevationMeters: number;
  lowestElevationMeters: number;
  elevationVariationMeters: number;
  samples: ElevationSample[];
  disclaimer: string;
  providerName: string;
  retrievedAt: string;
}

export interface GeographicalFeature {
  id: string;
  osmId: string;
  name: string;
  category:
    | 'river'
    | 'lake'
    | 'mountain'
    | 'ghat'
    | 'bridge'
    | 'tunnel'
    | 'monument'
    | 'attraction'
    | 'city'
    | 'district';
  latitude: number;
  longitude: number;
  tags: Record<string, string>;
  distanceFromRouteKm: number;
  visibilityNote: string;
  description?: string;
}

export interface FavouriteTrain {
  id: string;
  trainNumber: string;
  trainName: string;
  source: string;
  destination: string;
  createdAt: string;
}

export interface RecentSearchItem {
  id: string;
  trainNumber: string;
  trainName: string;
  source: string;
  destination: string;
  searchedAt: string;
}

export interface ShareRecord {
  id: string;
  shareId: string;
  trainNumber: string;
  journeyDate: string;
  expiresAt?: string;
  createdAt: string;
}
