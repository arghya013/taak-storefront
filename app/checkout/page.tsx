import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { placeDemoOrder } from "@/app/actions";
import { RazorpayButton } from "@/components/razorpay-button";
import { getConfig } from "@/lib/config";
import { formatMoney } from "@/lib/format";
import { getRazorpayKeys } from "@/lib/razorpay";
import { getCart } from "@/lib/store";

export const metadata: Metadata = { title: "Checkout" };

export default async function Checkout({ searchParams }: PageProps<"/checkout">) {
  const cart = await getCart();
  if (!cart?.quantity) redirect("/cart");
  // Real store: Shopify's own page takes the address and payment.
  if (!getConfig().demo) redirect(cart.checkoutUrl!);
  const razorpay = getRazorpayKeys() !== null;
  const { declined } = await searchParams;

  return (
    <section className="section">
      <h1>Checkout</h1>
      <div className="split">
        {razorpay ? (
          <div className="checkout">
            <p>Razorpay’s payment window opens in test mode. Use test details only. No money moves.</p>
            <RazorpayButton storeName={getConfig().storeName} />
          </div>
        ) : <form action={placeDemoOrder} className="checkout">
          <p>This page stands in for Shopify’s checkout, where buyers enter their address and pay. Nothing here is charged.</p>
          {declined && <p className="status error" role="alert">The test payment was declined. Your cart is unchanged.</p>}
          <fieldset>
            <legend>Test payment</legend>
            <label className="option"><input type="radio" name="outcome" value="pass" defaultChecked /> Payment goes through</label>
            <label className="option"><input type="radio" name="outcome" value="fail" /> Payment is declined</label>
          </fieldset>
          <button className="button">Place test order</button>
        </form>}
        <aside className="summary">
          {cart.lines.map((l) => <p className="row" key={l.id}><span>{l.quantity} × {l.title}</span><span>{formatMoney(l.total)}</span></p>)}
          <p className="row total"><span>Total</span><strong>{formatMoney(cart.subtotal)}</strong></p>
        </aside>
      </div>
    </section>
  );
}
