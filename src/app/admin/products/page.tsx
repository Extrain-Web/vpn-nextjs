"use client";

import React, { useMemo, useState } from "react";
import {
  ShoppingBag,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  Upload,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  X,
  Save,
  Layers,
  Sparkles,
  Key,
  FolderTree,
  ArrowUp,
  ArrowDown,
  EyeOff,
  Check,
} from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { api, errorMessage } from "@/lib/api-client";
import { useCurrency } from "@/context/currency-context";
import { BRAND_COLOR_OPTIONS } from "@/lib/defaults";
import { timeAgo } from "@/lib/format";
import type { Category, Product, StockItem } from "@/lib/types";

interface ProductForm {
  name: string;
  brand: string;
  brandLogoText: string;
  brandColor: string;
  category: string;
  priceNGN: number;
  priceUSD: number;
  description: string;
  isPopular: boolean;
  isActive: boolean;
  rules: string;
  initialStock: string;
}

const EMPTY_FORM: ProductForm = {
  name: "",
  brand: "NordVPN",
  brandLogoText: "",
  brandColor: "bg-blue-600 text-white",
  category: "One Month Paid VPN",
  priceNGN: 1500,
  priceUSD: 1.0,
  description: "",
  isPopular: false,
  isActive: true,
  rules: "Do not change password or email. 1 device only.",
  initialStock: "",
};

