import { getConfig } from "./config";
import * as Q from "./queries";
import type { Cart, Collection, Image, ListArgs, Money, Product, ProductCard, ProductPage } from "./types";

type Options = { revalidate?: number; buyerIp?: string };

export async function storefront<T>(query: string, variables: object, { revalidate, buyerIp }: Options = {}): Promise<T> {
  const c = getConfig();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (c.privateToken) {
    headers["Shopify-Storefront-Private-Token"] = c.privateToken;
    if (buyerIp) headers["Shopify-Storefront-Buyer-IP"] = buyerIp;
  } else if (c.publicToken) {
    headers["X-Shopify-Storefront-Access-Token"] = c.publicToken;
  }
  const res = await fetch(`https://${c.domain}/api/${c.apiVersion}/graphql.json`, {
    method: "POST",
    headers,
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(10_000),
    ...(revalidate ? { next: { revalidate } } : { cache: "no-store" as const }),
  });
  if (!res.ok) throw new Error(`Shopify answered ${res.status}. Check the store domain and Storefront API token.`);
  const body = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (body.errors?.length || !body.data) {
    throw new Error(`Shopify API error: ${body.errors?.map((e) => e.message).join("; ") ?? "empty response"}`);
  }
  return body.data;
}

type RawCard = {
  id: string; handle: string; title: string; availableForSale: boolean; featuredImage: Image | null;
  priceRange: { minVariantPrice: Money; maxVariantPrice: { amount: string } };
};
type RawPage = { nodes: RawCard[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } };
type RawProduct = RawCard & {
  description: string;
  images: { nodes: Image[] };
  options: { name: string; optionValues: { name: string }[] }[];
  variants: { nodes: {
    id: string; title: string; availableForSale: boolean; price: Money; compareAtPrice: Money | null;
    selectedOptions: { name: string; value: string }[]; image: Image | null;
  }[] };
};
export type RawCart = {
  id: string; checkoutUrl: string; totalQuantity: number; cost: { subtotalAmount: Money };
  lines: { nodes: {
    id: string; quantity: number; cost: { totalAmount: Money };
    merchandise: { title: string; image: Image | null; product: { title: string; handle: string } };
  }[] };
};

const toCard = (p: RawCard): ProductCard => ({
  id: p.id, handle: p.handle, title: p.title, available: p.availableForSale, image: p.featuredImage,
  price: p.priceRange.minVariantPrice,
  priceVaries: Number(p.priceRange.minVariantPrice.amount) !== Number(p.priceRange.maxVariantPrice.amount),
});
const toPage = (p: RawPage): ProductPage => ({
  products: p.nodes.map(toCard),
  nextCursor: p.pageInfo.hasNextPage ? p.pageInfo.endCursor : null,
});

export function toCart(c: RawCart): Cart {
  return {
    quantity: c.totalQuantity, subtotal: c.cost.subtotalAmount, checkoutUrl: c.checkoutUrl,
    lines: c.lines.nodes.map((l) => ({
      id: l.id, quantity: l.quantity, total: l.cost.totalAmount,
      title: l.merchandise.product.title, handle: l.merchandise.product.handle, image: l.merchandise.image,
      variantTitle: l.merchandise.title === "Default Title" ? null : l.merchandise.title,
    })),
  };
}

export async function listProducts({ collection, query, sort = "featured", after, first = 24 }: ListArgs): Promise<ProductPage> {
  const { country } = getConfig();
  const byPrice = sort.startsWith("price");
  const reverse = sort === "price-desc" || sort === "newest";
  const common = { first, after: after || null, reverse, country };
  // Shopify can't text-search inside a collection, so a search covers the whole store.
  if (collection && !query) {
    const sortKey = byPrice ? "PRICE" : sort === "newest" ? "CREATED" : "COLLECTION_DEFAULT";
    const data = await storefront<{ collection: { products: RawPage } | null }>(
      Q.COLLECTION, { ...common, handle: collection, sortKey }, { revalidate: 60 });
    return data.collection ? toPage(data.collection.products) : { products: [], nextCursor: null };
  }
  const sortKey = byPrice ? "PRICE" : sort === "newest" ? "CREATED_AT" : query ? "RELEVANCE" : "BEST_SELLING";
  const data = await storefront<{ products: RawPage }>(
    Q.PRODUCTS, { ...common, query: query || null, sortKey }, { revalidate: 60 });
  return toPage(data.products);
}

export async function listCollections(): Promise<Collection[]> {
  const data = await storefront<{ collections: { nodes: Collection[] } }>(Q.COLLECTIONS, {}, { revalidate: 300 });
  return data.collections.nodes.filter((c) => c.handle !== "frontpage");
}

export async function getProduct(handle: string): Promise<Product | null> {
  const { country } = getConfig();
  const { product: p } = await storefront<{ product: RawProduct | null }>(Q.PRODUCT, { handle, country }, { revalidate: 60 });
  if (!p) return null;
  const single = p.variants.nodes.length === 1 && p.variants.nodes[0].title === "Default Title";
  return {
    ...toCard(p),
    description: p.description,
    images: p.images.nodes,
    options: single ? [] : p.options.map((o) => ({ name: o.name, values: o.optionValues.map((v) => v.name) })),
    variants: p.variants.nodes.map((v) => ({
      id: v.id, title: v.title, available: v.availableForSale, price: v.price,
      compareAtPrice: v.compareAtPrice, options: single ? [] : v.selectedOptions, image: v.image,
    })),
  };
}

export async function fetchCart(id: string, buyerIp?: string) {
  return (await storefront<{ cart: RawCart | null }>(Q.CART, { id }, { buyerIp })).cart;
}

type Payload = { cart: RawCart | null; userErrors: { message: string }[]; warnings: { message: string }[] };

/** Runs a cart mutation. Returns the new cart and any notice, such as reduced stock. */
export async function mutateCart(
  kind: "create" | "add" | "update", variables: object, buyerIp?: string,
): Promise<{ cart: RawCart; notice: string | null }> {
  const [query, field] = {
    create: [Q.CART_CREATE, "cartCreate"],
    add: [Q.CART_ADD, "cartLinesAdd"],
    update: [Q.CART_UPDATE, "cartLinesUpdate"],
  }[kind];
  const payload = (await storefront<Record<string, Payload>>(query, variables, { buyerIp }))[field];
  if (payload.userErrors.length || !payload.cart) {
    throw new CartError(payload.userErrors[0]?.message ?? "Shopify could not update the cart.");
  }
  return { cart: payload.cart, notice: payload.warnings[0]?.message ?? null };
}

/** An error whose message is safe to show to the shopper. */
export class CartError extends Error {}
