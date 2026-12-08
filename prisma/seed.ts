// Creates (or updates) the first ADMIN account from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD, and
// optionally a demo MEMBER from SEED_MEMBER_EMAIL / SEED_MEMBER_PASSWORD (to show role-based access).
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

/** Empty values in .env (KEY="") count as "not set". */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

const seedEnvSchema = z
  .object({
    DATABASE_URL: z.url(),
    SEED_ADMIN_EMAIL: z.email(),
    SEED_ADMIN_PASSWORD: z.string().min(12, "SEED_ADMIN_PASSWORD must be at least 12 characters"),
    SEED_ADMIN_NAME: z.string().min(1).default("NEXORA Admin"),
    SEED_MEMBER_EMAIL: optional(z.email()),
    SEED_MEMBER_PASSWORD: optional(
      z.string().min(12, "SEED_MEMBER_PASSWORD must be at least 12 characters"),
    ),
    SEED_MEMBER_NAME: optional(z.string().min(1)),
  })
  .refine((config) => !config.SEED_MEMBER_EMAIL || config.SEED_MEMBER_PASSWORD, {
    message: "SEED_MEMBER_PASSWORD is required when SEED_MEMBER_EMAIL is set",
    path: ["SEED_MEMBER_PASSWORD"],
  });

type SeedAccount = { email: string; password: string; name: string; role: "ADMIN" | "MEMBER" };

/** Upserts an active account and clears any lockout. Returns what was seeded (no secrets). */
async function upsertAccount(prisma: PrismaClient, account: SeedAccount) {
  const email = account.email.toLowerCase();
  const passwordHash = await bcrypt.hash(account.password, BCRYPT_COST);
  return prisma.user.upsert({
    where: { email },
    update: {
      passwordHash,
      role: account.role,
      isActive: true,
      failedLoginAttempts: 0,
      lockedUntil: null,
    },
    create: { email, name: account.name, passwordHash, role: account.role },
    select: { email: true, role: true },
  });
}

async function main() {
  const config = seedEnvSchema.parse(process.env);
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: config.DATABASE_URL }),
  });

  try {
    const admin = await upsertAccount(prisma, {
      email: config.SEED_ADMIN_EMAIL,
      password: config.SEED_ADMIN_PASSWORD,
      name: config.SEED_ADMIN_NAME,
      role: "ADMIN",
    });
    console.log(`Seeded ${admin.role} account: ${admin.email}`);

    if (config.SEED_MEMBER_EMAIL && config.SEED_MEMBER_PASSWORD) {
      const member = await upsertAccount(prisma, {
        email: config.SEED_MEMBER_EMAIL,
        password: config.SEED_MEMBER_PASSWORD,
        name: config.SEED_MEMBER_NAME ?? "NEXORA Member",
        role: "MEMBER",
      });
      console.log(`Seeded ${member.role} account: ${member.email}`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Seed failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
