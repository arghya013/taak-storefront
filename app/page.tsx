import Link from "next/link";
import { ProductImage } from "@/components/art";
import { ProductGrid } from "@/components/product-grid";
import { listProducts } from "@/lib/store";

export default async function Home() {
  const [featured, newest] = await Promise.all([listProducts({ first: 5 }), listProducts({ first: 4, sort: "newest" })]);
  return (
    <>
      <section className="wall">
        <div className="wall-copy">
          <h1>Things that earn their place on the shelf</h1>
          <p>Lamps, pots and everyday pieces for the home, made to be used and left out where you can see them.</p>
          <Link className="button" href="/shop">Shop all</Link>
        </div>
        <ul className="niches">
          {featured.products.map((p) => (
            <li key={p.id}>
              <Link href={`/product/${p.handle}`} className="niche">
                <ProductImage image={p.image} art={p.art} title={p.title} eager />
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="section">
        <div className="section-head"><h2>New in</h2><Link href="/shop?sort=newest">See all new items</Link></div>
        {newest.products.length ? <ProductGrid products={newest.products} /> : <p>No products yet. Add some in your Shopify admin and publish them to this storefront.</p>}
      </section>
    </>
  );
}
