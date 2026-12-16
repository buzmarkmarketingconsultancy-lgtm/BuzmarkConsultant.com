import { normalizeMpesaPhone, type MpesaPushResult } from "./mpesa";

const DARAJA_BASE_URL = "https://sandbox.safaricom.co.ke";

function requiredMpesaEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`M-Pesa is not configured: set ${name} on the server.`);
  return value;
}

async function readDarajaResponse(response: Response): Promise<Record<string, unknown>> {
  const body = await response.text();
  let payload: unknown;

  try {
    payload = JSON.parse(body);
  } catch {
    throw new Error(`M-Pesa returned an unreadable response (HTTP ${response.status}).`);
  }

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "errorMessage" in payload &&
      typeof payload.errorMessage === "string"
        ? payload.errorMessage
        : `HTTP ${response.status}`;
    throw new Error(`M-Pesa request failed: ${message}`);
  }

  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    throw new Error("M-Pesa returned an invalid response.");
  }
  return payload as Record<string, unknown>;
}

export async function runMpesaPush(input: {
  phone: string;
  amount: number;
  orderNumber: string;
}): Promise<MpesaPushResult> {
  const msisdn = normalizeMpesaPhone(input.phone);
  if (!msisdn) throw new Error("Enter a valid Kenyan M-Pesa number, e.g. 0712 345 678.");
  const amount = Math.round(input.amount);
  if (amount <= 0) throw new Error("Nothing to pay on this order.");

  const consumerKey = requiredMpesaEnv("MPESA_CONSUMER_KEY");
  const consumerSecret = requiredMpesaEnv("MPESA_CONSUMER_SECRET");
  const shortcode = requiredMpesaEnv("MPESA_SHORTCODE");
  const passkey = requiredMpesaEnv("MPESA_PASSKEY");
  const callbackUrl = new URL(requiredMpesaEnv("MPESA_CALLBACK_URL"));
  if (callbackUrl.protocol !== "https:") {
    throw new Error("MPESA_CALLBACK_URL must be a public HTTPS URL.");
  }

  const authResponse = await fetch(
    `${DARAJA_BASE_URL}/oauth/v1/generate?grant_type=client_credentials`,
    {
      headers: { Authorization: `Basic ${btoa(`${consumerKey}:${consumerSecret}`)}` },
    },
  );
  const auth = await readDarajaResponse(authResponse);
  if (typeof auth.access_token !== "string" || !auth.access_token) {
    throw new Error("M-Pesa did not return an access token.");
  }

  const timestamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
  const password = btoa(`${shortcode}${passkey}${timestamp}`);
  const pushResponse = await fetch(`${DARAJA_BASE_URL}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${auth.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: amount,
      PartyA: msisdn,
      PartyB: shortcode,
      PhoneNumber: msisdn,
      CallBackURL: callbackUrl.toString(),
      AccountReference: input.orderNumber.slice(0, 12),
      TransactionDesc: input.orderNumber.slice(0, 12),
    }),
  });
  const result = await readDarajaResponse(pushResponse);

  if (result.ResponseCode !== "0" || typeof result.CheckoutRequestID !== "string") {
    throw new Error(
      typeof result.errorMessage === "string"
        ? result.errorMessage
        : "M-Pesa did not accept the payment prompt.",
    );
  }

  return {
    checkoutRequestId: result.CheckoutRequestID,
    msisdn,
    amount,
    requestedAt: new Date().toISOString(),
    message: `${
      typeof result.CustomerMessage === "string"
        ? result.CustomerMessage
        : `M-Pesa prompt sent to ${msisdn}.`
    } Approve the prompt, then enter the M-Pesa receipt below.`,
  };
}
