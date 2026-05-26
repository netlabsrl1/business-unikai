import express from "express";
import { z } from "zod";
import { requireAdminToken } from "./adminAuth";
import { requireClientApiKey } from "./auth";
import { config } from "./config";
import { sendOtpToOpenapi } from "./openapiClient";
import { checkOtpRateLimits } from "./rateLimit";
import { generateApiKey, generateId, hashOtp, isValidE164, nowIso, verifyOtpHash } from "./security";
import { store } from "./store";
import type { OtpRequest, OtpState, Tenant } from "./types";
import { calculateChargedPrice, debitWallet, estimatedItalyOtp, getWallet, rechargeWallet } from "./wallet";

const router = express.Router();
const adminRouter = express.Router();

const sendSchema = z.object({
  recipient: z.string(),
  external_user_id: z.string().optional(),
  purpose: z.string().optional()
});

const verifySchema = z.object({
  recipient: z.string(),
  code: z.string().min(4).max(10),
  external_user_id: z.string().optional(),
  purpose: z.string().optional()
});

const mapOpenapiState = (state: string): OtpState => {
  const normalized = state.toLowerCase();
  if (normalized === "new") return "new";
  if (normalized === "pending") return "pending";
  if (normalized === "delivered") return "delivered";
  if (normalized === "undeliverable") return "undeliverable";
  if (normalized === "expired") return "expired";
  if (normalized === "rejected") return "rejected";
  return "pending";
};

const addOtpEvent = (otpRequestId: string, eventType: string, payloadJson?: unknown) => {
  store.all().otpEvents.push({
    id: generateId("event"),
    otpRequestId,
    eventType,
    payloadJson,
    createdAt: nowIso()
  });
};

router.post("/api/v1/otp/send", requireClientApiKey, async (request, response) => {
  const parsed = sendSchema.safeParse(request.body);
  if (!parsed.success || !isValidE164(parsed.data.recipient)) {
    response.status(422).json({
      success: false,
      error: "invalid_recipient",
      message: "Numero non valido. Usare formato E.164, es. +393331234567"
    });
    return;
  }

  const { tenant, apiKey } = request.auth!;
  const settings = store.all().tenantSettings.find((item) => item.tenantId === tenant.id);
  const wallet = getWallet(tenant.id);
  const preliminaryPrice = config.defaults.minimumPrice;

  if (!settings || !wallet) {
    response.status(500).json({ success: false, error: "tenant_configuration_missing" });
    return;
  }
  if (wallet.balanceEur < preliminaryPrice && tenant.billingMode === "prepaid") {
    response.status(402).json({
      success: false,
      error: "insufficient_credit",
      message: "Credito insufficiente per inviare OTP"
    });
    return;
  }

  const rateLimit = checkOtpRateLimits(apiKey.id, tenant.id, parsed.data.recipient, apiKey.environment);
  if (rateLimit) {
    response.status(429).json({ success: false, error: "rate_limit_exceeded", scope: rateLimit });
    return;
  }

  const requestId = generateId("otp_req");
  const createdAt = nowIso();

  try {
    const openapi = await sendOtpToOpenapi({
      environment: apiKey.environment,
      recipient: parsed.data.recipient,
      length: settings.otpLength,
      alphanumeric: settings.otpAlphanumeric,
      cacheSeconds: settings.otpTtlSeconds,
      tenantId: tenant.id,
      externalUserId: parsed.data.external_user_id,
      purpose: parsed.data.purpose
    });
    const priceCharged = calculateChargedPrice(openapi.priceOpenapi);
    if (tenant.billingMode === "prepaid" && !debitWallet(tenant.id, priceCharged, requestId)) {
      response.status(402).json({
        success: false,
        error: "insufficient_credit",
        message: "Credito insufficiente per inviare OTP"
      });
      return;
    }

    const otpRequest: OtpRequest = {
      id: requestId,
      tenantId: tenant.id,
      apiKeyId: apiKey.id,
      environment: apiKey.environment,
      recipient: parsed.data.recipient,
      externalUserId: parsed.data.external_user_id,
      purpose: parsed.data.purpose,
      openapiMessageId: openapi.messageId,
      state: mapOpenapiState(openapi.state),
      otpHash: hashOtp(openapi.otp),
      otpLength: settings.otpLength,
      expiresAt: new Date(Date.now() + settings.otpTtlSeconds * 1000).toISOString(),
      attemptCount: 0,
      maxAttempts: settings.maxAttempts,
      priceOpenapi: openapi.priceOpenapi,
      priceCharged,
      messageCount: openapi.messageCount,
      rawOpenapiResponse: openapi.raw,
      createdAt,
      updatedAt: createdAt
    };
    store.all().otpRequests.push(otpRequest);
    addOtpEvent(requestId, "created", { recipient: parsed.data.recipient, purpose: parsed.data.purpose });
    addOtpEvent(requestId, "openapi_response", { state: openapi.state, messageId: openapi.messageId });
    addOtpEvent(requestId, "credit_debited", { amountEur: priceCharged });
    store.save();

    response.json({
      success: true,
      request_id: requestId,
      state: openapi.state,
      recipient: parsed.data.recipient,
      expires_in: settings.otpTtlSeconds
    });
  } catch (error) {
    const err = error as Error & { statusCode?: number; raw?: unknown };
    addOtpEvent(requestId, "failed", { error: err.message, raw: err.raw });
    store.save();
    response.status(err.statusCode ?? 502).json({
      success: false,
      error: err.message,
      message: "Errore durante l'invio OTP"
    });
  }
});

