import { PrismaPg } from '@prisma/adapter-pg';

import { requireEnv } from '@/constants/env';
import { PrismaClient } from '@/generated/prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const createPrismaClient = () =>
  new PrismaClient({ adapter: new PrismaPg({ connectionString: requireEnv('DATABASE_URL') }) });

const getClient = () => {
  // Reuse the client across hot reloads so dev does not exhaust the connection pool.
  globalForPrisma.prisma ??= createPrismaClient();

  return globalForPrisma.prisma;
};

/** Lazy Prisma client: connecting is deferred to the first query, so importing this never needs `DATABASE_URL`. */
export const prisma = new Proxy({} as PrismaClient, {
  get: (_target, property) => Reflect.get(getClient(), property),
});
