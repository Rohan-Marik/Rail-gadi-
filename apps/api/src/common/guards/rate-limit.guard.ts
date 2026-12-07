import { CanActivate, ExecutionContext, HttpStatus, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ApiDomainException } from '../exceptions/api.exception.js';

export const RATE_LIMIT_KEY = 'railgaadi:rateLimit';

export interface RateLimitConfig {
  maxRequests: number;
  windowSeconds: number;
}

export const RateLimit = (maxRequests: number, windowSeconds = 60) =>
  SetMetadata(RATE_LIMIT_KEY, { maxRequests, windowSeconds } satisfies RateLimitConfig);

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, { count: number; resetAt: number }>();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const config = this.reflector.getAllAndOverride<RateLimitConfig | undefined>(RATE_LIMIT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!config) {
      return true;
    }

    const req = context.switchToHttp().getRequest<Request>();
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();

    const current = this.buckets.get(key);
    if (!current || now >= current.resetAt) {
      this.buckets.set(key, {
        count: 1,
        resetAt: now + config.windowSeconds * 1000,
      });
      return true;
    }

    if (current.count >= config.maxRequests) {
      throw new ApiDomainException(
        'RATE_LIMITED',
        'Too many requests. Please wait a moment before trying again.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    current.count += 1;
    return true;
  }
}
