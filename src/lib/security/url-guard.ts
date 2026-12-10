import "server-only";
import { lookup as dnsLookup } from "node:dns/promises";
import ipaddr from "ipaddr.js";
import { AppError } from "@/lib/errors";

/**
 * SSRF guard. Every visitor URL goes through `assertPublicUrl` before PageSpeed or any fetch.
 * Rules: http/https only, no credentials, ports 80/443 only, no internal host names, and every
 * DNS answer must be a public unicast address.
 */

declare const safePublicUrlBrand: unique symbol;
/** A normalised http(s) URL whose host resolved only to public addresses. */
export type SafePublicUrl = string & { readonly [safePublicUrlBrand]: true };

export const MAX_URL_LENGTH = 2048;
const ALLOWED_PORTS = new Set(["", "80", "443"]);
const BLOCKED_HOST_SUFFIXES = [".localhost", ".local", ".internal", ".home.arpa", ".lan"];

// Belt and braces on top of ipaddr.js range(): explicit non-public ranges from the conventions.
const BLOCKED_CIDRS = [
  "0.0.0.0/8",
  "10.0.0.0/8",
  "100.64.0.0/10",
  "127.0.0.0/8",
  "169.254.0.0/16",
  "172.16.0.0/12",
  "192.0.0.0/24",
  "192.0.2.0/24",
  "192.168.0.0/16",
  "198.18.0.0/15",
  "198.51.100.0/24",
  "203.0.113.0/24",
  "224.0.0.0/4",
  "240.0.0.0/4",
  "::/128",
  "::1/128",
  "fc00::/7",
  "fe80::/10",
  "ff00::/8",
  "2001:db8::/32",
  "64:ff9b::/96",
].map((cidr) => ipaddr.parseCIDR(cidr));

/** True if the IP is anything other than a normal public unicast address. */
export function isBlockedIp(address: string): boolean {
  if (!ipaddr.isValid(address)) return true;
  let ip = ipaddr.parse(address);
  // ::ffff:10.0.0.1 must be judged as 10.0.0.1
  if (ip.kind() === "ipv6" && (ip as ipaddr.IPv6).isIPv4MappedAddress()) {
    ip = (ip as ipaddr.IPv6).toIPv4Address();
  }
  if (ip.range() !== "unicast") return true;
  return BLOCKED_CIDRS.some(([range, bits]) => ip.kind() === range.kind() && ip.match(range, bits));
}

function blocked(cause: string): AppError {
  return new AppError("BLOCKED_URL", undefined, { cause });
}

/**
 * Sync checks: format, scheme, credentials, port, hostname. Adds https:// when no scheme.
 * Throws INVALID_URL or BLOCKED_URL. Returns the normalised URL (no hash).
 */
export function normalizePublicUrl(input: string): URL {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) throw new AppError("INVALID_URL");

  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(trimmed);
  const isHostWithPort = /^[^/:]+:\d+(\/|$)/.test(trimmed); // "example.com:8080" is not a scheme
  let url: URL;
  try {
    url = new URL(hasScheme && !isHostWithPort ? trimmed : `https://${trimmed}`);
  } catch {
    throw new AppError("INVALID_URL");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:")
    throw blocked(`scheme ${url.protocol}`);
  if (url.username || url.password) throw blocked("credentials in URL");
  if (!ALLOWED_PORTS.has(url.port)) throw blocked(`port ${url.port}`);

  const host = url.hostname
    .toLowerCase()
    .replace(/^\[|\]$/g, "")
    .replace(/\.$/, "");
  if (!host) throw new AppError("INVALID_URL");
  if (ipaddr.isValid(host)) {
    if (isBlockedIp(host)) throw blocked("private IP literal");
  } else {
    if (host === "localhost" || BLOCKED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))) {
      throw blocked("internal hostname");
    }
    if (!host.includes(".")) throw blocked("single-label hostname");
    // Hostname labels: letters, digits, hyphens (punycode already applied by URL).
    if (!/^[a-z\d]([a-z\d-]{0,61}[a-z\d])?(\.[a-z\d]([a-z\d-]{0,61}[a-z\d])?)+$/.test(host)) {
      throw new AppError("INVALID_URL");
    }
  }

  url.hash = "";
  return url;
}

type LookupFn = (hostname: string) => Promise<{ address: string }[]>;

const defaultLookup: LookupFn = (hostname) => dnsLookup(hostname, { all: true, verbatim: true });

/**
 * Full guard: sync checks + DNS. Blocks if ANY resolved address is non-public.
 * DNS failure → SITE_UNREACHABLE. `lookup` is injectable for tests.
 */
export async function assertPublicUrl(
  input: string,
  { lookup = defaultLookup }: { lookup?: LookupFn } = {},
): Promise<SafePublicUrl> {
  const url = normalizePublicUrl(input);
  const host = url.hostname.replace(/^\[|\]$/g, "");

  if (!ipaddr.isValid(host)) {
    let addresses: { address: string }[];
    try {
      addresses = await lookup(host);
    } catch (error) {
      throw new AppError("SITE_UNREACHABLE", undefined, { cause: error });
    }
    if (addresses.length === 0) throw new AppError("SITE_UNREACHABLE");
    if (addresses.some(({ address }) => isBlockedIp(address)))
      throw blocked("resolves to private IP");
  }

  return url.toString() as SafePublicUrl;
}
