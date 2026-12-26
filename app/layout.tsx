import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource/rozha-one/latin-400.css";
import "@fontsource/mukta/latin-400.css";
import "@fontsource/mukta/latin-600.css";
import "./globals.css";
import { getConfig } from "@/lib/config";
import { getCart, listCollections } from "@/lib/store";
import { AccountLink } from "@/components/account-link";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  const { storeName } = getConfig();
  return { title: { default: storeName, template: `%s | ${storeName}` }, description: `Shop online at ${storeName}.` };
}

export default async function Layout({ children }: { children: React.ReactNode }) {
  const config = getConfig();
  const [collections, cart] = await Promise.all([listCollections(), getCart()]);
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        {config.demo && <p className="notice">Demo store. Products are samples and no payment is taken.</p>}
        <header className="header">
          <Link href="/" className="logo">{config.storeName}</Link>
          <nav aria-label="Shop">
            <Link href="/shop">Shop all</Link>
            {collections.slice(0, 4).map((c) => <Link key={c.handle} href={`/shop?collection=${c.handle}`}>{c.title}</Link>)}
          </nav>
          <form action="/shop" role="search">
            <input type="search" name="q" aria-label="Search products" placeholder="Search" />
          </form>
          <AccountLink />
          <Link href="/cart" className="cart-link">Cart <span>{cart?.quantity ?? 0}<span className="sr"> items</span></span></Link>
        </header>
        <main id="main">{children}</main>
        <footer className="footer">
          <p>{config.storeName}</p>
          {config.demo
            ? <p>Connect a Shopify store to sell real products.</p>
            : <p><a href={`https://${config.domain}/account`}>Your orders and account</a></p>}
        </footer>
      </body>
    </html>
  );
}
