"use client";

import React from "react";
import { ArrowRight, Star } from "lucide-react";
import { useCurrency } from "@/context/currency-context";
import type { Product } from "@/types/product";

/**
 * The one product card used everywhere (home, products page, featured section),
 * so typography and spacing stay identical across the store.
 */
export default function ProductCard({ product, onOpen }: { product: Product; onOpen: (p: Product) => void }) {
  const { formatPrice, formatSecondary } = useCurrency();
  const isOutOfStock = product.stock <= 0;

  return (
    <article className="group flex h-full flex-col rounded-lg border border-slate-200 bg-white p-5 transition-[border-color,box-shadow] duration-200 hover:border-slate-300 hover:shadow-[0_10px_30px_-18px_rgba(15,23,42,0.35)]">
      {/* Brand + stock */}
      <div className="flex items-start gap-3">
        {product.brandLogoUrl ? (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-white p-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.brandLogoUrl}
              alt={product.brand || "Brand logo"}
              className="h-full w-full object-contain"
            />
          </div>
        ) : (
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-[11px] font-bold tracking-wide ${product.brandColor}`}
          >
            {product.brandLogoText}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900">{product.brand}</p>
          <p className={`mt-0.5 flex items-center gap-1.5 text-xs font-medium ${isOutOfStock ? "text-rose-600" : "text-emerald-700"}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${isOutOfStock ? "bg-rose-500" : "bg-emerald-500"}`} />
            {isOutOfStock ? "Out of stock" : `${product.stock} in stock`}
          </p>
        </div>
        {product.isPopular && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700">
            <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
            Popular
          </span>
        )}
      </div>

      {/* Title + description */}
      <button
        type="button"
        onClick={() => onOpen(product)}
        className="mt-5 text-left text-[15px] font-semibold leading-snug text-slate-900 line-clamp-2 min-h-[2.6rem] transition-colors group-hover:text-blue-600 cursor-pointer"
      >
        {product.name}
      </button>
      <p className="mt-2 text-sm leading-relaxed text-slate-500 line-clamp-3 min-h-[4.1rem]">{product.description}</p>

      {/* Price + action */}
      <div className="mt-auto pt-5">
        <div className="flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
          <span className="text-xs font-medium text-slate-500">Price per unit</span>
          <span className="text-right leading-none">
            <span className="block text-lg font-bold text-slate-900">{formatPrice(product.priceNGN, product.priceUSD)}</span>
            <span className="mt-1 block text-xs text-slate-400">{formatSecondary(product.priceNGN, product.priceUSD)}</span>
          </span>
        </div>
        <button
          type="button"
          onClick={() => onOpen(product)}
          disabled={isOutOfStock}
          className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-blue-600 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 cursor-pointer"
        >
          {isOutOfStock ? (
            "Out of stock"
          ) : (
            <>
              <span>View Accounts</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </article>
  );
}

/** Popular products first, otherwise keeps the catalog order (stable sort). */
export function featuredFirst(products: Product[]): Product[] {
  return [...products].sort((a, b) => (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0));
}

/** Responsive grid: narrower cards, more per row on wide screens. */
export const PRODUCT_GRID = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-5";
export const PRODUCT_GRID_WITH_SIDEBAR = "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5";
