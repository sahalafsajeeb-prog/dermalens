import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductDetail } from "@/components/ProductDetail";
import { PRODUCTS, PRODUCTS_BY_ID } from "@/lib/store";

const find = (id: string) => (Object.hasOwn(PRODUCTS_BY_ID, id) ? PRODUCTS_BY_ID[id] : null);

export function generateStaticParams() {
  return PRODUCTS.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/store/[id]">): Promise<Metadata> {
  const p = find((await params).id);
  return { title: p ? `${p.brand} ${p.name}` : "Product not found" };
}

export default function ProductPage({ params }: PageProps<"/store/[id]">) {
  return (
    <Suspense fallback={<div aria-busy="true" className="min-h-[60vh]" />}>
      <Product params={params} />
    </Suspense>
  );
}

async function Product({ params }: { params: Promise<{ id: string }> }) {
  const product = find((await params).id);
  if (!product) notFound();
  return <ProductDetail product={product} />;
}
