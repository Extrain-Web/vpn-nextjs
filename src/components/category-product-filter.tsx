"use client";

import React, { useState, useMemo, useRef } from "react";
import { Product } from "@/types/product";
import ProductModal from "@/components/product-modal";
import ProductCard, { PRODUCT_GRID_WITH_SIDEBAR } from "@/components/product-card";
import Pagination, { PRODUCTS_PER_PAGE, scrollToTopOf, usePaged } from "@/components/pagination";
import { useCatalog } from "@/hooks/use-catalog";
import { Search, Filter, ArrowUpDown, X, SlidersHorizontal } from "lucide-react";

type SortKey = "featured" | "price-asc" | "price-desc" | "stock";

export default function CategoryProductFilter({
  initialProducts,
  categories,
}: {
  initialProducts: Product[];
  categories: string[];
}) {
  const { products: allProducts, categories: categoryNames, refresh } = useCatalog(initialProducts, categories);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortKey>("featured");
  const [activeModalProduct, setActiveModalProduct] = useState<Product | null>(null);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const categoriesList = useMemo(() => ["All", ...categoryNames], [categoryNames]);

  // Compute category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: allProducts.length };
    allProducts.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    return counts;
  }, [allProducts]);

  // Filtered & sorted products
  const filteredProducts = useMemo(() => {
    const q = searchQuery.toLowerCase();
    const result = allProducts.filter((item) => {
      const matchesCategory = selectedCategory === "All" || item.category.toLowerCase() === selectedCategory.toLowerCase();
      const matchesSearch =
        item.name.toLowerCase().includes(q) || item.brand.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
      const matchesStock = inStockOnly ? item.stock > 0 : true;
      return matchesCategory && matchesSearch && matchesStock;
    });

    if (sortBy === "price-asc") result.sort((a, b) => a.priceNGN - b.priceNGN);
    else if (sortBy === "price-desc") result.sort((a, b) => b.priceNGN - a.priceNGN);
    else if (sortBy === "stock") result.sort((a, b) => b.stock - a.stock);
    else result.sort((a, b) => (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0));

    return result;
  }, [allProducts, selectedCategory, searchQuery, inStockOnly, sortBy]);

  // One mixed grid (like any e-commerce store), 20 products per page
  const gridTop = useRef<HTMLDivElement>(null);
  const { page, setPage, totalPages, pageItems } = usePaged(
    filteredProducts,
    PRODUCTS_PER_PAGE,
    `${selectedCategory}|${searchQuery}|${inStockOnly}|${sortBy}`
  );
  const goToPage = (p: number) => {
    setPage(p);
    scrollToTopOf(gridTop.current);
  };

  const resetAll = () => {
    setSelectedCategory("All");
    setSearchQuery("");
    setInStockOnly(false);
  };

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-20">
      {/* MOBILE: horizontal category chips */}
      <div className="lg:hidden -mx-4 mb-5 flex items-center gap-2 overflow-x-auto px-4 pb-1 select-none">
        {categoriesList.map((cat) => {
          const isSelected = selectedCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
                isSelected
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span>{cat}</span>
              <span className={`text-xs ${isSelected ? "text-blue-100" : "text-slate-400"}`}>{categoryCounts[cat] || 0}</span>
            </button>
          );
        })}
      </div>

      <div className="flex items-start gap-8">
        {/* DESKTOP SIDEBAR */}
        <aside className="hidden lg:block w-64 shrink-0 sticky top-24 rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between px-2 pb-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Filter className="h-4 w-4 text-slate-500" />
              <span>Categories</span>
            </div>
            {selectedCategory !== "All" && (
              <button onClick={() => setSelectedCategory("All")} className="text-xs font-medium text-blue-600 hover:underline">
                Reset
              </button>
            )}
          </div>

          <nav className="space-y-0.5">
            {categoriesList.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm transition-colors ${
                    isSelected ? "bg-blue-50 font-semibold text-blue-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <span className="truncate pr-2">{cat}</span>
                  <span className={`shrink-0 text-xs tabular-nums ${isSelected ? "text-blue-600" : "text-slate-400"}`}>
                    {categoryCounts[cat] || 0}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="mt-4 border-t border-slate-100 px-2 pt-4">
            <label className="flex cursor-pointer select-none items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-blue-600"
              />
              <span>In stock only</span>
            </label>
          </div>
        </aside>

        {/* MAIN COLUMN */}
        <div ref={gridTop} className="min-w-0 flex-1 space-y-6">
          {/* SEARCH & SORT TOOLBAR */}
          <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by brand, title or service..."
                className="h-10 w-full rounded-md border border-slate-200 bg-slate-50 pl-9 pr-9 text-sm text-slate-900 transition-colors focus:border-blue-500 focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div className="relative">
                <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  className="h-10 cursor-pointer rounded-md border border-slate-200 bg-slate-50 pl-9 pr-8 text-sm font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
                >
                  <option value="featured">Featured first</option>
                  <option value="price-asc">Price: low to high</option>
                  <option value="price-desc">Price: high to low</option>
                  <option value="stock">Most in stock</option>
                </select>
              </div>
              <button
                onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
                className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-700 lg:hidden"
                aria-label="Toggle filters"
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* MOBILE PREFERENCES PANEL */}
          {mobileFilterOpen && (
            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-4 lg:hidden">
              <span className="text-sm font-medium text-slate-700">Preferences</span>
              <label className="flex cursor-pointer select-none items-center gap-2.5 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-blue-600"
                />
                <span>In stock only</span>
              </label>
            </div>
          )}

          {/* EMPTY STATE */}
          {filteredProducts.length === 0 && (
            <div className="rounded-lg border border-slate-200 bg-white p-12 text-center">
              <Search className="mx-auto h-7 w-7 text-slate-300" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">No products found</h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                Nothing matches your search or filters. Try another category or clear the filters.
              </p>
              <button
                onClick={resetAll}
                className="mt-4 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Reset all filters
              </button>
            </div>
          )}

          {/* PRODUCTS GRID + PAGINATION */}
          {pageItems.length > 0 && (
            <div>
              <div className={PRODUCT_GRID_WITH_SIDEBAR}>
                {pageItems.map((product) => (
                  <ProductCard key={product.id} product={product} onOpen={setActiveModalProduct} />
                ))}
              </div>
              <Pagination page={page} totalPages={totalPages} onChange={goToPage} />
            </div>
          )}
        </div>
      </div>

      {/* PRODUCT PURCHASE / RULES MODAL */}
      <ProductModal
        product={
          activeModalProduct ? allProducts.find((p) => p.id === activeModalProduct.id) ?? activeModalProduct : null
        }
        onClose={() => setActiveModalProduct(null)}
        onPurchased={refresh}
      />
    </div>
  );
}
