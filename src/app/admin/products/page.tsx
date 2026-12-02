"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Upload,
  X,
  Key,
  FolderTree,
  ArrowUp,
  ArrowDown,
  Check,
  Star,
  EyeOff,
  PackageSearch,
} from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { api, errorMessage } from "@/lib/api-client";
import Pagination, { usePaged } from "@/components/pagination";
import { Notice, PageHeader, btnPrimary, btnSecondary, iconBtn, inputCls, textareaCls } from "@/components/ui";
import type { Category, Product, StockItem } from "@/lib/types";

const PER_PAGE = 20;

function StockBadge({ stock }: { stock: number }) {
  const cls =
    stock <= 0
      ? "bg-rose-50 text-rose-700 ring-rose-600/20"
      : stock <= 2
      ? "bg-amber-50 text-amber-700 ring-amber-600/20"
      : "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums ring-1 ring-inset ${cls}`}>
      {stock <= 0 ? "Out of stock" : `${stock} in stock`}
    </span>
  );
}

export default function AdminProductsPage() {
  const { data, setData, loading, error, reload } = useApi<{ products: Product[]; categories: Category[] }>(
    "/api/admin/products"
  );
  const products = useMemo(() => data?.products ?? [], [data]);
  const categoryRows = useMemo(() => data?.categories ?? [], [data]);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [stockFilter, setStockFilter] = useState<"ALL" | "LOW" | "OUT" | "HIDDEN">("ALL");
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [bulkTargetProductId, setBulkTargetProductId] = useState<string>("");
  const [bulkCredentialsText, setBulkCredentialsText] = useState("");

  const showToast = (text: string, kind: "ok" | "error" = "ok") => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 3500);
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return products.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
      const matchesCategory = selectedCategory === "ALL" || p.category === selectedCategory;
      const matchesStock =
        stockFilter === "ALL" ||
        (stockFilter === "LOW" && p.stock > 0 && p.stock <= 2) ||
        (stockFilter === "OUT" && p.stock <= 0) ||
        (stockFilter === "HIDDEN" && p.isActive === false);
      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [products, searchQuery, selectedCategory, stockFilter]);

  const { page, setPage, totalPages, pageItems } = usePaged(
    filteredProducts,
    PER_PAGE,
    `${searchQuery}|${selectedCategory}|${stockFilter}`
  );

  const counts = {
    total: products.length,
    low: products.filter((p) => p.stock > 0 && p.stock <= 2).length,
    out: products.filter((p) => p.stock <= 0).length,
    hidden: products.filter((p) => p.isActive === false).length,
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}" from your catalog?\n\nUnsold stock is removed. Past orders keep their delivered credentials.`)) return;
    try {
      await api(`/api/admin/products/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (data) setData({ ...data, products: products.filter((p) => p.id !== id) });
      showToast(`Deleted "${name}".`);
      reload();
    } catch (err) {
      showToast(errorMessage(err), "error");
    }
  };

  const handleBulkUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    const lines = bulkCredentialsText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) {
      setModalError("Please paste at least one credential line.");
      return;
    }
    setSaving(true);
    try {
      const res = await api<{ added: number; items: StockItem[] }>(
        `/api/admin/products/${encodeURIComponent(bulkTargetProductId)}/stock`,
        { body: { lines } }
      );
      const target = products.find((p) => p.id === bulkTargetProductId);
      if (data && target) {
        setData({ ...data, products: products.map((p) => (p.id === target.id ? { ...p, stock: res.items.length } : p)) });
      }
      showToast(`Added ${res.added} item(s) to "${target?.name}".`);
      setBulkCredentialsText("");
      setIsBulkUploadOpen(false);
    } catch (err) {
      setModalError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const tabs: { key: typeof stockFilter; label: string; count: number }[] = [
    { key: "ALL", label: "All", count: counts.total },
    { key: "LOW", label: "Low stock", count: counts.low },
    { key: "OUT", label: "Out of stock", count: counts.out },
    { key: "HIDDEN", label: "Hidden", count: counts.hidden },
  ];

  return (
    <div className="w-full space-y-6 pb-10">
      <PageHeader
        title="Products & Stock"
        description="Manage your catalog, prices, visibility and the credentials delivered to buyers."
        actions={
          <>
            <button type="button" onClick={() => setIsCategoriesOpen(true)} className={btnSecondary}>
              <FolderTree className="h-4 w-4" />
              Categories
            </button>
            <button
              type="button"
              onClick={() => {
                setModalError(null);
                setBulkTargetProductId(products[0]?.id || "");
                setIsBulkUploadOpen(true);
              }}
              disabled={products.length === 0}
              className={btnSecondary}
            >
              <Upload className="h-4 w-4" />
              Bulk upload
            </button>
            <Link href="/admin/products/new" className={btnPrimary}>
              <Plus className="h-4 w-4" />
              Add product
            </Link>
          </>
        }
      />

      {toast && <Notice kind={toast.kind}>{toast.text}</Notice>}
      {error && <Notice kind="error">{error}</Notice>}

      <div className="rounded-lg border border-slate-200 bg-white shadow-xs">
        {/* TOOLBAR */}
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex gap-1 overflow-x-auto rounded-md bg-slate-100 p-1">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setStockFilter(t.key)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                  stockFilter === t.key ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {t.label}
                <span className="text-xs tabular-nums text-slate-400">{t.count}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, brand or ID..."
                className={`${inputCls} pl-9`}
              />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className={`${inputCls} cursor-pointer sm:w-56`}
            >
              <option value="ALL">All categories</option>
              {categoryRows.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 text-right font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Stock</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="w-32 px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && !data && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                    Loading catalog...
                  </td>
                </tr>
              )}
              {data && pageItems.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
                    <PackageSearch className="mx-auto h-7 w-7 text-slate-300" />
                    <p className="mt-2 text-slate-500">No products match these filters.</p>
                  </td>
                </tr>
              )}
              {pageItems.map((p) => {
                const editHref = `/admin/products/${encodeURIComponent(p.id)}`;
                return (
                  <tr key={p.id} className="group hover:bg-slate-50/70">
                    <td className="w-full max-w-0 px-4 py-3">
                      <Link href={editHref} className="flex items-center gap-3">
                        {p.brandLogoUrl ? (
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-white p-0.5">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={p.brandLogoUrl}
                              alt={p.brand || "Brand logo"}
                              className="h-full w-full object-contain"
                            />
                          </span>
                        ) : (
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[10px] font-bold ${p.brandColor}`}
                          >
                            {p.brandLogoText}
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-slate-900 group-hover:text-blue-600" title={p.name}>
                            {p.name}
                          </span>
                          <span className="block truncate text-xs text-slate-500">
                            {p.brand} · <span className="font-mono">{p.id}</span>
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">{p.category}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                      <div className="font-semibold text-slate-900">₦{p.priceNGN.toLocaleString()}</div>
                      <div className="text-xs text-slate-500">${p.priceUSD.toFixed(2)}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StockBadge stock={p.stock} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {p.isActive === false ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                            <EyeOff className="h-3.5 w-3.5" />
                            Hidden
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                            Visible
                          </span>
                        )}
                        {p.isPopular && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                            Popular
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link href={`${editHref}#inventory`} className={iconBtn} title="Stock & credentials">
                          <Key className="h-4 w-4" />
                        </Link>
                        <Link href={editHref} className={iconBtn} title="Edit product">
                          <Edit2 className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id, p.name)}
                          className={`${iconBtn} hover:bg-rose-50 hover:text-rose-600`}
                          title="Delete product"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* FOOTER */}
        {data && filteredProducts.length > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-sm text-slate-500 sm:flex-row">
            <span>
              {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, filteredProducts.length)} of {filteredProducts.length}
            </span>
            <div className="[&>nav]:mt-0">
              <Pagination page={page} totalPages={totalPages} onChange={setPage} />
            </div>
          </div>
        )}
      </div>

      {/* BULK UPLOAD MODAL */}
      {isBulkUploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form onSubmit={handleBulkUpload} className="w-full max-w-lg overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Bulk upload credentials</h3>
                <p className="text-sm text-slate-500">Each line becomes one item in stock.</p>
              </div>
              <button type="button" onClick={() => setIsBulkUploadOpen(false)} className={iconBtn} aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 p-5">
              {modalError && <Notice kind="error">{modalError}</Notice>}
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Product</span>
                <select
                  value={bulkTargetProductId}
                  onChange={(e) => setBulkTargetProductId(e.target.value)}
                  className={`${inputCls} cursor-pointer`}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.stock} in stock)
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 flex items-center justify-between text-sm font-medium text-slate-700">
                  Credentials (one per line)
                  <span className="text-xs tabular-nums text-slate-500">
                    {bulkCredentialsText.split("\n").filter((l) => l.trim()).length} lines
                  </span>
                </span>
                <textarea
                  rows={8}
                  required
                  value={bulkCredentialsText}
                  onChange={(e) => setBulkCredentialsText(e.target.value)}
                  placeholder={"user1@gmail.com:Pass9981\nuser2@gmail.com:Secret45"}
                  className={`${textareaCls} font-mono text-[13px]`}
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
              <button type="button" onClick={() => setIsBulkUploadOpen(false)} className={btnSecondary}>
                Cancel
              </button>
              <button type="submit" disabled={saving} className={btnPrimary}>
                <Upload className="h-4 w-4" />
                {saving ? "Uploading..." : "Add to stock"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CATEGORIES MODAL */}
      {isCategoriesOpen && (
        <CategoriesModal
          categories={categoryRows}
          onClose={() => setIsCategoriesOpen(false)}
          onChange={(cats) => {
            if (data) setData({ ...data, categories: cats });
            reload();
          }}
        />
      )}
    </div>
  );
}

