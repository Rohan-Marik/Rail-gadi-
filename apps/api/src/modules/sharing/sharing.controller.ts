import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import type { ApiSuccessResponse, CreateShareRequest, SharedJourneyPayload, ShareRecord } from '@railgaadi/shared';
import { RateLimit } from '../../common/guards/rate-limit.guard.js';
import { SharingService } from './sharing.service.js';

@Controller('shares')
export class SharingController {
  constructor(private readonly sharingService: SharingService) {}

  @Post()
  @RateLimit(10, 60)
  async createShare(@Body() body: CreateShareRequest): Promise<ApiSuccessResponse<ShareRecord>> {
    const share = await this.sharingService.createShare(body);
    return {
      success: true,
      data: share,
      meta: {
        timestamp: new Date().toISOString(),
        cached: false,
      },
    };
  }

  @Get(':shareId')
  async getShare(@Param('shareId') shareId: string): Promise<ApiSuccessResponse<SharedJourneyPayload>> {
    const payload = await this.sharingService.getSharedJourney(shareId);
    return {
      success: true,
      data: payload,
      meta: {
        timestamp: new Date().toISOString(),
        cached: false,
      },
    };
  }
}
