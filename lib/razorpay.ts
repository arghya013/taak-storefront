import { createHmac, timingSafeEqual } from "node:crypto";
import type { Money } from "./types";

/** Returns the test keys, or null when Razorpay isn't set up. Live keys are refused: this shop has no real orders. */
export function getRazorpayKeys() {
  const id = process.env.RAZORPAY_KEY_ID?.trim() ?? "";
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim() ?? "";
  if (!id && !secret) return null;
  if (!id.startsWith("rzp_test_")) throw new Error("RAZORPAY_KEY_ID must be a test key that starts with rzp_test_.");
  if (!secret) throw new Error("RAZORPAY_KEY_SECRET is missing.");
  return { id, secret };
}

/** Razorpay counts in paise, so ₹380 is 38000. */
export const toPaise = (money: Money) => Math.round(Number(money.amount) * 100);

/** Step 1: the server creates the order, so the browser can't choose the amount. */
export async function createOrder(total: Money): Promise<{ id: string; amount: number; currency: string }> {
  const keys = getRazorpayKeys();
  if (!keys) throw new Error("Razorpay is not set up.");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${keys.id}:${keys.secret}`).toString("base64")}`,
    },
    body: JSON.stringify({ amount: toPaise(total), currency: total.currencyCode, receipt: `demo-${Date.now()}` }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Razorpay answered ${res.status}. ${res.status === 401 ? "Check the key ID and secret." : await res.text()}`);
  return res.json();
}

/**
 * Step 3: check that the payment result really came from Razorpay.
 * Only Razorpay and this server know the secret, so nobody else can produce a matching signature.
 */
export function isValidSignature(orderId: string, paymentId: string, signature: string, secret: string) {
  const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest();
  const received = Buffer.from(signature, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}
