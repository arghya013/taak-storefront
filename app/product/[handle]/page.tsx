import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Purchase } from "@/components/purchase";
import { getProduct } from "@/lib/store";

export async function generateMetadata({ params }: PageProps<"/product/[handle]">): Promise<Metadata> {
  const product = await getProduct((await params).handle);
  return product ? { title: product.title, description: product.description.slice(0, 155) } : {};
}

export default async function ProductPage({ params }: PageProps<"/product/[handle]">) {
  const product = await getProduct((await params).handle);
  if (!product) notFound();
  return <section className="section"><Purchase key={product.id} product={product} /></section>;
}