function CategoriesModal({
  categories,
  onClose,
  onChange,
}: {
  categories: Category[];
  onClose: () => void;
  onChange: (cats: Category[]) => void;
}) {
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<{ categories: Category[] }>) => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fn();
      onChange(res.categories);
      return true;
    } catch (err) {
      setMsg(errorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    if (await run(() => api("/api/admin/categories", { body: { name: newName } }))) setNewName("");
  };

  const rename = async (id: number) => {
    if (await run(() => api(`/api/admin/categories/${id}`, { method: "PATCH", body: { name: editName } }))) {
      setEditingId(null);
    }
  };

  const remove = async (c: Category) => {
    if (!confirm(`Delete the category "${c.name}"?`)) return;
    await run(() => api(`/api/admin/categories/${c.id}`, { method: "DELETE" }));
  };

  const move = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= categories.length) return;
    const next = [...categories];
    [next[idx], next[target]] = [next[target], next[idx]];
    await run(() => api("/api/admin/categories", { method: "PUT", body: { ids: next.map((c) => c.id) } }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-black text-slate-900">Manage Categories</h3>
            <p className="text-xs text-slate-500">Rename, reorder, add or remove storefront categories.</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-3 overflow-y-auto">
          <form onSubmit={add} className="flex items-center gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New category name..."
              className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={busy || !newName.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </form>

          {msg && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">{msg}</div>}

          <div className="space-y-1.5">
            {categories.map((c, idx) => (
              <div key={c.id} className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex flex-col">
                  <button onClick={() => move(idx, -1)} disabled={idx === 0 || busy} className="text-slate-400 hover:text-blue-600 disabled:opacity-30">
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => move(idx, 1)} disabled={idx === categories.length - 1 || busy} className="text-slate-400 hover:text-blue-600 disabled:opacity-30">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
                {editingId === c.id ? (
                  <input
                    autoFocus
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") rename(c.id);
                      if (e.key === "Escape") setEditingId(null);
                    }}
                    className="flex-1 px-3 py-1.5 bg-white border border-blue-300 rounded-lg text-xs font-bold focus:outline-none"
                  />
                ) : (
                  <span className="flex-1 text-xs sm:text-sm font-bold text-slate-800 truncate">{c.name}</span>
                )}
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-500 shrink-0">
                  {c.productCount} items
                </span>
                {editingId === c.id ? (
                  <button onClick={() => rename(c.id)} className="p-1.5 rounded-lg bg-emerald-600 text-white" title="Save">
                    <Check className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setEditingId(c.id);
                      setEditName(c.name);
                    }}
                    className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-500 hover:text-blue-600"
                    title="Rename"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button onClick={() => remove(c)} className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-500 hover:text-rose-600" title="Delete">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end">
          <button onClick={onClose} className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
