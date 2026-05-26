import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "./config";
import { generateApiKey, generateId, nowIso } from "./security";
import type { ApiKeyRecord, StoreData, Tenant, TenantSettings, Wallet, WalletTransaction } from "./types";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const storePath = path.resolve(__dirname, "../data/store.json");

const emptyStore = (): StoreData => ({
  tenants: [],
  tenantSettings: [],
  apiKeys: [],
  wallets: [],
  walletTransactions: [],
  otpRequests: [],
  otpEvents: []
});

export class JsonStore {
  private data: StoreData;

  constructor() {
    fs.mkdirSync(path.dirname(storePath), { recursive: true });
    if (fs.existsSync(storePath)) {
      this.data = JSON.parse(fs.readFileSync(storePath, "utf8")) as StoreData;
    } else {
      this.data = emptyStore();
      this.seed();
      this.save();
    }
  }

  all() {
    return this.data;
  }

  save() {
    fs.writeFileSync(storePath, JSON.stringify(this.data, null, 2));
  }

  seed() {
    const createdAt = nowIso();
    const tenant: Tenant = {
      id: "tenant_demo",
      name: "Cliente Demo",
      status: "active",
      billingMode: "prepaid",
      defaultEnvironment: "sandbox",
      createdAt,
      updatedAt: createdAt
    };
    const settings: TenantSettings = {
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
    };
    const wallet: Wallet = {
      id: generateId("wallet"),
      tenantId: tenant.id,
      balanceEur: 25,
      balanceSmsUnits: 0,
      currency: "EUR",
      updatedAt: createdAt
    };
    const key = generateApiKey("sandbox");
    const apiKey: ApiKeyRecord = {
      id: "key_demo_sandbox",
      tenantId: tenant.id,
      name: "Sandbox Demo",
      keyPrefix: key.keyPrefix,
      keyHash: key.keyHash,
      environment: "sandbox",
      status: "active",
      createdAt
    };
    const recharge: WalletTransaction = {
      id: generateId("wtx"),
      tenantId: tenant.id,
      type: "recharge",
      amountEur: 25,
      smsUnits: 0,
      description: "Credito iniziale demo",
      createdAt
    };
    this.data.tenants.push(tenant);
    this.data.tenantSettings.push(settings);
    this.data.wallets.push(wallet);
    this.data.apiKeys.push(apiKey);
    this.data.walletTransactions.push(recharge);
    console.info(`API key sandbox demo generata una sola volta: ${key.value}`);
  }

  replaceTenant(tenant: Tenant) {
    this.data.tenants = this.data.tenants.map((item) => (item.id === tenant.id ? tenant : item));
    this.save();
  }
}

export const store = new JsonStore();
