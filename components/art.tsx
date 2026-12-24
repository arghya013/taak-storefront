import type { Image } from "@/lib/types";
import { sized } from "@/lib/format";

export function ProductImage({ image, title, width = 600, eager = false }: {
  image: Image | null; title: string; width?: number; eager?: boolean;
}) {
  if (!image) return title ? <span className="no-photo">No photo yet</span> : null;
  return (
    <img className="photo" src={sized(image.url, width)} srcSet={`${sized(image.url, width)} 1x, ${sized(image.url, width * 2)} 2x`}
      alt={image.altText || title} style={{ objectPosition: image.focus }} loading={eager ? "eager" : "lazy"} />
  );
}
