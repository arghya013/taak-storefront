import Link from "next/link";
export default function NotFound() {
  return <section className="section"><h1>This page isn’t here</h1><p>The item may have been removed. <Link href="/shop">Browse everything</Link>.</p></section>;
}
