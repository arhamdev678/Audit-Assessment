import { describe, expect, it } from "vitest";
import type { Session } from "@/features/auth/auth.types";
import { assertRole, canAssignLeads } from "@/features/auth/server/authorization";
import { AppError } from "@/lib/errors";

const ADMIN: Session = { userId: "u1", role: "ADMIN", name: "Ada Admin", email: "ada@example.com" };
const MEMBER: Session = {
  userId: "u2",
  role: "MEMBER",
  name: "Max Member",
  email: "max@example.com",
};

function captureError(fn: () => unknown): AppError {
  try {
    fn();
  } catch (error) {
    if (error instanceof AppError) return error;
    throw error;
  }
  throw new Error("Expected an AppError");
}

describe("assertRole", () => {
  it("rejects a missing session with UNAUTHORIZED (401)", () => {
    const error = captureError(() => assertRole(null, ["ADMIN", "MEMBER"]));

    expect(error.code).toBe("UNAUTHORIZED");
    expect(error.status).toBe(401);
  });

  it("rejects a role that is not allowed with FORBIDDEN (403)", () => {
    const error = captureError(() => assertRole(MEMBER, ["ADMIN"]));

    expect(error.code).toBe("FORBIDDEN");
    expect(error.status).toBe(403);
  });

  it("returns the session when the role is allowed", () => {
    expect(assertRole(MEMBER, ["ADMIN", "MEMBER"])).toBe(MEMBER);
    expect(assertRole(ADMIN, ["ADMIN"])).toBe(ADMIN);
  });
});

describe("canAssignLeads", () => {
  it("allows only admins to assign leads", () => {
    expect(canAssignLeads("ADMIN")).toBe(true);
    expect(canAssignLeads("MEMBER")).toBe(false);
  });
});
