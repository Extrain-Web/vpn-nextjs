"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { categoriesList as defaultCategoryOrder } from "@/data/mock-products";
import type { Product } from "@/types/product";

/** Live product catalog from the database. */
export function useProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      const data = await api<{ products: Product[] }>("/api/products");
      setProducts(data.products);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  // "All" + categories in their usual order, then any new ones the admin added.
  const categories = useMemo(() => {
    const present = Array.from(new Set(products.map((p) => p.category)));
    const known = defaultCategoryOrder.filter((c) => c !== "All" && present.includes(c));
    const extra = present.filter((c) => !known.includes(c));
    return ["All", ...known, ...extra];
  }, [products]);

  return { products, categories, loading, reload };
}
