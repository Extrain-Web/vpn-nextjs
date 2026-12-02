"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import ProductForm from "@/components/admin/product-form";
import { useApi } from "@/hooks/use-api";
import { btnSecondary } from "@/components/ui";
import type { Category, Product } from "@/lib/types";

export default function AdminEditProductPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error } = useApi<{ product: Product; categories: Category[] }>(
    `/api/admin/products/${encodeURIComponent(id)}`
  );

  if (!data) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        {error ? (
          <div className="space-y-3">
            <p>{error}</p>
            <Link href="/admin/products" className={btnSecondary}>
              Back to products
            </Link>
          </div>
        ) : (
          "Loading product..."
        )}
      </div>
    );
  }
  // Keyed so a different product always starts from a fresh form
  return <ProductForm key={data.product.id} mode="edit" product={data.product} categories={data.categories} />;
}
