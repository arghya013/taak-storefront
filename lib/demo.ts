import type { ArtKind, Cart, Collection, ListArgs, Product, ProductPage } from "./types";

const inr = (n: number) => ({ amount: n.toFixed(2), currencyCode: "INR" });

type Seed = {
  handle: string; title: string; art: ArtKind; collection: string; description: string;
  option?: string; variants: [name: string, price: number, available?: boolean][]; was?: number;
};

// Oldest first, so "newest" is this list reversed.
const seeds: Seed[] = [
  { handle: "brass-oil-lamp", title: "Brass oil lamp", art: "lamp", collection: "light",
    description: "A solid brass lamp with a wide, steady base. It takes a cotton wick and any cooking oil, and burns for about four hours on one fill. Wipe with tamarind or lemon to bring the shine back.",
    option: "Size", variants: [["Small", 640], ["Large", 1150]] },
  { handle: "steel-tiffin", title: "Three-tier tiffin", art: "tiffin", collection: "kitchen",
    description: "Three stacked steel boxes held by a side clamp, so dal stays in its own tier. Dishwasher safe. Each tier holds 400 ml.",
    variants: [["Default", 1290]], was: 1490 },
  { handle: "stoneware-mug", title: "Stoneware mug", art: "mug", collection: "kitchen",
    description: "A thick-walled mug that keeps chai hot while you finish the paper. Holds 300 ml. Safe in the microwave and dishwasher.",
    option: "Glaze", variants: [["Indigo", 420], ["Marigold", 420], ["Rice white", 420, false]] },
  { handle: "terracotta-planter", title: "Footed planter", art: "planter", collection: "living",
    description: "An unglazed clay pot with a drainage hole and a saucer. The clay breathes, which suits tulsi, aloe and most herbs.",
    option: "Size", variants: [["12 cm", 380], ["18 cm", 620]] },
  { handle: "handloom-cushion", title: "Handloom cushion cover", art: "cushion", collection: "living",
    description: "Heavy cotton woven on a pit loom, with a hidden zip. Fits a 45 cm pad, which is not included. Wash cold with similar colours.",
    variants: [["Default", 890]] },
  { handle: "jute-basket", title: "Jute basket", art: "basket", collection: "living",
    description: "Braided jute with two stitched handles. Folds flat when empty. Good for blankets, onions or whatever collects by the door.",
    option: "Size", variants: [["Medium", 750], ["Large", 1050]] },
  { handle: "wall-clock", title: "Silent wall clock", art: "clock", collection: "living",
    description: "A 28 cm clock with a sweeping second hand, so it never ticks. Runs on one AA battery, not included.",
    variants: [["Default", 1650, false]] },
  { handle: "copper-bottle", title: "Copper water bottle", art: "bottle", collection: "kitchen",
    description: "A seamless copper bottle with a screw lid and a food-safe seal. Holds 900 ml of water. Not for juice, milk or anything hot.",
    variants: [["Default", 980]] },
];

export const demoCollections: Collection[] = [
  { handle: "kitchen", title: "Kitchen" },
  { handle: "light", title: "Light" },
  { handle: "living", title: "Living" },
];

const products: (Product & { collection: string })[] = seeds.map((s) => {
  const variants = s.variants.map(([name, price, available = true]) => ({
    id: `demo-${s.handle}-${name.toLowerCase().replace(/\s+/g, "-")}`,
    title: s.option ? name : "Default Title",
    available,
    price: inr(price),
    compareAtPrice: s.was ? inr(s.was) : null,
    options: s.option ? [{ name: s.option, value: name }] : [],
    image: null,
  }));
  const prices = s.variants.map((v) => v[1]);
  return {
    id: `demo-${s.handle}`, handle: s.handle, title: s.title, art: s.art, collection: s.collection,
    description: s.description, image: null, images: [], variants,
    available: variants.some((v) => v.available),
    price: inr(Math.min(...prices)),
    priceVaries: new Set(prices).size > 1,
    options: s.option ? [{ name: s.option, values: s.variants.map((v) => v[0]) }] : [],
  };
});

export function demoList({ collection, query, sort = "featured", first = 24 }: ListArgs): ProductPage {
  const q = query?.trim().toLowerCase();
  let list = products.filter((p) =>
    (!collection || p.collection === collection) &&
    (!q || `${p.title} ${p.description}`.toLowerCase().includes(q)));
  const price = (p: Product) => Number(p.price.amount);
  if (sort === "price-asc") list = list.toSorted((a, b) => price(a) - price(b));
  if (sort === "price-desc") list = list.toSorted((a, b) => price(b) - price(a));
  if (sort === "newest") list = list.toReversed();
  return { products: list.slice(0, first), nextCursor: null };
}

export const demoProduct = (handle: string): Product | null => products.find((p) => p.handle === handle) ?? null;

// The demo cart lives entirely in a cookie: [[variantId, quantity], ...]
export type DemoLines = [id: string, quantity: number][];

const findVariant = (id: string) => {
  for (const product of products) {
    const variant = product.variants.find((v) => v.id === id);
    if (variant) return { product, variant };
  }
  return null;
};

export function parseDemoLines(raw: string | undefined): DemoLines {
  try {
    const data: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(data)) return [];
    return data.filter((l): l is [string, number] =>
      Array.isArray(l) && typeof l[0] === "string" && findVariant(l[0]) !== null &&
      Number.isInteger(l[1]) && l[1] > 0 && l[1] <= 99);
  } catch {
    return [];
  }
}

export function addDemoLine(lines: DemoLines, id: string, quantity: number): DemoLines {
  if (!findVariant(id)?.variant.available) throw new Error("This item is sold out.");
  const current = lines.find((l) => l[0] === id)?.[1] ?? 0;
  const next = Math.min(99, current + quantity);
  return current ? setDemoLine(lines, id, next) : [...lines, [id, next]];
}

export const setDemoLine = (lines: DemoLines, id: string, quantity: number): DemoLines =>
  lines.map((l): DemoLines[number] => (l[0] === id ? [id, quantity] : l)).filter((l) => l[1] > 0);

export function demoCart(lines: DemoLines): Cart {
  let subtotal = 0;
  const cartLines = lines.flatMap(([id, quantity]) => {
    const found = findVariant(id);
    if (!found) return [];
    const total = Number(found.variant.price.amount) * quantity;
    subtotal += total;
    return [{
      id, quantity, title: found.product.title, handle: found.product.handle,
      variantTitle: found.variant.title === "Default Title" ? null : found.variant.title,
      total: inr(total), image: null, art: found.product.art,
    }];
  });
  return {
    lines: cartLines, subtotal: inr(subtotal), checkoutUrl: null,
    quantity: cartLines.reduce((n, l) => n + l.quantity, 0),
  };
}
