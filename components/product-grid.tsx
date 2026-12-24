import Link from "next/link";
import { formatMoney } from "@/lib/format";
import type { ProductCard } from "@/lib/types";
import { ProductImage } from "./art";

export function ProductGrid({ products }: { products: ProductCard[] }) {
  return (
    <ul className="grid">
      {products.map((p) => (
        <li key={p.id}>
          <Link href={`/product/${p.handle}`} className="item">
            <span className="alcove"><ProductImage image={p.image} art={p.art} title={p.title} /></span>
            <span className="item-title">{p.title}</span>
            <span className="item-price">
              {p.available ? `${p.priceVaries ? "From " : ""}${formatMoney(p.price)}` : "Sold out"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
