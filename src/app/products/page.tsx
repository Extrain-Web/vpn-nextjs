import React, { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import CategoryProductFilter from "@/components/category-product-filter";
import ProductsSkeleton from "@/components/products-skeleton";
import Footer from "@/components/footer";
import { ChevronRight, LayoutGrid } from "lucide-react";
import { listCategories, listPublicProducts } from "@/lib/server/catalog";

async function CategoriesBadge() {
  await connection();
  const count = listCategories().length;
  return <span>{count} {count === 1 ? "category" : "categories"}</span>;
}

async function ProductsCatalog() {
  await connection();
  const products = listPublicProducts();
  const categories = listCategories().map((c) => c.name);
  return <CategoryProductFilter initialProducts={products} categories={categories} />;
}

export default function ProductsPage() {
  return (
    <div className="w-full min-h-screen bg-slate-50 flex flex-col justify-between">
      <div>
        {/* PAGE HEADER */}
        <div className="w-full bg-white border-b border-slate-200">
          <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-20 py-8 sm:py-10">
            <nav className="flex items-center gap-1.5 text-sm text-slate-500">
              <Link href="/" className="hover:text-slate-900 transition-colors">
                Home
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-slate-900 font-medium">Products</span>
            </nav>

            <div className="mt-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="max-w-2xl">
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">All products</h1>
                <p className="mt-2 text-sm sm:text-base text-slate-500">
                  VPN accounts, private proxies, USA texting apps and verified social accounts. Pick a category or search below.
                </p>
              </div>

              <div className="inline-flex items-center gap-2 self-start sm:self-auto shrink-0 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-700">
                <LayoutGrid className="h-4 w-4 text-slate-500" />
                <Suspense fallback={<span>Live inventory</span>}>
                  <CategoriesBadge />
                </Suspense>
              </div>
            </div>
          </div>
        </div>

        {/* DEDICATED CATEGORY-WISE FILTER SYSTEM */}
        <div className="py-8 sm:py-10">
          <Suspense fallback={<ProductsSkeleton />}>
            <ProductsCatalog />
          </Suspense>
        </div>
      </div>

      {/* FOOTER */}
      <Footer />
    </div>
  );
}
