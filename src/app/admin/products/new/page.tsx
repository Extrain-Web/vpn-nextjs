"use client";

import React from "react";
import ProductForm from "@/components/admin/product-form";
import { useApi } from "@/hooks/use-api";
import type { Category } from "@/lib/types";

export default function AdminNewProductPage() {
  const { data, error } = useApi<{ categories: Category[] }>("/api/admin/categories");

  if (!data) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        {error ?? "Loading..."}
      </div>
    );
  }
  return <ProductForm mode="create" categories={data.categories} />;
}
