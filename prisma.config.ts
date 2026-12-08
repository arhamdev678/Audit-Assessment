import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // CLI only (migrate, studio). Uses the direct (non-pooled) connection because migrations
    // need session features that a connection pooler does not support. The app itself connects
    // through the pooled DATABASE_URL via @prisma/adapter-pg (src/lib/db.ts).
    url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"],
  },
});
