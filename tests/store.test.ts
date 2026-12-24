import { afterEach, expect, test, vi } from "vitest";
import { getConfig } from "../lib/config";
import { addDemoLine, demoCart, demoList, demoProduct, parseDemoLines, setDemoLine } from "../lib/demo";
import { formatMoney, parseQuantity, sized } from "../lib/format";
import { CartError, listProducts, mutateCart, toCart, type RawCart } from "../lib/shopify";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

const reply = (body: unknown, status = 200) => {
  const mock = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", mock);
  return mock;
};
const live = () => {
  vi.stubEnv("SHOPIFY_STORE_DOMAIN", "test-shop.myshopify.com");
  vi.stubEnv("SHOPIFY_STOREFRONT_PRIVATE_TOKEN", "secret");
};

test("demo cart adds, merges, updates and totals", () => {
  let lines = addDemoLine([], "demo-enamel-mug-300-ml", 2);
  lines = addDemoLine(lines, "demo-enamel-mug-300-ml", 1);
  expect(demoCart(lines)).toMatchObject({ quantity: 3, subtotal: { amount: "1260.00" } });
  expect(setDemoLine(lines, "demo-enamel-mug-300-ml", 0)).toEqual([]);
  expect(() => addDemoLine([], "demo-enamel-mug-600-ml", 1)).toThrow("sold out");
});

test("tampered cart cookies are ignored", () => {
  expect(parseDemoLines("nonsense")).toEqual([]);
  expect(parseDemoLines('[["fake",1],["demo-steel-canister-default",-5]]')).toEqual([]);
});

test("search and sort", () => {
  expect(demoList({ query: "copper" }).products.map((p) => p.handle)).toEqual(["copper-kettle"]);
  const prices = demoList({ sort: "price-asc" }).products.map((p) => Number(p.price.amount));
  expect(prices).toEqual(prices.toSorted((a, b) => a - b));
});

test("every demo product has several different photos", () => {
  for (const { handle } of demoList({}).products) {
    const urls = demoProduct(handle)!.images.map((img) => sized(img.url, 900));
    expect(new Set(urls).size, handle).toBeGreaterThanOrEqual(3);
  }
});

test("each image CDN gets its own resize parameter", () => {
  expect(sized("https://images.unsplash.com/photo-1", 300)).toContain("?w=300");
  expect(sized("https://cdn.shopify.com/a.jpg?v=1", 300)).toBe("https://cdn.shopify.com/a.jpg?v=1&width=300");
});

test("input parsing and money", () => {
  expect(["3", "0", "-1", "1.5", "100", ""].map(parseQuantity)).toEqual([3, 0, null, null, null, null]);
  expect(formatMoney({ amount: "125000.0", currencyCode: "INR" })).toBe("₹1,25,000");
});

test("a bad store domain is rejected, so the token can't go elsewhere", () => {
  vi.stubEnv("SHOPIFY_STORE_DOMAIN", "evil.com/x.myshopify.com");
  expect(() => getConfig()).toThrow("must look like");
});

test("live product list calls Shopify with the token and maps the result", async () => {
  live();
  const mock = reply({ data: { products: {
    nodes: [{ id: "1", handle: "a", title: "A", availableForSale: true, featuredImage: null,
      priceRange: { minVariantPrice: { amount: "10.0", currencyCode: "INR" }, maxVariantPrice: { amount: "20.0" } } }],
    pageInfo: { hasNextPage: true, endCursor: "c1" } } } });
  const page = await listProducts({ sort: "price-desc" });
  expect(page).toMatchObject({ nextCursor: "c1", products: [{ handle: "a", priceVaries: true }] });
  const [url, init] = mock.mock.calls[0];
  expect(url).toBe("https://test-shop.myshopify.com/api/2026-10/graphql.json");
  expect(init.headers).toMatchObject({ "Shopify-Storefront-Private-Token": "secret" });
  expect(JSON.parse(init.body as string).variables).toMatchObject({ sortKey: "PRICE", reverse: true });
});

const cart: RawCart = {
  id: "gid://shopify/Cart/1", checkoutUrl: "https://test-shop.myshopify.com/cart/c/1", totalQuantity: 1,
  cost: { subtotalAmount: { amount: "10.0", currencyCode: "INR" } },
  lines: { nodes: [{ id: "l1", quantity: 1, cost: { totalAmount: { amount: "10.0", currencyCode: "INR" } },
    merchandise: { title: "Default Title", image: null, product: { title: "A", handle: "a" } } }] },
};

test("live cart maps the checkout link and passes on stock warnings", async () => {
  live();
  reply({ data: { cartLinesAdd: { cart, userErrors: [], warnings: [{ message: "Only 1 left" }] } } });
  const result = await mutateCart("add", {});
  expect(result.notice).toBe("Only 1 left");
  expect(toCart(result.cart)).toMatchObject({ checkoutUrl: cart.checkoutUrl, lines: [{ variantTitle: null }] });
});

test("live cart errors reach the shopper; API failures throw", async () => {
  live();
  reply({ data: { cartCreate: { cart: null, userErrors: [{ message: "Variant not found" }], warnings: [] } } });
  await expect(mutateCart("create", {})).rejects.toBeInstanceOf(CartError);
  reply({}, 401);
  await expect(listProducts({})).rejects.toThrow("401");
});
