import Redis from 'ioredis';

let redisClient: Redis | null = null;
let redisReady = false;

function buildRedisOptions(redisUrl: string) {
  const isTls = redisUrl.startsWith('rediss://');
  return {
    maxRetriesPerRequest: 2,
    enableReadyCheck: true,
    lazyConnect: true,
    connectTimeout: 2500,
    ...(isTls ? { tls: { rejectUnauthorized: true } } : {}),
  };
}

export function isRedisReady(): boolean {
  return redisReady && redisClient !== null;
}

export async function initRedis(): Promise<Redis | null> {
  const redisUrl = (process.env.REDIS_URL || '').trim();
  if (!redisUrl) {
    redisReady = false;
    return null;
  }

  try {
    if (!redisClient) {
      redisClient = new Redis(redisUrl, buildRedisOptions(redisUrl));
      redisClient.on('error', () => {
        redisReady = false;
      });
      redisClient.on('ready', () => {
        redisReady = true;
      });
      redisClient.on('close', () => {
        redisReady = false;
      });
    }
    await redisClient.connect();
    await redisClient.ping();
    redisReady = true;
    return redisClient;
  } catch {
    redisReady = false;
    if (redisClient) {
      redisClient.disconnect();
      redisClient = null;
    }
    console.warn('[redis] Redis unavailable — using in-memory fallback.');
    return null;
  }
}

export function createRedisDuplicate(): Redis | null {
  const redisUrl = (process.env.REDIS_URL || '').trim();
  if (!redisUrl || !isRedisReady()) return null;
  const dup = new Redis(redisUrl, buildRedisOptions(redisUrl));
  dup.on('error', () => {
    // Prevent unhandled rejection when Redis drops transiently
  });
  return dup;
}

export async function checkDistributedRateLimit(
  key: string,
  maxRequests: number,
  windowSec: number,
): Promise<boolean | null> {
  if (!redisReady || !redisClient) return null;
  try {
    const bucketKey = `rl:${key}`;
    const count = await redisClient.incr(bucketKey);
    if (count === 1) {
      await redisClient.expire(bucketKey, windowSec);
    }
    return count <= maxRequests;
  } catch {
    return null;
  }
}

export async function getRedisCooldownSec(key: string): Promise<number | null> {
  if (!redisReady || !redisClient) return null;
  try {
    const ttl = await redisClient.ttl(`cd:${key}`);
    return ttl > 0 ? ttl : 0;
  } catch {
    return null;
  }
}

export async function setRedisCooldown(key: string, seconds: number): Promise<boolean> {
  if (!redisReady || !redisClient) return false;
  try {
    await redisClient.set(`cd:${key}`, '1', 'EX', Math.max(1, Math.ceil(seconds)));
    return true;
  } catch {
    return false;
  }
}
