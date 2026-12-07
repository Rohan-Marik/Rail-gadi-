import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Pool } from 'pg';
import type { ShareRecord } from '@railgaadi/shared';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private pool: Pool | null = null;
  private connected = false;

  // In-memory fallback store when Postgres is not running locally
  private readonly memoryShares = new Map<string, ShareRecord>();

  async onModuleInit(): Promise<void> {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      this.logger.log('DATABASE_URL not configured — using in-memory persistence fallback');
      return;
    }

    try {
      const pool = new Pool({
        connectionString: databaseUrl,
        connectionTimeoutMillis: 1500,
        max: 10,
      });
      await pool.query('SELECT 1');
      this.pool = pool;
      this.connected = true;
      this.logger.log('Connected to PostgreSQL');
    } catch {
      this.logger.warn('PostgreSQL unreachable — continuing with in-memory persistence fallback');
      this.pool = null;
      this.connected = false;
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.pool) {
      await this.pool.end().catch(() => undefined);
    }
  }

  isPostgresConnected(): boolean {
    return this.connected;
  }

  async saveShare(record: ShareRecord): Promise<ShareRecord> {
    this.memoryShares.set(record.shareId, record);

    if (this.pool && this.connected) {
      try {
        await this.pool.query(
          `INSERT INTO shared_journeys (id, share_id, train_number, journey_date, expires_at, created_at)
           VALUES ($1, $2, $3, $4::date, $5::timestamptz, $6::timestamptz)
           ON CONFLICT (share_id) DO NOTHING`,
          [
            record.id,
            record.shareId,
            record.trainNumber,
            record.journeyDate,
            record.expiresAt ?? null,
            record.createdAt,
          ],
        );
      } catch (err) {
        this.logger.warn(`Failed writing share to Postgres, kept in memory: ${(err as Error).message}`);
      }
    }

    return record;
  }

  async findShareById(shareId: string): Promise<ShareRecord | null> {
    const mem = this.memoryShares.get(shareId);
    if (mem) {
      return mem;
    }

    if (this.pool && this.connected) {
      try {
        const res = await this.pool.query<{
          id: string;
          share_id: string;
          train_number: string;
          journey_date: Date | string;
          expires_at: Date | null;
          created_at: Date;
        }>(
          `SELECT id, share_id, train_number, journey_date::text, expires_at, created_at
           FROM shared_journeys
           WHERE share_id = $1
           LIMIT 1`,
          [shareId],
        );

        const row = res.rows[0];
        if (!row) {
          return null;
        }

        return {
          id: row.id,
          shareId: row.share_id,
          trainNumber: row.train_number,
          journeyDate: String(row.journey_date).slice(0, 10),
          expiresAt: row.expires_at ? row.expires_at.toISOString() : undefined,
          createdAt: row.created_at.toISOString(),
        };
      } catch (err) {
        this.logger.warn(`Failed reading share from Postgres: ${(err as Error).message}`);
      }
    }

    return null;
  }
}
