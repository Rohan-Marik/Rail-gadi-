import type { Station, TrainRoute, TrainSearchResult, TrainStatus } from '@railgaadi/shared';

export interface TrainProvider {
  readonly name: string;
  searchTrains(query: string): Promise<TrainSearchResult[]>;
  getRunningStatus(trainNumber: string, journeyDate: string): Promise<TrainStatus>;
  getRoute(trainNumber: string, journeyDate: string): Promise<TrainRoute>;
  getStation(stationCode: string): Promise<Station | null>;
}

export const TRAIN_PROVIDER_TOKEN = Symbol('TRAIN_PROVIDER_TOKEN');
