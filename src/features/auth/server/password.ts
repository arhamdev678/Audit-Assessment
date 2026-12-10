import "server-only";
import bcrypt from "bcryptjs";

/** bcrypt cost 12: slow enough to resist guessing, fast enough for one sign-in. */
export const BCRYPT_COST = 12;

/**
 * A real cost-12 hash of a random value nobody knows. Comparing against it when the email is
 * unknown makes that path take as long as a wrong password, so timing does not reveal accounts.
 */
export const DUMMY_PASSWORD_HASH = "$2b$12$RdF.17A8D2OOWyLNb4yoZOXTkWD3xDxEocgsVFQnF2iQV2zWp/liu";

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_COST);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
