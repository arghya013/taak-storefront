"use server";

import { randomInt } from "node:crypto";
import { cookies } from "next/headers";
import { getConfig } from "@/lib/config";
import { createOrder, getRazorpayKeys, isValidSignature } from "@/lib/razorpay";
import { clearCart, getCart } from "@/lib/store";

const ORDER_COOKIE = "rzp_order";

export type StartResult =
  | { ok: true; keyId: string; orderId: string; amount: number; currency: string }
  | { ok: false; message: string };

export async function startPayment(): Promise<StartResult> {
  try {
    const keys = getRazorpayKeys();
    const cart = await getCart();
    if (!getConfig().demo || !keys) return { ok: false, message: "Razorpay is not set up for this shop." };
    if (!cart?.quantity) return { ok: false, message: "Your cart is empty. Add something and try again." };
    const order = await createOrder(cart.subtotal);
    // Remember our own order ID. The one the browser sends back can't be trusted.
    (await cookies()).set(ORDER_COOKIE, order.id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 });
    return { ok: true, keyId: keys.id, orderId: order.id, amount: order.amount, currency: order.currency };
  } catch (error) {
    console.error(error);
    return { ok: false, message: "Razorpay could not start the payment. The server log shows why." };
  }
}

export async function confirmPayment(paymentId: string, signature: string): Promise<{ ok: true; url: string } | { ok: false; message: string }> {
  const keys = getRazorpayKeys();
  const orderId = (await cookies()).get(ORDER_COOKIE)?.value;
  if (!keys || !orderId || !isValidSignature(orderId, String(paymentId), String(signature), keys.secret)) {
    return { ok: false, message: "This payment could not be verified, so no order was placed." };
  }
  (await cookies()).delete(ORDER_COOKIE);
  await clearCart();
  return { ok: true, url: `/order?number=${randomInt(1000, 9999)}&via=razorpay` };
}
