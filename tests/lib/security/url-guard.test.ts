import { describe, expect, it } from "vitest";
import { isAppError } from "@/lib/errors";
import { assertPublicUrl, isBlockedIp, normalizePublicUrl } from "@/lib/security/url-guard";

function codeOf(fn: () => unknown): string | undefined {
  try {
    fn();
  } catch (error) {
    return isAppError(error) ? error.code : "NOT_APP_ERROR";
  }
  return undefined;
}

async function asyncCodeOf(promise: Promise<unknown>): Promise<string | undefined> {
  try {
    await promise;
  } catch (error) {
    return isAppError(error) ? error.code : "NOT_APP_ERROR";
  }
  return undefined;
}

const publicLookup = async () => [{ address: "93.184.216.34" }];

describe("normalizePublicUrl", () => {
  it("adds https:// when the scheme is missing", () => {
    expect(normalizePublicUrl("example.com").toString()).toBe("https://example.com/");
  });

  it("trims spaces, lowercases the host and drops the hash", () => {
    expect(normalizePublicUrl("  HTTPS://Example.COM/path#top ").toString()).toBe(
      "https://example.com/path",
    );
  });

  it.each([
    "",
    "   ",
    "https://",
    "not a url",
    "https://exa mple.com",
    `https://example.com/${"a".repeat(2050)}`,
  ])("rejects %j as INVALID_URL", (input) => {
    expect(codeOf(() => normalizePublicUrl(input))).toBe("INVALID_URL");
  });

  it.each([
    ["file:///etc/passwd", "non-http scheme"],
    ["ftp://example.com", "ftp scheme"],
    ["javascript:alert(1)", "javascript scheme"],
    ["https://user:pass@example.com", "credentials"],
    ["https://example.com:8080", "non-standard port"],
    ["example.com:22", "non-standard port without scheme"],
    ["http://localhost", "localhost"],
    ["http://app.localhost", "*.localhost"],
    ["http://printer.local", "*.local"],
    ["http://db.internal", "*.internal"],
    ["http://intranet", "single-label host"],
    ["http://127.0.0.1", "loopback"],
    ["http://2130706433", "decimal loopback"],
    ["http://0x7f.0.0.1", "hex loopback"],
    ["http://10.1.2.3", "private 10/8"],
    ["http://172.16.5.4", "private 172.16/12"],
    ["http://192.168.1.1", "private 192.168/16"],
    ["http://169.254.169.254", "cloud metadata link-local"],
    ["http://100.64.0.1", "carrier-grade NAT"],
    ["http://0.0.0.0", "unspecified"],
    ["http://[::1]", "IPv6 loopback"],
    ["http://[fd00::1]", "IPv6 unique local"],
    ["http://[fe80::1]", "IPv6 link-local"],
    ["http://[::ffff:10.0.0.1]", "IPv4-mapped private"],
  ])("blocks %s (%s)", (input) => {
    expect(codeOf(() => normalizePublicUrl(input))).toBe("BLOCKED_URL");
  });

  it("allows ports 80 and 443 and public IP literals", () => {
    expect(codeOf(() => normalizePublicUrl("http://example.com:80"))).toBeUndefined();
    expect(codeOf(() => normalizePublicUrl("https://example.com:443"))).toBeUndefined();
    expect(codeOf(() => normalizePublicUrl("https://8.8.8.8"))).toBeUndefined();
  });
});

describe("isBlockedIp", () => {
  it.each(["8.8.8.8", "93.184.216.34", "2606:4700:4700::1111"])("treats %s as public", (ip) => {
    expect(isBlockedIp(ip)).toBe(false);
  });

  it.each([
    "127.0.0.1",
    "10.0.0.1",
    "192.0.2.10",
    "198.18.0.1",
    "224.0.0.1",
    "::1",
    "2001:db8::1",
    "64:ff9b::a00:1",
    "nonsense",
  ])("treats %s as blocked", (ip) => {
    expect(isBlockedIp(ip)).toBe(true);
  });
});

describe("assertPublicUrl", () => {
  it("returns the normalised URL when every DNS answer is public", async () => {
    await expect(assertPublicUrl("example.com", { lookup: publicLookup })).resolves.toBe(
      "https://example.com/",
    );
  });

  it("blocks when any DNS answer is private (DNS rebinding style)", async () => {
    const lookup = async () => [{ address: "93.184.216.34" }, { address: "10.0.0.5" }];
    expect(await asyncCodeOf(assertPublicUrl("example.com", { lookup }))).toBe("BLOCKED_URL");
  });

  it("reports SITE_UNREACHABLE when DNS fails", async () => {
    const lookup = async () => {
      throw new Error("ENOTFOUND");
    };
    expect(await asyncCodeOf(assertPublicUrl("does-not-exist.example", { lookup }))).toBe(
      "SITE_UNREACHABLE",
    );
  });

  it("does not resolve DNS for public IP literals", async () => {
    const lookup = async () => {
      throw new Error("should not be called");
    };
    await expect(assertPublicUrl("https://8.8.8.8", { lookup })).resolves.toBe("https://8.8.8.8/");
  });
});
