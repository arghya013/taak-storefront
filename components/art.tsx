import type { ArtKind, Image } from "@/lib/types";
import { sized } from "@/lib/format";

// Every drawing stands on y=200, so items sit level on the shelf.
const drawings: Record<ArtKind, React.ReactNode> = {
  lamp: <><path d="M100 72c-13 17-15 26 0 38 15-12 13-21 0-38Z" fill="#ffd36b" /><path d="M100 88c-5 8-6 13 0 18 6-5 5-10 0-18Z" fill="#fff4cf" />
    <path d="M42 112h116c-4 27-26 40-58 40s-54-13-58-40Z" fill="#d79a2b" /><path d="M42 112h116l-2 9H44Z" fill="#f0bd52" /><path d="M91 151h18l5 30H86Z" fill="#b97e1c" /><path d="M64 200c2-14 15-20 36-20s34 6 36 20Z" fill="#d79a2b" /><ellipse cx="100" cy="165" rx="15" ry="5" fill="#f0bd52" /></>,
  tiffin: <><path d="M62 74V52c0-12 8-17 18-17h40c10 0 18 5 18 17v22" fill="none" stroke="#7f929e" strokeWidth="7" />
    {[72, 114, 156].map((y) => <g key={y}><rect x="52" y={y} width="96" height="44" rx="6" fill="#bccbd3" /><rect x="60" y={y + 6} width="13" height="31" rx="5" fill="#eaf1f4" /><rect x="50" y={y} width="100" height="7" rx="3" fill="#8fa3ae" /></g>)}
    <path d="M57 73c4-13 20-17 43-17s39 4 43 17Z" fill="#d3dee3" /><path d="M47 76v116M153 76v116" stroke="#7f929e" strokeWidth="6" strokeLinecap="round" /></>,
  mug: <><path d="M138 122c30-6 38 40-4 46" fill="none" stroke="#4a78bd" strokeWidth="13" /><path d="M52 100h90l-6 88c-1 8-6 12-14 12H72c-8 0-13-4-14-12Z" fill="#5c8bd0" /><path d="M52 100h90l-2 26c-14 12-22-4-36 5-16 10-28-8-50-2Z" fill="#ecf0ea" /><ellipse cx="97" cy="100" rx="45" ry="9" fill="#ccd4cf" /><ellipse cx="97" cy="101" rx="37" ry="6" fill="#8a5a34" /></>,
  planter: <><g fill="#3f7d52"><path d="M100 130C64 120 58 84 60 60c28 6 44 34 40 70Z" /><path d="M100 130c36-8 44-42 42-66-28 6-46 32-42 66Z" fill="#569867" /><path d="M100 132C82 98 88 60 101 36c15 24 18 62-1 96Z" fill="#6fb07d" /></g>
    <path d="M58 136h84l-10 50H68Z" fill="#bd6240" /><rect x="52" y="124" width="96" height="17" rx="3" fill="#d47a55" /><path d="M58 186h84l-6 14H64Z" fill="#a04f31" /></>,
  cushion: <><path d="M34 92c22 7 110 7 132 0 6 25 6 79 0 104-24 6-108 6-132 0-6-25-6-79 0-104Z" fill="#e5a02a" /><g stroke="#fbf1d8" strokeWidth="5" fill="none"><path d="M32 118c40 5 96 5 136 0M31 170c40 5 98 5 138 0" /></g><path d="m34 145 17-14 17 14 16-14 16 14 16-14 16 14 17-14 17 14" fill="none" stroke="#1f3f73" strokeWidth="6" /></>,
  basket: <><path d="M64 112c0-42 24-42 28-8M108 104c4-34 28-34 28 8" fill="none" stroke="#8d6a35" strokeWidth="8" /><path d="M38 108h124l-13 82c-2 7-6 10-12 10H63c-6 0-10-3-12-10Z" fill="#c69d5d" /><g stroke="#9c773f" strokeWidth="4" fill="none" strokeDasharray="11 6"><path d="M43 127h114M45 143h110M48 159h104M50 175h100M53 190h94" /></g><rect x="34" y="102" width="132" height="13" rx="6" fill="#ddb877" /></>,
  clock: <><circle cx="100" cy="126" r="72" fill="#1f3f73" /><circle cx="100" cy="126" r="61" fill="#f7faf9" />{Array.from({ length: 12 }, (_, i) => <path key={i} d="M100 73v9" stroke="#1f3f73" strokeWidth={i % 3 ? 3 : 6} transform={`rotate(${i * 30} 100 126)`} />)}
    <path d="M100 126 74 106M100 126l28-32" stroke="#1f3f73" strokeWidth="6" strokeLinecap="round" /><path d="M100 138V84" stroke="#e5a02a" strokeWidth="3" /><circle cx="100" cy="126" r="5" fill="#e5a02a" /></>,
  bottle: <><rect x="84" y="36" width="32" height="20" rx="4" fill="#8f4a26" /><path d="M86 56h28v14c0 12 22 14 22 34v84c0 8-5 12-12 12H76c-7 0-12-4-12-12v-84c0-20 22-22 22-34Z" fill="#c87343" /><path d="M76 108c0-10 7-14 11-20v100H76Z" fill="#eaa678" /><path d="M64 122h72M64 180h72" stroke="#a4562e" strokeWidth="4" /></>,
};

export function ProductImage({ image, art, title, width = 600, eager = false }: {
  image: Image | null; art?: ArtKind; title: string; width?: number; eager?: boolean;
}) {
  if (image) {
    return (
      <img className="photo" src={sized(image.url, width)} srcSet={`${sized(image.url, width)} 1x, ${sized(image.url, width * 2)} 2x`}
        alt={image.altText || title} loading={eager ? "eager" : "lazy"} />
    );
  }
  return (
    <svg className="art" viewBox="0 0 200 200" role="img" aria-label={title}>
      {art ? drawings[art] : null}
    </svg>
  );
}
