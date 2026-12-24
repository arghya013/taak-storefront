"use client";

import { useEffect, useRef, useState } from "react";
import type { Image } from "@/lib/types";
import { ProductImage } from "./art";

/** Swipeable photo carousel. `show` is the URL of a photo to jump to, such as the chosen variant's. */
export function Gallery({ images, title, show }: { images: Image[]; title: string; show?: string }) {
  const track = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);

  const go = (index: number) => track.current?.scrollTo({ left: index * track.current.clientWidth });

  useEffect(() => {
    const index = images.findIndex((img) => img.url === show);
    if (index >= 0) go(index);
  }, [images, show]);

  if (images.length < 2) {
    return <div className="alcove alcove-large"><ProductImage image={images[0] ?? null} title={title} width={900} eager /></div>;
  }
  return (
    <section aria-label={`Photos of ${title}`}>
      <div className="alcove alcove-large">
        <ul className="slides" ref={track} tabIndex={0} aria-label="Photos, scroll sideways for more"
          onScroll={(e) => setCurrent(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
          {images.map((img, i) => (
            <li key={img.url}><ProductImage image={img} title={title} width={900} eager={i === 0} /></li>
          ))}
        </ul>
      </div>
      <div className="gallery-nav">
        <button type="button" onClick={() => go(current - 1)} disabled={current === 0} aria-label="Previous photo">‹</button>
        <div className="thumbs">
          {images.map((img, i) => (
            <button key={img.url} type="button" onClick={() => go(i)} aria-label={`Show photo ${i + 1} of ${images.length}`} aria-current={current === i}>
              <ProductImage image={img} title="" width={100} />
            </button>
          ))}
        </div>
        <button type="button" onClick={() => go(current + 1)} disabled={current === images.length - 1} aria-label="Next photo">›</button>
      </div>
    </section>
  );
}
