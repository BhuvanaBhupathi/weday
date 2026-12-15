import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { env } from './env';
import { logger } from '../utils/logger';

declare global {
  var __prismaClient: PrismaClient | undefined;
}

export const prisma: PrismaClient =
  globalThis.__prismaClient ??
  new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (env.NODE_ENV !== 'production') {
  globalThis.__prismaClient = prisma;
}

export function createSessionPool(): Pool {
  return new Pool({
    connectionString: env.DATABASE_URL,
    ssl:
      env.NODE_ENV === 'production' && !env.DATABASE_URL.includes('localhost')
        ? { rejectUnauthorized: false }
        : undefined,
  });
}

export async function connectDatabase(): Promise<void> {
  await prisma.$connect();
  logger.info('PostgreSQL database connected via Prisma');
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
  logger.info('PostgreSQL database disconnected');
}

export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}
