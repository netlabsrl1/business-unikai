export type Environment = "sandbox" | "production";

export type TenantStatus = "active" | "suspended" | "test" | "deleted";

export type ApiKeyStatus = "active" | "revoked";

export type OtpState =
  | "created"
  | "sent_to_openapi"
  | "new"
  | "pending"
  | "delivered"
  | "undeliverable"
  | "expired"
  | "rejected"
  | "failed"
  | "verified";

export interface Tenant {
  id: string;
  name: string;
  status: TenantStatus;
  billingMode: "prepaid" | "postpaid";
  defaultEnvironment: Environment;
  createdAt: string;
  updatedAt: string;
}

export interface TenantSettings {
  id: string;
  tenantId: string;
  otpLength: number;
  otpAlphanumeric: boolean;
  otpTtlSeconds: number;
  maxAttempts: number;
  dailyLimit: number;
  perNumberLimit10Min: number;
  webhookUrl?: string;
  webhookSecret?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiKeyRecord {
  id: string;
  tenantId: string;
  name: string;
  keyPrefix: string;
  keyHash: string;
  environment: Environment;
  status: ApiKeyStatus;
  lastUsedAt?: string;
  createdAt: string;
  revokedAt?: string;
}

export interface Wallet {
  id: string;
  tenantId: string;
  balanceEur: number;
  balanceSmsUnits: number;
  currency: "EUR";
  updatedAt: string;
}

export interface WalletTransaction {
  id: string;
  tenantId: string;
  type: "recharge" | "debit" | "refund" | "adjustment" | "bonus";
  amountEur: number;
  smsUnits: number;
  description?: string;
  referenceId?: string;
  createdBy?: string;
  createdAt: string;
}

export interface OtpRequest {
  id: string;
  tenantId: string;
  apiKeyId: string;
  environment: Environment;
  recipient: string;
  externalUserId?: string;
  purpose?: string;
  openapiMessageId?: string;
  state: OtpState;
  otpHash: string;
  otpLength: number;
  expiresAt: string;
  verifiedAt?: string;
  attemptCount: number;
  maxAttempts: number;
  priceOpenapi: number;
  priceCharged: number;
  messageCount: number;
  countryCode?: string;
  errorCode?: string;
  errorMessage?: string;
  rawOpenapiResponse?: unknown;
  createdAt: string;
  updatedAt: string;
}

export interface OtpEvent {
  id: string;
  otpRequestId: string;
  eventType: string;
  payloadJson?: unknown;
  createdAt: string;
}

export interface StoreData {
  tenants: Tenant[];
  tenantSettings: TenantSettings[];
  apiKeys: ApiKeyRecord[];
  wallets: Wallet[];
  walletTransactions: WalletTransaction[];
  otpRequests: OtpRequest[];
  otpEvents: OtpEvent[];
}
