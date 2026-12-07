import { randomBytes, randomUUID } from 'node:crypto';
import { HttpStatus, Injectable } from '@nestjs/common';
import type { CreateShareRequest, SharedJourneyPayload, ShareRecord } from '@railgaadi/shared';
import { ApiDomainException } from '../../common/exceptions/api.exception.js';
import { DatabaseService } from '../../database/database.service.js';
import { TrainsService } from '../trains/trains.service.js';

@Injectable()
export class SharingService {
  constructor(
    private readonly db: DatabaseService,
    private readonly trainsService: TrainsService,
  ) {}

  async createShare(body: CreateShareRequest): Promise<ShareRecord> {
    const trainNumber = (body?.trainNumber ?? '').trim();
    const journeyDate = (body?.journeyDate ?? new Date().toISOString().slice(0, 10)).trim();

    if (!/^[0-9A-Za-z _/-]{1,20}$/.test(trainNumber)) {
      throw new ApiDomainException(
        'INVALID_REQUEST',
        'A valid RailRadar train identifier is required.',
        HttpStatus.BAD_REQUEST,
      );
    }

    // Verify train exists before creating a share link
    await this.trainsService.getRoute(trainNumber, journeyDate);

    const shareId = randomBytes(6).toString('base64url');
    const createdAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 72 * 3600 * 1000).toISOString();

    const record: ShareRecord = {
      id: randomUUID(),
      shareId,
      trainNumber,
      journeyDate,
      expiresAt,
      createdAt,
    };

    return this.db.saveShare(record);
  }

  async getSharedJourney(shareId: string): Promise<SharedJourneyPayload> {
    const record = await this.db.findShareById(shareId);
    if (!record) {
      throw new ApiDomainException(
        'SHARE_NOT_FOUND',
        'Shared journey link was not found or has expired.',
        HttpStatus.NOT_FOUND,
      );
    }

    if (record.expiresAt && new Date(record.expiresAt).getTime() < Date.now()) {
      throw new ApiDomainException(
        'SHARE_NOT_FOUND',
        'This shared journey link has expired.',
        HttpStatus.GONE,
      );
    }

    const [statusRes, routeRes] = await Promise.all([
      this.trainsService.getStatus(record.trainNumber, record.journeyDate),
      this.trainsService.getRoute(record.trainNumber, record.journeyDate),
    ]);

    return {
      share: record,
      status: statusRes.data,
      route: routeRes.data,
    };
  }
}
