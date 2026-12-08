import { describe, expect, it } from "vitest";
import {
  BCRYPT_COST,
  DUMMY_PASSWORD_HASH,
  hashPassword,
  verifyPassword,
} from "@/features/auth/server/password";

const BCRYPT_TEST_TIMEOUT_MS = 20_000;

describe("password hashing", () => {
  it(
    "hashes with bcrypt cost 12 and verifies only the right password",
    async () => {
      const hash = await hashPassword("correct horse battery staple");

      expect(hash).not.toContain("correct horse");
      expect(hash.startsWith(`$2b$${BCRYPT_COST}$`)).toBe(true);
      expect(await verifyPassword("correct horse battery staple", hash)).toBe(true);
      expect(await verifyPassword("wrong password", hash)).toBe(false);
    },
    BCRYPT_TEST_TIMEOUT_MS,
  );

  it(
    "uses a real cost-12 dummy hash so unknown emails cost the same time",
    async () => {
      expect(DUMMY_PASSWORD_HASH.startsWith(`$2b$${BCRYPT_COST}$`)).toBe(true);
      expect(await verifyPassword("anything", DUMMY_PASSWORD_HASH)).toBe(false);
    },
    BCRYPT_TEST_TIMEOUT_MS,
  );
});
