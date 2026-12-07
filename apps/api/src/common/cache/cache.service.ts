import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Redis } from 'ioredis';

interface MemoryCacheEntry {
  value: string;
  expiresAt: number;
  staleUntil: number;
}

export interface CacheGetResult<T> {
  data: T;
  cached: boolean;
  stale: boolean;
}

@Injectable()
export class CacheService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private redis: Redis | null = null;
  private redisReady = false;
  private readonly memory = new Map<string, MemoryCacheEntry>();
  private readonly inflight = new Map<string, Promise<unknown>>();

  async onModuleInit(): Promise<void> {
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) {
      this.logger.log('REDIS_URL not configured — using in-memory TTL cache fallback');
      return;
    }

    try {
      const client = new Redis(redisUrl, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        connectTimeout: 1500,
        retryStrategy: () => null,
      });

      client.on('error', () => {
        this.redisReady = false;
      });

      await client.connect();
      await client.ping();
      this.redis = client;
      this.redisReady = true;
      this.logger.log('Connected to Redis cache');
    } catch {
      this.logger.warn('Redis unreachable — continuing with in-memory TTL cache fallback');
      this.redisReady = false;
      this.redis = null;
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.redis) {
      await this.redis.quit().catch(() => undefined);
    }
  }

  isRedisConnected(): boolean {
    return this.redisReady;
  }

  async get<T>(key: string, allowStale = false): Promise<{ value: T; stale: boolean } | null> {
    const now = Date.now();

    if (this.redis && this.redisReady) {
      try {
        const raw = await this.redis.get(key);
        if (raw) {
          return { value: JSON.parse(raw) as T, stale: false };
        }
      } catch {
        this.redisReady = false;
      }
    }

    const mem = this.memory.get(key);
    if (!mem) {
      return null;
    }

    if (now <= mem.expiresAt) {
      return { value: JSON.parse(mem.value) as T, stale: false };
    }

    if (allowStale && now <= mem.staleUntil) {
      return { value: JSON.parse(mem.value) as T, stale: true };
    }

    if (now > mem.staleUntil) {
      this.memory.delete(key);
    }

    return null;
  }

  async set<T>(key: string, value: T, ttlSeconds: number, staleTtlSeconds = ttlSeconds * 4): Promise<void> {
    const serialized = JSON.stringify(value);
    const now = Date.now();

    // Always keep in memory as fast L1 + stale fallback
    this.memory.set(key, {
      value: serialized,
      expiresAt: now + ttlSeconds * 1000,
      staleUntil: now + Math.max(staleTtlSeconds, ttlSeconds) * 1000,
    });

    if (this.redis && this.redisReady) {
      try {
        await this.redis.set(key, serialized, 'EX', ttlSeconds);
      } catch {
        this.redisReady = false;
      }
    }
  }

  /**
   * Deduplicates concurrent cache misses for the same key and supports stale fallback
   * if the upstream fetcher fails.
   */
  async getOrSet<T>(
    key: string,
    ttlSeconds: number,
    fetcher: () => Promise<T>,
    options?: { allowStaleOnError?: boolean; staleTtlSeconds?: number },
  ): Promise<CacheGetResult<T>> {
    const hit = await this.get<T>(key, false);
    if (hit) {
      return { data: hit.value, cached: true, stale: false };
    }

    const existingPromise = this.inflight.get(key) as Promise<CacheGetResult<T>> | undefined;
    if (existingPromise) {
      return existingPromise;
    }

    const run = (async (): Promise<CacheGetResult<T>> => {
      try {
        const fresh = await fetcher();
        await this.set(key, fresh, ttlSeconds, options?.staleTtlSeconds ?? ttlSeconds * 5);
        return { data: fresh, cached: false, stale: false };
      } catch (err) {
        if (options?.allowStaleOnError) {
          const staleHit = await this.get<T>(key, true);
          if (staleHit) {
            return { data: staleHit.value, cached: true, stale: true };
          }
        }
        throw err;
      } finally {
        this.inflight.delete(key);
      }
    })();

    this.inflight.set(key, run);
    return run;
  }
}
