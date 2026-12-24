import type { Cart, Collection, Image, ListArgs, Product, ProductPage } from "./types";

const inr = (n: number) => ({ amount: n.toFixed(2), currencyCode: "INR" });

type Seed = {
  handle: string; title: string; collection: string; description: string; photo: Image;
  option?: string; variants: [name: string, price: number, available?: boolean][]; was?: number;
};

// Free photos from Unsplash. README.md links to each one.
const photo = (id: string, altText: string, focus?: string): Image =>
  ({ url: `https://images.unsplash.com/photo-${id}`, altText, focus });

// Oldest first, so "newest" is this list reversed.
const seeds: Seed[] = [
  { handle: "brass-oil-lamp", title: "Brass oil lamp", collection: "light",
    photo: photo("1775427528127-a66ce3bb2bcb", "Standing brass oil lamp with two wicks burning", "78% 50%"),
    description: "A solid brass standing lamp with a shallow bowl for several wicks. It takes cotton wicks and any cooking oil. Wipe with tamarind or lemon to bring the shine back. Never leave it burning unattended.",
    option: "Size", variants: [["Small", 640], ["Large", 1150]] },
  { handle: "steel-canister", title: "Steel canister", collection: "kitchen",
    photo: photo("1611934786075-ae0e7ca63dcf", "Brushed steel canister with a clip lid on a shelf", "47% 50%"),
    description: "Brushed stainless steel with a clip-down lid that keeps tea, coffee or dal dry. Holds about 1 litre. Hand wash and dry straight away.",
    variants: [["Default", 790]], was: 950 },
  { handle: "enamel-mug", title: "Enamel mug", collection: "kitchen",
    photo: photo("1530234827832-13cbf19d109f", "Dark blue enamel mug with white speckles", "22% 50%"),
    description: "Speckled blue enamel over steel, light enough for a balcony or a campsite. The metal gets hot, so give the chai a minute. Not for the microwave.",
    option: "Size", variants: [["300 ml", 420], ["450 ml", 520], ["600 ml", 620, false]] },
  { handle: "terracotta-planter", title: "Terracotta planter", collection: "living",
    photo: photo("1547516508-e910d368d995", "Snake plant in a plain terracotta pot", "92% 50%"),
    description: "An unglazed clay pot with a drainage hole. The clay breathes, which suits tulsi, aloe and most herbs. The plant is not included.",
    option: "Size", variants: [["12 cm", 380], ["18 cm", 620]] },
  { handle: "cotton-cushion", title: "Cotton cushion cover", collection: "living",
    photo: photo("1629949009765-40fc74c9ec21", "Plain white cushion on a grey sofa"),
    description: "Plain white cotton with a hidden zip. Fits a 45 cm pad, which is not included. Wash with whites.",
    variants: [["Default", 890]] },
  { handle: "seagrass-basket", title: "Seagrass basket", collection: "living",
    photo: photo("1586802005224-03286636cbca", "Woven belly basket with two plaited handles", "50% 75%"),
    description: "Hand-woven seagrass with two plaited handles. Push the top down for a shallow basket or pull it up for a tall one. Good for blankets, onions or whatever collects by the door.",
    option: "Size", variants: [["Medium", 750], ["Large", 1050]] },
  { handle: "wall-clock", title: "Silent wall clock", collection: "living",
    photo: photo("1563861826100-9cb868fdbe1c", "Round white wall clock with a black rim"),
    description: "A 28 cm clock with a sweeping second hand, so it never ticks. Runs on one AA battery, not included.",
    variants: [["Default", 1650, false]] },
  { handle: "copper-kettle", title: "Copper kettle", collection: "kitchen",
    photo: photo("1760472207168-ab3f7a8b20d6", "Old copper kettle with brass handles", "38% 50%"),
    description: "A hammered copper kettle with brass handles and a long spout. Sold as a display piece, not for heating or drinking water.",
    variants: [["Default", 2480]] },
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
    id: `demo-${s.handle}`, handle: s.handle, title: s.title, collection: s.collection,
    description: s.description, image: s.photo, images: [s.photo], variants,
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
      total: inr(total), image: found.product.image,
    }];
  });
  return {
    lines: cartLines, subtotal: inr(subtotal), checkoutUrl: null,
    quantity: cartLines.reduce((n, l) => n + l.quantity, 0),
  };
}
