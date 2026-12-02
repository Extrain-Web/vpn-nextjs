"use client";

import React, { useMemo, useState } from "react";
import { PackageSearch } from "lucide-react";
import { Product } from "@/types/product";
import ProductModal from "@/components/product-modal";
import ProductCard, { PRODUCT_GRID } from "@/components/product-card";
import { useCatalog } from "@/hooks/use-catalog";

/**
 * Home page catalog: one section per category (in the order set in the admin panel),
 * each with the category name as its heading. The /products page is the flat grid.
 */
export default function ProductShowcase({
  initialProducts,
  categories,
}: {
  initialProducts: Product[];
  categories: string[];
}) {
  const { products, categories: categoryNames, refresh } = useCatalog(initialProducts, categories);
  const [activeModalProduct, setActiveModalProduct] = useState<Product | null>(null);

  const sections = useMemo(() => {
    const listed = categoryNames.map((name) => ({ name, items: products.filter((p) => p.category === name) }));
    const other = products.filter((p) => !categoryNames.includes(p.category));
    return [...listed, { name: "Other", items: other }].filter((s) => s.items.length > 0);
  }, [products, categoryNames]);

  // Keep the open modal in sync with fresh stock numbers
  const modalProduct = activeModalProduct
    ? products.find((p) => p.id === activeModalProduct.id) ?? activeModalProduct
    : null;

  return (
    <section className="w-full py-10 sm:py-14" id="products">
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-20">
        {sections.length > 0 ? (
          <div className="space-y-12">
            {sections.map((section) => (
              <div key={section.name}>
                <h2 className="border-b border-slate-200 pb-3 text-lg font-semibold text-slate-900">{section.name}</h2>
                <div className={`mt-5 ${PRODUCT_GRID}`}>
                  {section.items.map((product) => (
                    <ProductCard key={product.id} product={product} onOpen={setActiveModalProduct} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-slate-200 bg-white p-12 text-center">
            <PackageSearch className="mx-auto h-8 w-8 text-slate-300" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">No products yet</h3>
            <p className="mt-1 text-sm text-slate-500">New stock is added regularly. Please check back soon.</p>
          </div>
        )}
      </div>

      {/* PRODUCT MODAL */}
      <ProductModal product={modalProduct} onClose={() => setActiveModalProduct(null)} onPurchased={refresh} />
    </section>
  );
}
