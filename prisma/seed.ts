// Creates (or updates) the first ADMIN account from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD.
// Run with `npm run db:seed`. Safe to run more than once.
//
// It deliberately seeds NO audits: audit scores must come from real PageSpeed runs, never
// from invented data. Create demo audits by using the app against public test sites.
//
// This is a standalone Node script (not part of Next.js), so it builds its own client and
// reads process.env directly instead of importing the server-only `src/lib/env.ts`.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { PrismaClient } from "../src/generated/prisma/client";

const BCRYPT_COST = 12;

const seedEnvSchema = z.object({
  DATABASE_URL: z.url(),
  SEED_ADMIN_EMAIL: z.email(),
  SEED_ADMIN_PASSWORD: z.string().min(12, "SEED_ADMIN_PASSWORD must be at least 12 characters"),
  SEED_ADMIN_NAME: z.string().min(1).default("NEXORA Admin"),
});

async function main() {
  const config = seedEnvSchema.parse(process.env);
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: config.DATABASE_URL }),
  });

  try {
    const email = config.SEED_ADMIN_EMAIL.toLowerCase();
    const passwordHash = await bcrypt.hash(config.SEED_ADMIN_PASSWORD, BCRYPT_COST);

    const admin = await prisma.user.upsert({
      where: { email },
      update: {
        passwordHash,
        role: "ADMIN",
        isActive: true,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
      create: { email, name: config.SEED_ADMIN_NAME, passwordHash, role: "ADMIN" },
      select: { id: true, email: true, role: true },
    });

    console.log(`Seeded ${admin.role} account: ${admin.email}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Seed failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
