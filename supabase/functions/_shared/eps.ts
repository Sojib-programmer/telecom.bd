// EPS (Easy Payment System, Bangladesh) server-side client.
// Credentials come only from function secrets; never sent to the browser.

const SANDBOX = {
  token: "https://sandboxpgapi.eps.com.bd/v1/Auth/GetToken",
  init: "https://sandboxpgapi.eps.com.bd/v1/EPSEngine/InitializeEPS",
  verify: "https://sandboxpgapi.eps.com.bd/v1/EPSEngine/CheckMerchantTransactionStatus",
};
const LIVE = {
  token: "https://pgapi.eps.com.bd/v1/Auth/GetToken",
  init: "https://pgapi.eps.com.bd/v1/EPSEngine/InitializeEPS",
  verify: "https://pgapi.eps.com.bd/v1/EPSEngine/CheckMerchantTransactionStatus",
};

export function epsConfig() {
  const cfg = {
    username: Deno.env.get("EPS_USERNAME") ?? "",
    password: Deno.env.get("EPS_PASSWORD") ?? "",
    hashKey: Deno.env.get("EPS_HASH_KEY") ?? "",
    merchantId: Deno.env.get("EPS_MERCHANT_ID") ?? "",
    storeId: Deno.env.get("EPS_STORE_ID") ?? "",
    sandbox: (Deno.env.get("EPS_MODE") ?? "sandbox").toLowerCase() !== "live",
  };
  const missing = Object.entries(cfg).filter(([k, v]) => k !== "sandbox" && !v).map(([k]) => k);
  return { cfg, missing, urls: cfg.sandbox ? SANDBOX : LIVE };
}

/** HMAC-SHA512 of value keyed with the UTF-8 hash key, base64 encoded (EPS x-hash). */
export async function epsHash(value: string, hashKey: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(hashKey), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(value)));
  let bin = "";
  for (const b of sig) bin += String.fromCharCode(b);
  return btoa(bin);
}

type Cfg = ReturnType<typeof epsConfig>;

async function getToken({ cfg, urls }: Cfg): Promise<string> {
  const res = await fetch(urls.token, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-hash": await epsHash(cfg.username, cfg.hashKey) },
    body: JSON.stringify({ userName: cfg.username, password: cfg.password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.token) throw new Error(`EPS token failed (${res.status}): ${data?.errorMessage ?? "no token"}`);
  return data.token as string;
}

export interface InitParams {
  customerOrderId: string;
  merchantTransactionId: string;
  totalAmount: number;
  successUrl: string;
  failUrl: string;
  cancelUrl: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerAddress: string;
  customerCity: string;
  productName: string;
  noOfItem: number;
}

export async function epsInitialize(c: Cfg, p: InitParams): Promise<{ redirectUrl: string; epsTxnId: string | null }> {
  const token = await getToken(c);
  const body = {
    merchantId: c.cfg.merchantId,
    storeId: c.cfg.storeId,
    CustomerOrderId: p.customerOrderId,
    merchantTransactionId: p.merchantTransactionId,
    transactionTypeId: 1,
    financialEntityId: 0,
    transitionStatusId: 0,
    totalAmount: p.totalAmount,
    ipAddress: "0.0.0.0",
    version: "1",
    successUrl: p.successUrl,
    failUrl: p.failUrl,
    cancelUrl: p.cancelUrl,
    customerName: p.customerName,
    customerEmail: p.customerEmail,
    CustomerAddress: p.customerAddress,
    CustomerAddress2: "",
    CustomerCity: p.customerCity,
    CustomerState: p.customerCity,
    CustomerPostcode: "1000",
    CustomerCountry: "BD",
    CustomerPhone: p.customerPhone,
    ShipmentName: p.customerName,
    ShipmentAddress: p.customerAddress,
    ShipmentAddress2: "",
    ShipmentCity: p.customerCity,
    ShipmentState: p.customerCity,
    ShipmentPostcode: "1000",
    ShipmentCountry: "BD",
    ValueA: "", ValueB: "", ValueC: "", ValueD: "",
    ShippingMethod: "Courier",
    NoOfItem: String(p.noOfItem),
    ProductName: p.productName.slice(0, 100),
    ProductProfile: "general",
    ProductCategory: "telecom",
    ProductList: [],
  };
  const res = await fetch(c.urls.init, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "x-hash": await epsHash(p.merchantTransactionId, c.cfg.hashKey),
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.RedirectURL) {
    throw new Error(`EPS initialize failed (${res.status}): ${data?.ErrorMessage ?? "no redirect"}`);
  }
  return { redirectUrl: data.RedirectURL, epsTxnId: data.TransactionId ?? null };
}

export interface VerifyResult {
  success: boolean;
  status: string;
  amount: number | null;
  epsTxnId: string | null;
  financialEntity: string | null;
  raw: Record<string, unknown>;
}

export async function epsVerify(c: Cfg, merchantTransactionId: string): Promise<VerifyResult> {
  const token = await getToken(c);
  const url = `${c.urls.verify}?merchantTransactionId=${encodeURIComponent(merchantTransactionId)}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, "x-hash": await epsHash(merchantTransactionId, c.cfg.hashKey) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`EPS verify failed (${res.status})`);
  const status = String(data?.Status ?? "");
  const amount = data?.TotalAmount != null ? Number(data.TotalAmount) : null;
  return {
    success: status.toLowerCase() === "success" && String(data?.MerchantTransactionId ?? "") === merchantTransactionId,
    status,
    amount: Number.isFinite(amount) ? amount : null,
    epsTxnId: data?.EpsTransactionId ? String(data.EpsTransactionId) : null,
    financialEntity: data?.FinancialEntity ? String(data.FinancialEntity) : null,
    raw: data ?? {},
  };
}

const ALLOWED_ORIGINS = [
  /^https:\/\/(www\.)?telecom\.bd$/,
  /^https:\/\/[a-z0-9-]+\.lovable\.app$/,
  /^https:\/\/[a-z0-9-]+\.lovableproject\.com$/,
  /^http:\/\/localhost:\d+$/,
];
export function safeOrigin(origin: unknown): string {
  const o = typeof origin === "string" ? origin.replace(/\/+$/, "") : "";
  return ALLOWED_ORIGINS.some((r) => r.test(o)) ? o : "https://telecom.bd";
}
