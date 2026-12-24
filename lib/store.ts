import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { getConfig } from "./config";
import * as demo from "./demo";
import * as shopify from "./shopify";
import type { Cart, ListArgs } from "./types";

// The rest of the app uses only this file, and never needs to know which mode it is in.

export const listProducts = async (args: ListArgs) =>
  getConfig().demo ? demo.demoList(args) : shopify.listProducts(args);
export const listCollections = cache(async () =>
  getConfig().demo ? demo.demoCollections : shopify.listCollections());
export const getProduct = cache(async (handle: string) =>
  getConfig().demo ? demo.demoProduct(handle) : shopify.getProduct(handle));

const cookieName = () => (getConfig().demo ? "demo_cart" : "cart_id");

async function readCookie() {
  return (await cookies()).get(cookieName())?.value;
}
async function writeCookie(value: string) {
  const https = (await headers()).get("x-forwarded-proto")?.split(",")[0] === "https";
  (await cookies()).set(cookieName(), value, {
    httpOnly: true, sameSite: "lax", secure: https, path: "/", maxAge: 60 * 60 * 24 * 14,
  });
}
async function buyerIp() {
  return (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || undefined;
}

export const getCart = cache(async (): Promise<Cart | null> => {
  const value = await readCookie();
  if (!value) return null;
  if (getConfig().demo) return demo.demoCart(demo.parseDemoLines(value));
  const cart = await shopify.fetchCart(value, await buyerIp()); // null once expired or checked out
  return cart && shopify.toCart(cart);
});

export async function addToCart(variantId: string, quantity: number): Promise<string | null> {
  const value = await readCookie();
  if (getConfig().demo) {
    let lines;
    try {
      lines = demo.addDemoLine(demo.parseDemoLines(value), variantId, quantity);
    } catch (e) {
      throw new shopify.CartError((e as Error).message);
    }
    await writeCookie(JSON.stringify(lines));
    return null;
  }
  const ip = await buyerIp();
  const lines = [{ merchandiseId: variantId, quantity }];
  const existing = value ? await shopify.fetchCart(value, ip) : null;
  const { cart, notice } = existing
    ? await shopify.mutateCart("add", { cartId: existing.id, lines }, ip)
    : await shopify.mutateCart("create", { input: { lines, buyerIdentity: { countryCode: getConfig().country } } }, ip);
  await writeCookie(cart.id);
  return notice;
}

/** Quantity 0 removes the line. */
export async function setQuantity(lineId: string, quantity: number): Promise<string | null> {
  const value = await readCookie();
  if (!value) return null;
  if (getConfig().demo) {
    await writeCookie(JSON.stringify(demo.setDemoLine(demo.parseDemoLines(value), lineId, quantity)));
    return null;
  }
  const { notice } = await shopify.mutateCart("update", { cartId: value, lines: [{ id: lineId, quantity }] }, await buyerIp());
  return notice;
}

export async function clearCart() {
  (await cookies()).delete(cookieName());
}
