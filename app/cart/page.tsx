import type { Metadata } from "next";
import Link from "next/link";
import { CartLineRow } from "@/components/cart-line";
import { formatMoney } from "@/lib/format";
import { getCart } from "@/lib/store";

export const metadata: Metadata = { title: "Cart" };

export default async function CartPage() {
  const cart = await getCart();
  if (!cart?.lines.length) {
    return <section className="section"><h1>Your cart is empty</h1><p>Pick something you like and it will wait here for you.</p><p><Link className="button" href="/shop">Shop all</Link></p></section>;
  }
  return (
    <section className="section">
      <h1>Cart</h1>
      <div className="split">
        <ul className="lines">{cart.lines.map((l) => <CartLineRow key={l.id} line={l} />)}</ul>
        <aside className="summary">
          <p className="row"><span>Subtotal</span><strong>{formatMoney(cart.subtotal)}</strong></p>
          <p className="muted">Shipping and taxes are worked out at checkout.</p>
          {/* A plain link: with a real store this leaves for Shopify's checkout. */}
          <a className="button" href="/checkout">Check out</a>
        </aside>
      </div>
    </section>
  );
}
