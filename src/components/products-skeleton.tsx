import React from "react";
import { PRODUCT_GRID } from "@/components/product-card";

/** Lightweight placeholder shown for a split second while the catalog streams in. */
export default function ProductsSkeleton() {
  return (
    <section className="w-full py-14 sm:py-20">
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-20 space-y-6">
        <div className="h-8 w-56 rounded-md bg-slate-200/70 animate-pulse" />
        <div className={PRODUCT_GRID}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-80 rounded-lg border border-slate-200 bg-white animate-pulse" />
          ))}
        </div>
      </div>
    </section>
  );
}
