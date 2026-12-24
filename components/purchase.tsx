"use client";

import Link from "next/link";
import { startTransition, useActionState, useMemo, useState } from "react";
import { addAction } from "@/app/actions";
import { formatMoney } from "@/lib/format";
import type { Product } from "@/lib/types";
import { Gallery } from "./gallery";

export function Purchase({ product }: { product: Product }) {
  const first = product.variants.find((v) => v.available) ?? product.variants[0];
  const [chosen, setChosen] = useState<Record<string, string>>(
    Object.fromEntries(first?.options.map((o) => [o.name, o.value]) ?? []));
  // Product photos first, then any variant photo that isn't already among them.
  const photos = useMemo(() => {
    const all = [...product.images, ...product.variants.flatMap((v) => v.image ?? [])];
    return all.filter((img, i) => all.findIndex((other) => other.url === img.url) === i);
  }, [product]);
  const [state, action, pending] = useActionState(addAction, null);

  const match = (choice: Record<string, string>) =>
    product.variants.find((v) => v.options.every((o) => choice[o.name] === o.value));
  const variant = match(chosen);
  const was = variant?.compareAtPrice;
  const onSale = variant && was && Number(was.amount) > Number(variant.price.amount);

  return (
    <div className="product">
      <Gallery images={photos} title={product.title} show={variant?.image?.url} />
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
                        onChange={() => setChosen({ ...chosen, [option.name]: value })} />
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