export default function AdminProductsPage() {
  const { usdRate } = useCurrency();
  const { data, setData, loading, error, reload } = useApi<{ products: Product[]; categories: Category[] }>(
    "/api/admin/products"
  );
  const products = useMemo(() => data?.products ?? [], [data]);
  const categoryRows = useMemo(() => data?.categories ?? [], [data]);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [inventoryProduct, setInventoryProduct] = useState<Product | null>(null);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Form State for Add / Edit
  const [productForm, setProductForm] = useState<ProductForm>(EMPTY_FORM);

  // Bulk Upload State
  const [bulkTargetProductId, setBulkTargetProductId] = useState<string>("");
  const [bulkCredentialsText, setBulkCredentialsText] = useState("");

  const categories = ["ALL", ...categoryRows.map((c) => c.name)];

  const showToast = (text: string, kind: "ok" | "error" = "ok") => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 3500);
  };

  const replaceProduct = (p: Product) => {
    if (!data) return;
    const exists = products.some((x) => x.id === p.id);
    setData({
      ...data,
      products: exists ? products.map((x) => (x.id === p.id ? p : x)) : [p, ...products],
    });
  };

  // Filtered Products
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.brand.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "ALL" || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Handle Delete
  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}" from your catalog?\n\nUnsold stock for this product will be removed. Past orders keep their delivered credentials.`)) return;
    try {
      await api(`/api/admin/products/${id}`, { method: "DELETE" });
      if (data) setData({ ...data, products: products.filter((p) => p.id !== id) });
      showToast(`Deleted "${name}" successfully.`);
      reload();
    } catch (err) {
      showToast(errorMessage(err), "error");
    }
  };

  // Handle Save (Add or Edit)
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setSaving(true);
    const payload = {
      ...productForm,
      priceNGN: Number(productForm.priceNGN),
      priceUSD: Number(productForm.priceUSD),
    };
    try {
      if (editingProduct) {
        const res = await api<{ product: Product }>(`/api/admin/products/${editingProduct.id}`, {
          method: "PATCH",
          body: payload,
        });
        replaceProduct(res.product);
        showToast(`Product "${res.product.name}" updated successfully!`);
      } else {
        const res = await api<{ product: Product }>("/api/admin/products", { body: payload });
        replaceProduct(res.product);
        showToast(`New product "${res.product.name}" created!`);
      }
      setIsAddModalOpen(false);
      setEditingProduct(null);
      reload(); // refresh category counts
    } catch (err) {
      setModalError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Open Edit Modal
  const openEditModal = (p: Product) => {
    setModalError(null);
    setEditingProduct(p);
    setProductForm({
      name: p.name,
      brand: p.brand,
      brandLogoText: p.brandLogoText,
      brandColor: p.brandColor,
      category: p.category,
      priceNGN: p.priceNGN,
      priceUSD: p.priceUSD,
      description: p.description,
      isPopular: !!p.isPopular,
      isActive: p.isActive !== false,
      rules: Array.isArray(p.rules) ? p.rules.join("\n") : String(p.rules || ""),
      initialStock: "",
    });
    setIsAddModalOpen(true);
  };

  const openAddModal = () => {
    setModalError(null);
    setEditingProduct(null);
    setProductForm({ ...EMPTY_FORM, category: categoryRows[0]?.name ?? EMPTY_FORM.category });
    setIsAddModalOpen(true);
  };

  // Handle Bulk Upload of Logs / Accounts
  const handleBulkUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    const lines = bulkCredentialsText
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length === 0) {
      setModalError("Please paste at least one credential line.");
      return;
    }
    setSaving(true);
    try {
      const res = await api<{ added: number; items: StockItem[] }>(`/api/admin/products/${bulkTargetProductId}/stock`, {
        body: { lines },
      });
      const target = products.find((p) => p.id === bulkTargetProductId);
      if (target) replaceProduct({ ...target, stock: res.items.length });
      showToast(`Added ${res.added} accounts to "${target?.name}". Stock updated!`);
      setBulkCredentialsText("");
      setIsBulkUploadOpen(false);
    } catch (err) {
      setModalError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 w-full pb-10">

      {/* 1. HEADER & ACTIONS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-blue-600 uppercase tracking-wider">
            <ShoppingBag className="w-4 h-4" />
            <span>Inventory & Catalog CMS</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-0.5">
            Products & Stock Management
          </h1>
          <p className="text-sm text-slate-500">
            Add new VPN plans, edit pricing, manage categories, and paste fresh account logs for instant auto-delivery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setIsCategoriesOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-bold text-xs sm:text-sm shadow-xs transition-all"
          >
            <FolderTree className="w-4 h-4 text-blue-600" />
            <span>Categories</span>
          </button>

          <button
            onClick={() => {
              setModalError(null);
              setBulkTargetProductId(products[0]?.id || "");
              setIsBulkUploadOpen(true);
            }}
            disabled={products.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs sm:text-sm shadow-xs transition-all disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            <span>Bulk Upload Logs</span>
          </button>

          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-xs transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Product</span>
          </button>
        </div>
      </div>

      {/* TOAST FEEDBACK */}
      {toast && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between text-xs sm:text-sm font-bold animate-in fade-in duration-150 ${
            toast.kind === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {toast.kind === "ok" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
          <span className="text-xs font-semibold">{toast.kind === "ok" ? "Active" : "Error"}</span>
        </div>
      )}

      {error && <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold">{error}</div>}

      {/* 2. SEARCH & CATEGORY FILTER BAR */}
      <div className="p-4 sm:p-5 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">

        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by VPN title or brand..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none transition-all"
          />
        </div>

        {/* Category Filter */}
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-blue-500 rounded-xl text-xs sm:text-sm font-bold text-slate-800 focus:outline-none transition-all"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === "ALL" ? "All Categories (Full Inventory)" : cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 3. PRODUCTS DATA TABLE */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
            <Layers className="w-4 h-4 text-blue-600" />
            <span>Catalog Items ({filteredProducts.length})</span>
          </div>
          <span className="text-xs text-slate-400">Live Database</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm min-w-[680px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3.5 px-4 sm:px-6">Product Details</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Price (NGN / USD)</th>
                <th className="py-3.5 px-4 text-center">Stock Level</th>
                <th className="py-3.5 px-4 text-center">Popular Badge</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading && !data && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-slate-400">Loading catalog...</td>
                </tr>
              )}
              {data && filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-slate-500">No products match your filters.</td>
                </tr>
              )}
              {filteredProducts.map((p) => {
                const isOutOfStock = p.stock <= 0;
                const isLowStock = p.stock > 0 && p.stock <= 2;

                return (
                  <tr key={p.id} className={`hover:bg-slate-50/60 transition-colors ${p.isActive === false ? "opacity-60" : ""}`}>
                    {/* TITLE & BRAND */}
                    <td className="py-4 px-4 sm:px-6">
                      <div className="font-bold text-slate-900 max-w-xs sm:max-w-md">
                        {p.name}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${p.brandColor}`}>
                          {p.brand}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          ID: {p.id.slice(0, 14)}
                        </span>
                        {p.isActive === false && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">
                            <EyeOff className="w-3 h-3" />
                            Hidden
                          </span>
                        )}
                      </div>
                    </td>

                    {/* CATEGORY */}
                    <td className="py-4 px-4 text-slate-600 text-xs font-semibold whitespace-nowrap">
                      {p.category}
                    </td>

                    {/* PRICE */}
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="font-black text-slate-900 text-sm">
                        ₦{p.priceNGN.toLocaleString()}
                      </div>
                      <div className="text-[11px] font-semibold text-slate-400">
                        ${p.priceUSD.toFixed(2)} USD
                      </div>
                    </td>

                    {/* STOCK STATUS */}
                    <td className="py-4 px-4 text-center whitespace-nowrap">
                      {isOutOfStock ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-bold">
                          Out of Stock
                        </span>
                      ) : isLowStock ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                          {p.stock} left
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          {p.stock} in stock
                        </span>
                      )}
                    </td>

                    {/* POPULAR BADGE */}
                    <td className="py-4 px-4 text-center">
                      {p.isPopular ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-700 border border-amber-400/30 text-[10px] font-bold">
                          <Sparkles className="w-3 h-3 text-amber-600" />
                          FEATURED
                        </span>
                      ) : (
                        <span className="text-slate-300 text-xs">—</span>
                      )}
                    </td>

                    {/* ACTIONS */}
                    <td className="py-4 px-4 sm:px-6 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setInventoryProduct(p)}
                          className="p-2 rounded-xl bg-slate-100 hover:bg-purple-50 text-slate-600 hover:text-purple-600 transition-colors"
                          title="View Stock / Credentials"
                        >
                          <Key className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEditModal(p)}
                          className="p-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-600 transition-colors"
                          title="Edit Product"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(p.id, p.name)}
                          className="p-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 transition-colors"
                          title="Delete Product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. ADD / EDIT PRODUCT MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden max-h-[90vh] flex flex-col">

            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  {editingProduct ? "Edit Product Details" : "Add New VPN Product"}
                </h3>
                <p className="text-xs text-slate-500">
                  {editingProduct
                    ? "Update pricing, description, rules, or visibility."
                    : "Add a new account type or proxy service to the live store."}
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveProduct} className="p-6 space-y-4 overflow-y-auto">
              {modalError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  placeholder="e.g. NordVPN | 1 MONTH Premium Account"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Brand / Service *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.brand}
                    onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })}
                    placeholder="e.g. NordVPN"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Category *
                  </label>
                  <input
                    type="text"
                    required
                    list="admin-category-options"
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    placeholder="e.g. One Month Paid VPN"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:outline-none focus:border-blue-500"
                  />
                  <datalist id="admin-category-options">
                    {categoryRows.map((c) => (
                      <option key={c.id} value={c.name} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">Logo Badge Text</label>
                  <input
                    type="text"
                    maxLength={5}
                    value={productForm.brandLogoText}
                    onChange={(e) => setProductForm({ ...productForm, brandLogoText: e.target.value.toUpperCase() })}
                    placeholder="Auto (e.g. NOR)"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">Brand Color</label>
                  <div className="flex items-center gap-2">
                    <span className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center text-[10px] font-bold ${productForm.brandColor}`}>
                      {(productForm.brandLogoText || productForm.brand.slice(0, 3)).toUpperCase()}
                    </span>
                    <select
                      value={productForm.brandColor}
                      onChange={(e) => setProductForm({ ...productForm, brandColor: e.target.value })}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold focus:outline-none focus:border-blue-500"
                    >
                      {BRAND_COLOR_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Price NGN (₦) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={productForm.priceNGN}
                    onChange={(e) => setProductForm({ ...productForm, priceNGN: Number(e.target.value) })}
                    placeholder="1500"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono font-bold focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>Price USD ($) *</span>
                    <button
                      type="button"
                      onClick={() =>
                        setProductForm({
                          ...productForm,
                          priceUSD: Math.round((Number(productForm.priceNGN) / usdRate) * 100) / 100,
                        })
                      }
                      className="text-[10px] font-bold text-blue-600 hover:underline"
                      title={`Convert at 1 USD = ₦${usdRate}`}
                    >
                      Auto-convert
                    </button>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    min={0}
                    value={productForm.priceUSD}
                    onChange={(e) => setProductForm({ ...productForm, priceUSD: Number(e.target.value) })}
                    placeholder="1.00"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono font-bold focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Home Page Featured
                  </label>
                  <label className="flex items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer">
                    <input
                      type="checkbox"
                      checked={productForm.isPopular}
                      onChange={(e) => setProductForm({ ...productForm, isPopular: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                    <span className="text-xs font-bold text-slate-700">Featured Badge</span>
                  </label>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Store Visibility
                  </label>
                  <label className="flex items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer">
                    <input
                      type="checkbox"
                      checked={productForm.isActive}
                      onChange={(e) => setProductForm({ ...productForm, isActive: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                    <span className="text-xs font-bold text-slate-700">Show in Store</span>
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Product Description
                </label>
                <textarea
                  rows={2}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  placeholder="Short description shown on the product card and checkout modal."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-blue-500 leading-relaxed"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Usage Rules & Warranty Instructions (one per line)
                </label>
                <textarea
                  rows={3}
                  value={productForm.rules}
                  onChange={(e) => setProductForm({ ...productForm, rules: e.target.value })}
                  placeholder="e.g. Do not change email or password. 1 device only."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-blue-500 leading-relaxed"
                />
              </div>

              {editingProduct ? (
                <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900 flex items-center justify-between gap-3">
                  <span>
                    <strong>Current Stock: {editingProduct.stock}</strong> — stock equals the number of unsold credentials in inventory.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddModalOpen(false);
                      setInventoryProduct(editingProduct);
                    }}
                    className="font-bold text-purple-700 hover:underline shrink-0"
                  >
                    Manage ➔
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">Initial Stock Credentials (optional)</label>
                    <span className="text-[11px] font-mono text-purple-600 font-bold">
                      {productForm.initialStock.split("\n").filter((l) => l.trim()).length} lines = stock
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={productForm.initialStock}
                    onChange={(e) => setProductForm({ ...productForm, initialStock: e.target.value })}
                    placeholder={`user1@gmail.com:Pass9981\nuser2@gmail.com:Secret45`}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:border-purple-500 leading-relaxed"
                  />
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? "Saving..." : editingProduct ? "Save Changes" : "Create Product"}</span>
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* 5. BULK UPLOAD LOGS MODAL */}
      {isBulkUploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden flex flex-col max-h-[90vh]">

            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  Bulk Upload Account Credentials
                </h3>
                <p className="text-xs text-slate-500">
                  Paste multiple account logs. Stock quantity will automatically increment.
                </p>
              </div>
              <button
                onClick={() => setIsBulkUploadOpen(false)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleBulkUpload} className="p-6 space-y-4 overflow-y-auto">
              {modalError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Select Target Product *
                </label>
                <select
                  value={bulkTargetProductId}
                  onChange={(e) => setBulkTargetProductId(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Current Stock: {p.stock})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    Paste Credentials (One per line) *
                  </label>
                  <span className="text-[11px] font-mono text-purple-600 font-bold">
                    {bulkCredentialsText
                      .split("\n")
                      .filter((l) => l.trim().length > 0).length}{" "}
                    lines detected
                  </span>
                </div>
                <textarea
                  rows={8}
                  required
                  value={bulkCredentialsText}
                  onChange={(e) => setBulkCredentialsText(e.target.value)}
                  placeholder={`user1@gmail.com:Pass9981\nuser2@gmail.com:Secret45\nuser3@gmail.com:Alpha2026`}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:border-purple-500 leading-relaxed"
                />
                <p className="text-[11px] text-slate-400">
                  Format: <code>email:password</code> or <code>activation_key</code>. Each line will count as +1 item in stock and is delivered automatically to one buyer.
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsBulkUploadOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-500/20 disabled:opacity-60"
                >
                  <Upload className="w-4 h-4" />
                  <span>{saving ? "Uploading..." : "Append to Inventory"}</span>
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* 6. INVENTORY MODAL */}
      {inventoryProduct && (
        <InventoryModal
          product={inventoryProduct}
          onClose={() => setInventoryProduct(null)}
          onStockChange={(stock) => {
            const p = products.find((x) => x.id === inventoryProduct.id);
            if (p) replaceProduct({ ...p, stock });
          }}
        />
      )}

      {/* 7. CATEGORIES MODAL */}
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

function InventoryModal({
  product,
  onClose,
  onStockChange,
}: {
  product: Product;
  onClose: () => void;
  onStockChange: (stock: number) => void;
}) {
  const { data, setData, loading, error } = useApi<{ items: StockItem[] }>(`/api/admin/products/${product.id}/stock`);
  const items = data?.items ?? [];
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const toggle = (id: number) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const removeSelected = async () => {
    if (!selected.size) return;
    if (!confirm(`Remove ${selected.size} unsold credential(s) from stock?`)) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await api<{ items: StockItem[] }>(`/api/admin/products/${product.id}/stock`, {
        method: "DELETE",
        body: { ids: [...selected] },
      });
      setData({ items: res.items });
      setSelected(new Set());
      onStockChange(res.items.length);
    } catch (err) {
      setMsg(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between gap-4">
          <div className="overflow-hidden">
            <h3 className="text-lg font-black text-slate-900">Stock Inventory (Unsold Credentials)</h3>
            <p className="text-xs text-slate-500 truncate">{product.name}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-3 overflow-y-auto">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700">
              {items.length} item{items.length === 1 ? "" : "s"} available for instant delivery
            </span>
            {items.length > 0 && (
              <button
                onClick={() => setSelected(selected.size === items.length ? new Set() : new Set(items.map((i) => i.id)))}
                className="font-bold text-blue-600 hover:underline"
              >
                {selected.size === items.length ? "Clear selection" : "Select all"}
              </button>
            )}
          </div>

          {(error || msg) && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">{error || msg}</div>
          )}

          {loading && !data && <div className="py-8 text-center text-xs text-slate-400">Loading inventory...</div>}

          {data && items.length === 0 && (
            <div className="py-8 text-center text-xs text-slate-500">
              No unsold credentials. Use <strong>Bulk Upload Logs</strong> to add stock for this product.
            </div>
          )}

          <div className="space-y-1.5">
            {items.map((it) => (
              <label
                key={it.id}
                className={`flex items-center gap-3 p-2.5 rounded-xl border font-mono text-xs cursor-pointer transition-colors ${
                  selected.has(it.id) ? "bg-rose-50 border-rose-200" : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <input type="checkbox" checked={selected.has(it.id)} onChange={() => toggle(it.id)} className="w-4 h-4 accent-rose-600" />
                <span className="flex-1 truncate text-slate-800 select-all">{it.content}</span>
                <span className="text-[10px] text-slate-400 font-sans shrink-0">{timeAgo(it.createdAt)}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <button
            onClick={removeSelected}
            disabled={!selected.size || busy}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs disabled:opacity-40"
          >
            <Trash2 className="w-4 h-4" />
            <span>Remove Selected ({selected.size})</span>
          </button>
          <button onClick={onClose} className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs">
            Close
          </button>
        </div>
      </div>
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
