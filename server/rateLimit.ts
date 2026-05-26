import type { Environment } from "./types";

const hits = new Map<string, number[]>();

const allow = (key: string, limit: number, windowMs: number) => {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((timestamp) => now - timestamp < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
};

export const checkOtpRateLimits = (apiKeyId: string, tenantId: string, recipient: string, environment: Environment) => {
  if (!allow(`api:${apiKeyId}`, 60, 60_000)) return "api_key";
  if (!allow(`tenant:${tenantId}:${environment}`, 1000, 24 * 60 * 60_000)) return "tenant_daily";
  if (!allow(`number:${recipient}:10m`, 5, 10 * 60_000)) return "number_10min";
  if (!allow(`number:${recipient}:24h`, 20, 24 * 60 * 60_000)) return "number_24h";
  return null;
};
