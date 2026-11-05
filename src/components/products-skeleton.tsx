import React from "react";

/** Lightweight placeholder shown for a split second while the catalog streams in. */
export default function ProductsSkeleton() {
  return (
    <section className="w-full py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="h-10 w-44 rounded-xl bg-slate-200/70 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-52 rounded-3xl bg-white border border-slate-200/90 animate-pulse" />
          ))}
        </div>
      </div>
    </section>
  );
}
