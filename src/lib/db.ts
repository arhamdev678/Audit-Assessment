import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { env } from "@/lib/env";

/**
 * Neon's free plan suspends the database when idle; the first query after a pause waits a few
 * seconds for it to wake up. Prisma's default 2 s wait to start a transaction is too short for
 * that (error P2028 "Unable to start a transaction in the given time"), so allow for a cold start.
 */
const TRANSACTION_OPTIONS = { maxWait: 15_000, timeout: 20_000 } as const;

function createPrismaClient() {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
    log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    transactionOptions: TRANSACTION_OPTIONS,
  });
}

// Reuse one client across hot reloads in development; otherwise every file save
// would open a new connection pool and exhaust the database's connection limit.
const globalForPrisma = globalThis as unknown as {
  prisma?: ReturnType<typeof createPrismaClient>;
};

/** Only repositories (features/<name>/server/*.repository.ts) may import this. */
export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
