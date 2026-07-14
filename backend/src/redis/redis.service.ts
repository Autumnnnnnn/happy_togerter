import { Inject, Injectable, Logger } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService {
  private readonly logger = new Logger(RedisService.name);
  private isConnected = true;

  constructor(@Inject('REDIS_CLIENT') private readonly redis: Redis) {
    this.redis.on('error', (err) => {
      this.logger.warn(`Redis connection error: ${err.message}`);
      this.isConnected = false;
    });
    this.redis.on('connect', () => {
      this.isConnected = true;
    });
  }

  async get(key: string): Promise<string | null> {
    if (!this.isConnected) {
      this.logger.warn(`Redis not connected, returning null for key: ${key}`);
      return null;
    }
    try {
      return await this.redis.get(key);
    } catch (err) {
      this.logger.error(`Redis get error: ${err.message}`, err.stack);
      return null;
    }
  }

  async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    if (!this.isConnected) {
      this.logger.warn(`Redis not connected, skipping set for key: ${key}`);
      return;
    }
    try {
      await this.redis.set(key, value, 'EX', ttlSeconds);
    } catch (err) {
      this.logger.error(`Redis set error: ${err.message}`, err.stack);
    }
  }

  async del(key: string): Promise<void> {
    if (!this.isConnected) {
      this.logger.warn(`Redis not connected, skipping del for key: ${key}`);
      return;
    }
    try {
      await this.redis.del(key);
    } catch (err) {
      this.logger.error(`Redis del error: ${err.message}`, err.stack);
    }
  }

  async exists(key: string): Promise<number> {
    if (!this.isConnected) {
      this.logger.warn(`Redis not connected, returning 0 for key: ${key}`);
      return 0;
    }
    try {
      return await this.redis.exists(key);
    } catch (err) {
      this.logger.error(`Redis exists error: ${err.message}`, err.stack);
      return 0;
    }
  }
}
