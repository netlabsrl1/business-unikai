import { config } from "./config";
import { generateId, nowIso } from "./security";
import { store } from "./store";

export const estimatedItalyOtp = (balanceEur: number) => Math.floor(balanceEur / config.defaults.minimumPrice);

export const calculateChargedPrice = (openapiPrice = 0) =>
  Number(Math.max(openapiPrice * config.defaults.markupMultiplier, config.defaults.minimumPrice).toFixed(4));

export const getWallet = (tenantId: string) => store.all().wallets.find((wallet) => wallet.tenantId === tenantId);

export const debitWallet = (tenantId: string, amountEur: number, referenceId: string) => {
  const wallet = getWallet(tenantId);
  if (!wallet) {
    throw new Error("wallet_not_found");
  }
  if (wallet.balanceEur < amountEur) {
    return false;
  }
  wallet.balanceEur = Number((wallet.balanceEur - amountEur).toFixed(4));
  wallet.updatedAt = nowIso();
  store.all().walletTransactions.push({
    id: generateId("wtx"),
    tenantId,
    type: "debit",
    amountEur: -amountEur,
    smsUnits: 0,
    description: "Addebito invio OTP",
    referenceId,
    createdAt: nowIso()
  });
  return true;
};

export const rechargeWallet = (tenantId: string, amountEur: number, description = "Ricarica credito") => {
  const wallet = getWallet(tenantId);
  if (!wallet) {
    throw new Error("wallet_not_found");
  }
  wallet.balanceEur = Number((wallet.balanceEur + amountEur).toFixed(4));
  wallet.updatedAt = nowIso();
  store.all().walletTransactions.push({
    id: generateId("wtx"),
    tenantId,
    type: "recharge",
    amountEur,
    smsUnits: 0,
    description,
    createdAt: nowIso()
  });
  store.save();
  return wallet;
};
