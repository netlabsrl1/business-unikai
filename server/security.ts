import crypto from "node:crypto";
import { config } from "./config";
import type { Environment } from "./types";

export const nowIso = () => new Date().toISOString();

export const isValidE164 = (recipient: string) => /^\+[1-9]\d{7,14}$/.test(recipient);

export const generateId = (prefix: string) => `${prefix}_${crypto.randomBytes(12).toString("hex")}`;

const sha256 = (value: string) => crypto.createHash("sha256").update(value).digest("hex");

export const hashOtp = (code: string) => sha256(`${code}${config.otpHashSecret}`);

export const verifyOtpHash = (code: string, expectedHash: string) => {
  const actual = hashOtp(code);
  return crypto.timingSafeEqual(Buffer.from(actual), Buffer.from(expectedHash));
};

export const hashApiKey = (apiKey: string) => sha256(`${apiKey}${config.apiKeyHashSecret}`);

export const generateApiKey = (environment: Environment) => {
  const prefix = environment === "production" ? "smsotp_live" : "smsotp_test";
  const secret = crypto.randomBytes(24).toString("base64url");
  const value = `${prefix}_${secret}`;
  return {
    value,
    keyPrefix: value.slice(0, 18),
    keyHash: hashApiKey(value)
  };
};

export const generateOtpCode = (length: number, alphanumeric: boolean) => {
  const alphabet = alphanumeric ? "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ" : "0123456789";
  let code = "";
  for (let index = 0; index < length; index += 1) {
    code += alphabet[crypto.randomInt(0, alphabet.length)];
  }
  return code;
};

export const maskSecret = (value: string) => `${value.slice(0, 6)}...${value.slice(-4)}`;
