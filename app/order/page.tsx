import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getConfig } from "@/lib/config";

export const metadata: Metadata = { title: "Order placed" };

export default async function Order({ searchParams }: PageProps<"/order">) {
  const { number, via } = await searchParams;
  if (!getConfig().demo || typeof number !== "string" || !/^\d{4}$/.test(number)) redirect("/");
  return (
    <section className="section">
      <h1>Test order {number} placed</h1>
      {via === "razorpay"
        ? <p>Razorpay’s test payment went through. Find it in your Razorpay dashboard under Transactions, in test mode.</p>
        : <p>No payment was taken. With a real store, Shopify emails the buyer and the order appears in your admin.</p>}
      <p><Link className="button" href="/shop">Keep shopping</Link></p>
    </section>
  );
}
