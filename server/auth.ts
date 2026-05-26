import type { Request, Response, NextFunction } from "express";
import { hashApiKey, nowIso } from "./security";
import { store } from "./store";
import type { ApiKeyRecord, Tenant } from "./types";

export interface AuthContext {
  tenant: Tenant;
  apiKey: ApiKeyRecord;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

export const requireClientApiKey = (request: Request, response: Response, next: NextFunction) => {
  const header = request.header("authorization") ?? "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    response.status(401).json({ success: false, error: "invalid_api_key", message: "API key mancante" });
    return;
  }

  const keyHash = hashApiKey(match[1]);
  const apiKey = store.all().apiKeys.find((item) => item.keyHash === keyHash);
  if (!apiKey) {
    response.status(401).json({ success: false, error: "invalid_api_key", message: "API key non valida" });
    return;
  }
  if (apiKey.status !== "active") {
    response.status(403).json({ success: false, error: "revoked_api_key", message: "API key revocata" });
    return;
  }

  const tenant = store.all().tenants.find((item) => item.id === apiKey.tenantId);
  if (!tenant || tenant.status === "deleted") {
    response.status(401).json({ success: false, error: "invalid_api_key", message: "Tenant non trovato" });
    return;
  }
  if (tenant.status === "suspended") {
    response.status(403).json({ success: false, error: "tenant_suspended", message: "Tenant sospeso" });
    return;
  }

  apiKey.lastUsedAt = nowIso();
  request.auth = { tenant, apiKey };
  next();
};
