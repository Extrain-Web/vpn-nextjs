"use client";

import { useCallback, useState } from "react";
import { api } from "@/lib/api-client";
import type { Product } from "@/lib/types";

/** Keeps the storefront catalog in sync (e.g. stock counts right after a purchase). */
export function useCatalog(initialProducts: Product[], initialCategories: string[]) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [categories, setCategories] = useState<string[]>(initialCategories);
  const [prev, setPrev] = useState({ initialProducts, initialCategories });
  if (prev.initialProducts !== initialProducts || prev.initialCategories !== initialCategories) {
    setPrev({ initialProducts, initialCategories });
    setProducts(initialProducts);
    setCategories(initialCategories);
  }

  const refresh = useCallback(async () => {
    try {
      const data = await api<{ products: Product[]; categories: string[] }>("/api/products");
      setProducts(data.products);
      setCategories(data.categories);
    } catch (e) {
      console.error(e);
    }
  }, []);

  return { products, categories, refresh };
}
