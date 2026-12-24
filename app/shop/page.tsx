import type { Metadata } from "next";
import Link from "next/link";
import { ProductGrid } from "@/components/product-grid";
import { parseSort } from "@/lib/format";
import { listCollections, listProducts } from "@/lib/store";

export const metadata: Metadata = { title: "Shop" };
const text = (v: string | string[] | undefined) => (typeof v === "string" ? v.slice(0, 500) : "");

export default async function Shop({ searchParams }: PageProps<"/shop">) {
  const params = await searchParams;
  const q = text(params.q).trim();
  const collection = q ? "" : text(params.collection);
  const sort = parseSort(params.sort);
  const [page, collections] = await Promise.all([
    listProducts({ query: q, collection, sort, after: text(params.after) }), listCollections(),
  ]);
  const title = q ? `Results for “${q}”` : collections.find((c) => c.handle === collection)?.title ?? "Everything";
  const next = new URLSearchParams({ ...(q && { q }), ...(collection && { collection }), sort, after: page.nextCursor ?? "" });

  return (
    <section className="section">
      <div className="section-head">
        <h1>{title}</h1>
        <form className="sort">
          {q && <input type="hidden" name="q" value={q} />}
          {collection && <input type="hidden" name="collection" value={collection} />}
          <label>Sort by{" "}
            <select name="sort" defaultValue={sort} key={sort}>
              <option value="featured">Featured</option>
              <option value="newest">Newest</option>
              <option value="price-asc">Price, low to high</option>
              <option value="price-desc">Price, high to low</option>
            </select>
          </label>
          <button className="button button-quiet">Sort</button>
        </form>
      </div>
      {page.products.length
        ? <ProductGrid products={page.products} />
        : <p>Nothing matches. Try a shorter word, or <Link href="/shop">browse everything</Link>.</p>}
      {page.nextCursor && <p className="more"><Link className="button button-quiet" href={`/shop?${next}`}>Next page</Link></p>}
    </section>
  );
}
