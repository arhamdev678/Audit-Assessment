import { SignJWT } from "jose";
import { describe, expect, it } from "vitest";
import { SESSION } from "@/config/limits";
import {
  signSessionToken,
  toSecretKey,
  verifySessionToken,
} from "@/features/auth/server/session-token";

const KEY = toSecretKey("test-secret-that-is-at-least-32-characters-long");
const OTHER_KEY = toSecretKey("another-secret-that-is-at-least-32-characters");
const CLAIMS = { userId: "user_123", role: "MEMBER" } as const;

describe("session tokens", () => {
  it("round-trips the user id and role of a valid token", async () => {
    const token = await signSessionToken(CLAIMS, KEY);

    const claims = await verifySessionToken(token, KEY);

    expect(claims).toEqual(CLAIMS);
  });

  it("keeps name and email out of the token", async () => {
    const token = await signSessionToken(CLAIMS, KEY);

    const payload = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString());

    expect(Object.keys(payload).sort()).toEqual(["exp", "iat", "role", "sub"]);
  });

  it("rejects a token signed with a different secret", async () => {
    const token = await signSessionToken(CLAIMS, OTHER_KEY);

    expect(await verifySessionToken(token, KEY)).toBeNull();
  });

  it("rejects a token whose payload was tampered with", async () => {
    const token = await signSessionToken(CLAIMS, KEY);
    const [header, , signature] = token.split(".");
    const forgedPayload = Buffer.from(
      JSON.stringify({ sub: "user_123", role: "ADMIN", exp: 9_999_999_999 }),
    ).toString("base64url");

    const claims = await verifySessionToken(`${header}.${forgedPayload}.${signature}`, KEY);

    expect(claims).toBeNull();
  });

  it("rejects a token after the 8-hour session has expired", async () => {
    const issuedAt = new Date("2026-12-09T08:00:00Z");
    const token = await signSessionToken(CLAIMS, KEY, issuedAt);
    const justAfterExpiry = new Date(issuedAt.getTime() + (SESSION.maxAgeSeconds + 1) * 1000);

    expect(await verifySessionToken(token, KEY, justAfterExpiry)).toBeNull();
  });

  it("accepts a token shortly before it expires", async () => {
    const issuedAt = new Date("2026-12-09T08:00:00Z");
    const token = await signSessionToken(CLAIMS, KEY, issuedAt);
    const beforeExpiry = new Date(issuedAt.getTime() + (SESSION.maxAgeSeconds - 60) * 1000);

    expect(await verifySessionToken(token, KEY, beforeExpiry)).toEqual(CLAIMS);
  });

  it("rejects a validly signed token with an unknown role", async () => {
    const token = await new SignJWT({ role: "OWNER" })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("user_123")
      .setExpirationTime("1h")
      .sign(KEY);

    expect(await verifySessionToken(token, KEY)).toBeNull();
  });

  it("rejects garbage instead of throwing", async () => {
    expect(await verifySessionToken("not-a-jwt", KEY)).toBeNull();
  });
});
