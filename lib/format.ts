import type { Money, SortKey } from "./types";

export function formatMoney({ amount, currencyCode }: Money) {
  const value = Number(amount);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currencyCode,
    ...(Number.isInteger(value) ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {}),
  }).format(value);
}

const SORTS: SortKey[] = ["featured", "price-asc", "price-desc", "newest"];
export function parseSort(value: unknown): SortKey {
  return SORTS.includes(value as SortKey) ? (value as SortKey) : "featured";
}

/** Whole number from 0 to 99, or null if the input is anything else. */
export function parseQuantity(value: unknown): number | null {
  const text = String(value ?? "");
  return /^\d{1,2}$/.test(text) ? Number(text) : null;
}

/** Ask Shopify's image CDN for a resized copy. */
export function sized(url: string, width: number) {
  const u = new URL(url);
  u.searchParams.set("width", String(width));
  return u.toString();
}
