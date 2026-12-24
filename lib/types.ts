export type Money = { amount: string; currencyCode: string };
export type Image = {
  url: string;
  altText: string | null;
  /** Which part to keep when the photo is cropped, as a CSS object-position. Default: centre. */
  focus?: string;
};

export type ProductCard = {
  id: string;
  handle: string;
  title: string;
  available: boolean;
  price: Money;
  priceVaries: boolean;
  image: Image | null;
};

export type Variant = {
  id: string;
  title: string;
  available: boolean;
  price: Money;
  compareAtPrice: Money | null;
  options: { name: string; value: string }[];
  image: Image | null;
};

export type Product = ProductCard & {
  description: string;
  images: Image[];
  options: { name: string; values: string[] }[];
  variants: Variant[];
};

export type Collection = { handle: string; title: string };

export type CartLine = {
  id: string;
  quantity: number;
  title: string;
  handle: string;
  variantTitle: string | null;
  total: Money;
  image: Image | null;
};

export type Cart = {
  lines: CartLine[];
  quantity: number;
  subtotal: Money;
  /** Shopify's hosted checkout. Null in demo mode. */
  checkoutUrl: string | null;
};

export type SortKey = "featured" | "price-asc" | "price-desc" | "newest";
export type ProductPage = { products: ProductCard[]; nextCursor: string | null };
export type ListArgs = { collection?: string; query?: string; sort?: SortKey; after?: string; first?: number };
