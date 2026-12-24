"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { addAction } from "@/app/actions";
import { formatMoney } from "@/lib/format";
import type { Product } from "@/lib/types";
import { ProductImage } from "./art";

export function Purchase({ product }: { product: Product }) {
  const first = product.variants.find((v) => v.available) ?? product.variants[0];
  const [chosen, setChosen] = useState<Record<string, string>>(
    Object.fromEntries(first?.options.map((o) => [o.name, o.value]) ?? []));
  const [picked, setPicked] = useState<number | null>(null);
  const [state, action, pending] = useActionState(addAction, null);

  const match = (choice: Record<string, string>) =>
    product.variants.find((v) => v.options.every((o) => choice[o.name] === o.value));
  const variant = match(chosen);
  const image = (picked !== null ? product.images[picked] : variant?.image) ?? product.image;
  const was = variant?.compareAtPrice;
  const onSale = variant && was && Number(was.amount) > Number(variant.price.amount);

  return (
    <div className="product">
      <div>
        <div className="alcove alcove-large"><ProductImage image={image} art={product.art} title={product.title} width={900} eager /></div>
        {product.images.length > 1 && (
          <div className="thumbs">
            {product.images.map((img, i) => (
              <button key={img.url} type="button" onClick={() => setPicked(i)} aria-label={`Show photo ${i + 1}`} aria-pressed={picked === i}>
                <ProductImage image={img} title="" width={100} />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="product-info">
        <h1>{product.title}</h1>
        <p className="price">
          {formatMoney(variant?.price ?? product.price)}
          {onSale && <s><span className="sr">Was </span>{formatMoney(was)}</s>}
        </p>
        <p className="description">{product.description}</p>
        <form action={action} onSubmit={(event) => {
          // React resets a form after its action, which would show the wrong option as chosen.
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          startTransition(() => action(data));
        }}>
          <input type="hidden" name="variantId" value={variant?.id ?? ""} />
          {product.options.map((option) => (
            <fieldset key={option.name}>
              <legend>{option.name}</legend>
              <div className="choices">
                {option.values.map((value) => {
                  const soldOut = !match({ ...chosen, [option.name]: value })?.available;
                  return (
                    <label key={value} className={soldOut ? "choice sold-out" : "choice"}>
                      <input type="radio" name={`option-${option.name}`} value={value} checked={chosen[option.name] === value}
                        onChange={() => { setChosen({ ...chosen, [option.name]: value }); setPicked(null); }} />
                      <span>{value}{soldOut && <span className="sr"> (sold out)</span>}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
          <div className="buy">
            <label>Quantity <input type="number" name="quantity" min={1} max={99} defaultValue={1} required /></label>
            <button className="button" disabled={!variant?.available || pending}>
              {!variant ? "Not available" : !variant.available ? "Sold out" : pending ? "Adding…" : "Add to cart"}
            </button>
          </div>
          <p role="status" className={state && !state.ok ? "status error" : "status"}>
            {state?.message} {state?.ok && <Link href="/cart">View cart</Link>}
          </p>
        </form>
      </div>
    </div>
  );
}
