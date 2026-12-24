"use server";

import { randomInt } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getConfig } from "@/lib/config";
import { parseQuantity } from "@/lib/format";
import { CartError } from "@/lib/shopify";
import { addToCart, clearCart, getCart, setQuantity } from "@/lib/store";

export type ActionState = { ok: boolean; message: string } | null;

function failure(error: unknown): ActionState {
  if (error instanceof CartError) return { ok: false, message: error.message };
  console.error(error);
  return { ok: false, message: "The cart could not be updated. Check your connection and try again." };
}

export async function addAction(_: ActionState, form: FormData): Promise<ActionState> {
  const quantity = parseQuantity(form.get("quantity"));
  const variantId = String(form.get("variantId") ?? "");
  if (!quantity || !variantId) return { ok: false, message: "Choose a quantity from 1 to 99." };
  try {
    const notice = await addToCart(variantId, quantity);
    revalidatePath("/", "layout");
    return { ok: true, message: notice ?? "Added to cart." };
  } catch (error) {
    return failure(error);
  }
}

export async function quantityAction(_: ActionState, form: FormData): Promise<ActionState> {
  const quantity = parseQuantity(form.get("quantity"));
  const lineId = String(form.get("lineId") ?? "");
  if (quantity === null || !lineId) return { ok: false, message: "Choose a quantity from 0 to 99." };
  try {
    const notice = await setQuantity(lineId, quantity);
    revalidatePath("/", "layout");
    return notice ? { ok: true, message: notice } : null;
  } catch (error) {
    return failure(error);
  }
}

/** Demo mode only. With a real store, Shopify's checkout takes the payment. */
export async function placeDemoOrder(form: FormData) {
  if (!getConfig().demo) redirect("/checkout");
  const cart = await getCart();
  if (!cart?.quantity) redirect("/cart");
  if (form.get("outcome") === "fail") redirect("/checkout?declined=1");
  await clearCart();
  redirect(`/order?number=${randomInt(1000, 9999)}`);
}