router.post("/api/v1/otp/verify", requireClientApiKey, (request, response) => {
  const parsed = verifySchema.safeParse(request.body);
  if (!parsed.success || !isValidE164(parsed.data.recipient)) {
    response.status(422).json({ success: false, error: "invalid_recipient" });
    return;
  }

  const { tenant, apiKey } = request.auth!;
  const otp = [...store.all().otpRequests]
    .reverse()
    .find(
      (item) =>
        item.tenantId === tenant.id &&
        item.apiKeyId === apiKey.id &&
        item.recipient === parsed.data.recipient &&
        item.purpose === parsed.data.purpose &&
        item.externalUserId === parsed.data.external_user_id
    );

  if (!otp) {
    response.status(404).json({ success: false, status: "not_found", message: "OTP non trovato" });
    return;
  }
  if (otp.verifiedAt || otp.state === "verified") {
    response.status(409).json({ success: false, status: "already_verified" });
    return;
  }
  if (Date.now() > Date.parse(otp.expiresAt)) {
    otp.state = "expired";
    otp.updatedAt = nowIso();
    addOtpEvent(otp.id, "expired");
    store.save();
    response.status(410).json({ success: false, status: "expired", message: "Il codice OTP è scaduto" });
    return;
  }
  if (otp.attemptCount >= otp.maxAttempts) {
    response.status(429).json({
      success: false,
      status: "max_attempts_exceeded",
      message: "Numero massimo di tentativi superato"
    });
    return;
  }

  otp.attemptCount += 1;
  if (!verifyOtpHash(parsed.data.code, otp.otpHash)) {
    addOtpEvent(otp.id, "invalid_code", { attemptCount: otp.attemptCount });
    if (otp.attemptCount >= otp.maxAttempts) {
      otp.state = "failed";
      otp.updatedAt = nowIso();
      store.save();
      response.status(429).json({
        success: false,
        status: "max_attempts_exceeded",
        message: "Numero massimo di tentativi superato"
      });
      return;
    }
    otp.updatedAt = nowIso();
    store.save();
    response.status(401).json({
      success: false,
      status: "invalid_code",
      remaining_attempts: otp.maxAttempts - otp.attemptCount
    });
    return;
  }

  otp.state = "verified";
  otp.verifiedAt = nowIso();
  otp.updatedAt = otp.verifiedAt;
  addOtpEvent(otp.id, "verified");
  store.save();
  response.json({ success: true, status: "verified", verified_at: otp.verifiedAt });
});

router.get("/api/v1/otp/:requestId", requireClientApiKey, (request, response) => {
  const { tenant } = request.auth!;
  const otp = store.all().otpRequests.find((item) => item.id === request.params.requestId && item.tenantId === tenant.id);
  if (!otp) {
    response.status(404).json({ success: false, error: "not_found" });
    return;
  }
  response.json({
    request_id: otp.id,
    recipient: otp.recipient,
    state: otp.state.toUpperCase(),
    verified: Boolean(otp.verifiedAt),
    created_at: otp.createdAt,
    verified_at: otp.verifiedAt
  });
});

router.get("/api/v1/otp", requireClientApiKey, (request, response) => {
  const { tenant } = request.auth!;
  const limit = Math.min(Number(request.query.limit ?? 50), 100);
  const offset = Number(request.query.offset ?? 0);
  let records = store.all().otpRequests.filter((item) => item.tenantId === tenant.id);

  if (request.query.recipient) records = records.filter((item) => item.recipient === request.query.recipient);
  if (request.query.state) records = records.filter((item) => item.state === request.query.state);
  if (request.query.purpose) records = records.filter((item) => item.purpose === request.query.purpose);
  if (request.query.verified === "true") records = records.filter((item) => Boolean(item.verifiedAt));
  if (request.query.verified === "false") records = records.filter((item) => !item.verifiedAt);

  response.json({
    data: records.slice(offset, offset + limit).map((item) => ({
      request_id: item.id,
      recipient: item.recipient,
      state: item.state.toUpperCase(),
      verified: Boolean(item.verifiedAt),
      purpose: item.purpose,
      created_at: item.createdAt,
      price_charged: item.priceCharged
    })),
    pagination: { limit, offset, total: records.length }
  });
});

router.get("/api/v1/account/balance", requireClientApiKey, (request, response) => {
  const { tenant, apiKey } = request.auth!;
  const wallet = getWallet(tenant.id);
  response.json({
    balance_eur: wallet?.balanceEur ?? 0,
    estimated_italy_otp: estimatedItalyOtp(wallet?.balanceEur ?? 0),
    environment: apiKey.environment
  });
});

