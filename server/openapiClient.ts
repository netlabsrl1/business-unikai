import { config } from "./config";
import { generateId, generateOtpCode } from "./security";
import type { Environment } from "./types";

interface SendOtpInput {
  environment: Environment;
  recipient: string;
  length: number;
  alphanumeric: boolean;
  cacheSeconds: number;
  tenantId: string;
  externalUserId?: string;
  purpose?: string;
}

export interface OpenapiOtpResponse {
  messageId: string;
  state: "NEW" | "PENDING";
  otp: string;
  priceOpenapi: number;
  messageCount: number;
  raw: unknown;
}

const isPlaceholderToken = (token: string) => !token || token.startsWith("token_") || token.includes("change_me");

export const sendOtpToOpenapi = async (input: SendOtpInput): Promise<OpenapiOtpResponse> => {
  const baseUrl =
    input.environment === "production" ? config.openapi.productionBaseUrl : config.openapi.sandboxBaseUrl;
  const token =
    input.environment === "production" ? config.openapi.productionToken : config.openapi.sandboxToken;

  if (input.environment === "sandbox" && isPlaceholderToken(token)) {
    const otp = generateOtpCode(input.length, input.alphanumeric);
    return {
      messageId: generateId("openapi_sandbox"),
      state: "NEW",
      otp,
      priceOpenapi: 0.02,
      messageCount: 1,
      raw: {
        sandbox: true,
        provider: "local_mock",
        message_id: "mocked",
        otp_hidden: true
      }
    };
  }

  if (isPlaceholderToken(token)) {
    throw Object.assign(new Error("missing_openapi_token"), { statusCode: 500 });
  }

  const body = {
    recipient: input.recipient,
    alphanumeric: input.alphanumeric,
    length: input.length,
    cacheSeconds: input.cacheSeconds,
    options: {
      dryRun: input.environment === "sandbox",
      failOnMultipleMessages: false
    },
    callback: {
      method: "JSON",
      field: "data",
      url: `${config.appUrl}/api/webhooks/openapi/otp`,
      retry: 3,
      custom: {
        tenant_id: input.tenantId,
        external_user_id: input.externalUserId,
        purpose: input.purpose
      }
    }
  };

  const response = await fetch(`${baseUrl}/otp`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  const raw = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw Object.assign(new Error("openapi_error"), {
      statusCode: response.status,
      raw
    });
  }

  const payload = raw as Record<string, unknown>;
  const otp = String(payload.otp ?? "");
  if (!otp) {
    throw Object.assign(new Error("openapi_missing_otp"), { statusCode: 502, raw });
  }

  return {
    messageId: String(payload.id ?? payload.messageId ?? generateId("openapi")),
    state: String(payload.state ?? "NEW") === "PENDING" ? "PENDING" : "NEW",
    otp,
    priceOpenapi: Number(payload.price ?? 0),
    messageCount: Number(payload.messageCount ?? 1),
    raw
  };
};
