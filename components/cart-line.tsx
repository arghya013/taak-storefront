"use client";

import Link from "next/link";
import { useActionState } from "react";
import { quantityAction } from "@/app/actions";
import { formatMoney } from "@/lib/format";
import type { CartLine } from "@/lib/types";
import { ProductImage } from "./art";

export function CartLineRow({ line }: { line: CartLine }) {
  const [state, action, pending] = useActionState(quantityAction, null);
  return (
    <li className="line" aria-busy={pending}>
      <Link href={`/product/${line.handle}`} className="alcove" tabIndex={-1} aria-hidden="true">
        <ProductImage image={line.image} art={line.art} title={line.title} width={160} />
      </Link>
      <div>
        <Link href={`/product/${line.handle}`} className="line-title">{line.title}</Link>
        {line.variantTitle && <p className="muted">{line.variantTitle}</p>}
        <form action={action} className="stepper">
          <input type="hidden" name="lineId" value={line.id} />
          <button name="quantity" value={line.quantity - 1} disabled={pending} aria-label={`Remove one ${line.title}`}>−</button>
          <span aria-label="Quantity">{line.quantity}</span>
          <button name="quantity" value={line.quantity + 1} disabled={pending || line.quantity >= 99} aria-label={`Add one ${line.title}`}>+</button>
          <button name="quantity" value={0} disabled={pending} className="text-button">Remove</button>
        </form>
        {state && <p role="status" className={state.ok ? "status" : "status error"}>{state.message}</p>}
      </div>
      <strong>{formatMoney(line.total)}</strong>
    </li>
  );
}