router.post("/api/webhooks/openapi/otp", (request, response) => {
  const configuredSecret = config.webhookSecret;
  if (configuredSecret !== "change_me_webhook_secret" && request.header("x-smsotp-webhook-secret") !== configuredSecret) {
    response.status(401).json({ success: false, error: "invalid_webhook_secret" });
    return;
  }

  const payload = request.body as Record<string, unknown>;
  const messageId = String(payload.id ?? payload.messageId ?? payload.message_id ?? "");
  const state = String(payload.state ?? payload.status ?? "");
  const otp = store.all().otpRequests.find((item) => item.openapiMessageId === messageId);
  if (!otp) {
    response.status(202).json({ success: true, ignored: true });
    return;
  }
  otp.state = mapOpenapiState(state);
  otp.updatedAt = nowIso();
  addOtpEvent(otp.id, otp.state, payload);
  store.save();
  response.json({ success: true });
});

adminRouter.use(requireAdminToken);

adminRouter.get("/overview", (_request, response) => {
  const data = store.all();
  const sentToday = data.otpRequests.filter((item) => item.createdAt.slice(0, 10) === nowIso().slice(0, 10)).length;
  const consumed = data.walletTransactions
    .filter((item) => item.type === "debit")
    .reduce((sum, item) => sum + Math.abs(item.amountEur), 0);
  const assigned = data.walletTransactions
    .filter((item) => item.type === "recharge" || item.type === "bonus")
    .reduce((sum, item) => sum + item.amountEur, 0);

  response.json({
    tenants: data.tenants,
    wallets: data.wallets,
    apiKeys: data.apiKeys.map(({ keyHash: _keyHash, ...item }) => item),
    otpRequests: data.otpRequests.map(({ otpHash: _otpHash, rawOpenapiResponse: _raw, ...item }) => item),
    stats: {
      totalTenants: data.tenants.length,
      activeTenants: data.tenants.filter((item) => item.status === "active").length,
      suspendedTenants: data.tenants.filter((item) => item.status === "suspended").length,
      assignedCredit: Number(assigned.toFixed(4)),
      consumedCredit: Number(consumed.toFixed(4)),
      sentToday
    }
  });
});

adminRouter.post("/tenants", (request, response) => {
  const schema = z.object({ name: z.string().min(2), credit: z.number().min(0).default(0) });
  const parsed = schema.safeParse(request.body);
  if (!parsed.success) {
    response.status(422).json({ success: false, error: "invalid_payload" });
    return;
  }
  const createdAt = nowIso();
  const tenant: Tenant = {
    id: generateId("tenant"),
    name: parsed.data.name,
    status: "active",
    billingMode: "prepaid",
    defaultEnvironment: "sandbox",
    createdAt,
    updatedAt: createdAt
  };
  store.all().tenants.push(tenant);
  store.all().tenantSettings.push({
    id: generateId("settings"),
    tenantId: tenant.id,
    otpLength: config.defaults.otpLength,
    otpAlphanumeric: false,
    otpTtlSeconds: config.defaults.otpTtlSeconds,
    maxAttempts: config.defaults.maxAttempts,
    dailyLimit: 1000,
    perNumberLimit10Min: 5,
    createdAt,
    updatedAt: createdAt
  });
  store.all().wallets.push({
    id: generateId("wallet"),
    tenantId: tenant.id,
    balanceEur: 0,
    balanceSmsUnits: 0,
    currency: "EUR",
    updatedAt: createdAt
  });
  if (parsed.data.credit > 0) rechargeWallet(tenant.id, parsed.data.credit, "Credito iniziale");
  store.save();
  response.status(201).json({ success: true, tenant });
});

adminRouter.post("/tenants/:tenantId/api-keys", (request, response) => {
  const tenant = store.all().tenants.find((item) => item.id === request.params.tenantId);
  if (!tenant) {
    response.status(404).json({ success: false, error: "tenant_not_found" });
    return;
  }
  const schema = z.object({
    name: z.string().min(2).default("API key"),
    environment: z.enum(["sandbox", "production"]).default("sandbox")
  });
  const parsed = schema.safeParse(request.body);
  if (!parsed.success) {
    response.status(422).json({ success: false, error: "invalid_payload" });
    return;
  }
  const generated = generateApiKey(parsed.data.environment);
  const record = {
    id: generateId("key"),
    tenantId: tenant.id,
    name: parsed.data.name,
    keyPrefix: generated.keyPrefix,
    keyHash: generated.keyHash,
    environment: parsed.data.environment,
    status: "active" as const,
    createdAt: nowIso()
  };
  store.all().apiKeys.push(record);
  store.save();
  response.status(201).json({
    success: true,
    api_key: generated.value,
    record: { ...record, keyHash: undefined }
  });
});

adminRouter.post("/tenants/:tenantId/recharge", (request, response) => {
  const schema = z.object({ amount_eur: z.number().positive() });
  const parsed = schema.safeParse(request.body);
  if (!parsed.success) {
    response.status(422).json({ success: false, error: "invalid_payload" });
    return;
  }
  const wallet = rechargeWallet(request.params.tenantId, parsed.data.amount_eur);
  response.json({ success: true, wallet });
});

router.use("/api/admin", adminRouter);

export { router };
