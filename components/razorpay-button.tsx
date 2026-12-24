"use client";

import { useState } from "react";
import { confirmPayment, startPayment } from "@/app/checkout/actions";

type Result = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type RazorpayWindow = Window & { Razorpay?: new (options: object) => { open(): void } };

function loadScript() {
  return new Promise<void>((resolve, reject) => {
    if ((window as RazorpayWindow).Razorpay) return resolve();
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => { script.remove(); reject(new Error("Script blocked")); };
    document.head.append(script);
  });
}

export function RazorpayButton({ storeName }: { storeName: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const stop = (text: string) => { setBusy(false); setMessage(text); };

  async function pay() {
    setBusy(true);
    setMessage("");
    try {
      const order = await startPayment();
      if (!order.ok) return stop(order.message);
      await loadScript();
      // Step 2: Razorpay's own window collects the payment details.
      new (window as RazorpayWindow).Razorpay!({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: storeName,
        description: "Test order",
        theme: { color: "#2b5c9e" },
        modal: { ondismiss: () => stop("Payment not completed. Your cart is unchanged.") },
        handler: async (result: Result) => {
          try {
            const done = await confirmPayment(result.razorpay_payment_id, result.razorpay_signature);
            if (done.ok) window.location.assign(done.url);
            else stop(done.message);
          } catch {
            stop("The shop could not confirm this payment. Check it in your Razorpay dashboard before trying again.");
          }
        },
      }).open();
    } catch {
      stop("Razorpay’s payment window could not load. Check your connection or ad blocker and try again.");
    }
  }

  return (
    <>
      <button type="button" className="button" onClick={pay} disabled={busy}>{busy ? "Opening Razorpay…" : "Pay with Razorpay (test)"}</button>
      <p role="status" className="status error">{message}</p>
    </>
  );
}
