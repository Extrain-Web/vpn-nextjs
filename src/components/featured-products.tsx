"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Product } from "@/types/product";
import ProductModal from "@/components/product-modal";
import ProductCard, { PRODUCT_GRID } from "@/components/product-card";

/** Optional "Popular" section. Pass the live catalog (e.g. from listPublicProducts()). */
export default function FeaturedProducts({ products }: { products: Product[] }) {
  const [activeModalProduct, setActiveModalProduct] = useState<Product | null>(null);
  const featuredItems = products.filter((p) => p.isPopular).slice(0, 10);
  if (!featuredItems.length) return null;

  return (
    <section className="w-full py-14 sm:py-20">
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-blue-600">Popular</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Best-selling accounts</h2>
            <p className="mt-2 text-sm text-slate-500 sm:text-base">
              Our most requested VPNs, proxies and verified accounts with instant delivery.
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 self-start text-sm font-semibold text-blue-600 hover:text-blue-700 sm:self-auto"
          >
            <span>View all {products.length} products</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className={`mt-8 ${PRODUCT_GRID}`}>
          {featuredItems.map((product) => (
            <ProductCard key={product.id} product={product} onOpen={setActiveModalProduct} />
          ))}
        </div>
      </div>

      <ProductModal product={activeModalProduct} onClose={() => setActiveModalProduct(null)} />
    </section>
  );
}
