import dotenv from "dotenv";

dotenv.config();

const numberFromEnv = (name: string, fallback: number) => {
  const value = Number(process.env[name]);
  return Number.isFinite(value) ? value : fallback;
};

export const config = {
  port: numberFromEnv("PORT", 3001),
  appUrl: process.env.APP_URL ?? "http://localhost:3001",
  openapi: {
    productionBaseUrl: process.env.OPENAPI_SMS_PRODUCTION_BASE_URL ?? "https://sms.openapi.com",
    sandboxBaseUrl: process.env.OPENAPI_SMS_SANDBOX_BASE_URL ?? "https://test.sms.openapi.com",
    productionToken: process.env.OPENAPI_SMS_PRODUCTION_TOKEN ?? "",
    sandboxToken: process.env.OPENAPI_SMS_SANDBOX_TOKEN ?? ""
  },
  otpHashSecret: process.env.OTP_HASH_SECRET ?? "change_me_with_secure_secret",
  apiKeyHashSecret: process.env.API_KEY_HASH_SECRET ?? "change_me_with_secure_secret",
  adminToken: process.env.ADMIN_TOKEN ?? "",
  defaults: {
    otpLength: numberFromEnv("DEFAULT_OTP_LENGTH", 5),
    otpTtlSeconds: numberFromEnv("DEFAULT_OTP_TTL_SECONDS", 300),
    maxAttempts: numberFromEnv("DEFAULT_MAX_ATTEMPTS", 3),
    markupMultiplier: numberFromEnv("DEFAULT_MARKUP_MULTIPLIER", 1.35),
    minimumPrice: numberFromEnv("DEFAULT_MINIMUM_PRICE", 0.06)
  },
  webhookSecret: process.env.WEBHOOK_SECRET ?? "change_me_webhook_secret"
};
