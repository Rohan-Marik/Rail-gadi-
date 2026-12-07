import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import {
  validateTrainSearchQuery,
  type ApiSuccessResponse,
  type TrainRoute,
  type TrainSearchResult,
  type TrainStatus,
} from '@railgaadi/shared';
import { CacheService } from '../../common/cache/cache.service.js';
import { ApiDomainException } from '../../common/exceptions/api.exception.js';
import { TRAIN_PROVIDER_TOKEN, type TrainProvider } from '../../providers/train-provider.interface.js';

function getTodayIsoDate(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

function validateDate(rawDate?: string): string {
  if (!rawDate) return getTodayIsoDate();
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
    ? new Date(`${rawDate}T00:00:00Z`)
    : undefined;
  if (
    !parsedDate ||
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== rawDate
  ) {
    throw new ApiDomainException(
      'INVALID_REQUEST',
      'Journey date must use YYYY-MM-DD format.',
      HttpStatus.BAD_REQUEST,
    );
  }
  return rawDate;
}

@Injectable()
export class TrainsService {
  constructor(
    @Inject(TRAIN_PROVIDER_TOKEN) private readonly trainProvider: TrainProvider,
    private readonly cache: CacheService,
  ) {}

  async searchTrains(rawQuery: string): Promise<ApiSuccessResponse<TrainSearchResult[]>> {
    const validation = validateTrainSearchQuery(rawQuery ?? '');
    if (!validation.valid) {
      throw new ApiDomainException(
        'INVALID_REQUEST',
        validation.error ?? 'Invalid search query.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const cacheKey = `railradar:v2:trains:search:${validation.normalized.toLowerCase()}`;
    const result = await this.cache.getOrSet(
      cacheKey,
      300,
      () => this.trainProvider.searchTrains(validation.normalized),
    );

    return {
      success: true,
      data: result.data,
      meta: {
        timestamp: new Date().toISOString(),
        cached: result.cached,
        stale: result.stale,
        provider: this.trainProvider.name,
      },
    };
  }

  async getStatus(
    trainNumber: string,
    rawDate?: string,
  ): Promise<ApiSuccessResponse<TrainStatus>> {
    const normalizedTrain = (trainNumber ?? '').trim();
    if (!/^[0-9A-Za-z _/-]{1,20}$/.test(normalizedTrain)) {
      throw new ApiDomainException(
        'INVALID_REQUEST',
        'Train identifier must contain 1 to 20 letters, digits, spaces, hyphens, underscores, or slashes.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const journeyDate = validateDate(rawDate);
    const cacheKey = `railradar:v2:trains:status:${normalizedTrain}:${journeyDate}`;

    const result = await this.cache.getOrSet(
      cacheKey,
      20, // 20 seconds per PRD 7.2
      () => this.trainProvider.getRunningStatus(normalizedTrain, journeyDate),
    );

    return {
      success: true,
      data: {
        ...result.data,
        isStale: result.stale,
      },
      meta: {
        timestamp: new Date().toISOString(),
        cached: result.cached,
        stale: result.stale,
        provider: result.data.providerName,
      },
    };
  }

  async getRoute(
    trainNumber: string,
    rawDate?: string,
  ): Promise<ApiSuccessResponse<TrainRoute>> {
    const normalizedTrain = (trainNumber ?? '').trim();
    if (!/^[0-9A-Za-z _/-]{1,20}$/.test(normalizedTrain)) {
      throw new ApiDomainException(
        'INVALID_REQUEST',
        'Train identifier must contain 1 to 20 letters, digits, spaces, hyphens, underscores, or slashes.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const journeyDate = validateDate(rawDate);
    const cacheKey = `railradar:v2:trains:route:${normalizedTrain}`;

    const result = await this.cache.getOrSet(
      cacheKey,
      43200,
      () => this.trainProvider.getRoute(normalizedTrain, journeyDate),
    );

    return {
      success: true,
      data: result.data,
      meta: {
        timestamp: new Date().toISOString(),
        cached: result.cached,
        stale: result.stale,
        provider: result.data.providerName,
      },
    };
  }
}
