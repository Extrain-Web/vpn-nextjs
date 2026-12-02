"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Plus, Save, Trash2, Upload, Key, Eye, X, Image as ImageIcon } from "lucide-react";
import ProductCard from "@/components/product-card";
import ImageUploadButton from "@/components/admin/image-upload-button";
import { BRAND_COLOR_OPTIONS } from "@/lib/defaults";
import { api, errorMessage } from "@/lib/api-client";
import { useCurrency } from "@/context/currency-context";
import { useApi } from "@/hooks/use-api";
import { timeAgo } from "@/lib/format";
import {
  Card,
  Field,
  Notice,
  PageHeader,
  Toggle,
  btnDanger,
  btnPrimary,
  btnSecondary,
  inputCls,
  textareaCls,
} from "@/components/ui";
import type { Category, Product, StockItem } from "@/lib/types";

const NEW_CATEGORY = "__new__";

interface FormState {
  name: string;
  description: string;
  brand: string;
  brandLogoText: string;
  brandColor: string;
  brandLogoUrl: string;
  category: string;
  newCategory: string;
  priceNGN: string;
  priceUSD: string;
  rules: string;
  isPopular: boolean;
  isActive: boolean;
  initialStock: string;
}

function toForm(p: Product | undefined, categories: Category[]): FormState {
  return {
    name: p?.name ?? "",
    description: p?.description ?? "",
    brand: p?.brand ?? "",
    brandLogoText: p?.brandLogoText ?? "",
    brandColor: p?.brandColor ?? BRAND_COLOR_OPTIONS[0].value,
    brandLogoUrl: p?.brandLogoUrl ?? "",
    category: p?.category ?? categories[0]?.name ?? NEW_CATEGORY,
    newCategory: "",
    priceNGN: p ? String(p.priceNGN) : "",
    priceUSD: p ? String(p.priceUSD) : "",
    rules: p ? p.rules.join("\n") : "Do not change password or email.\n1 device only.",
    isPopular: !!p?.isPopular,
    isActive: p ? p.isActive !== false : true,
    initialStock: "",
  };
}

const lines = (text: string) =>
  text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

export default function ProductForm({
  mode,
  product,
  categories,
}: {
  mode: "create" | "edit";
  product?: Product;
  categories: Category[];
}) {
  const router = useRouter();
  const { usdRate } = useCurrency();
  const [form, setForm] = useState<FormState>(() => toForm(product, categories));
  const [saving, setSaving] = useState(false);
  const justCreated = useSearchParams().has("created");
  // undefined = nothing happened on this page yet, so the "just created" flag from the URL may show
  const [noticeState, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null | undefined>(undefined);
  const notice =
    noticeState === undefined
      ? mode === "edit" && justCreated
        ? { kind: "ok" as const, text: "Product created. You can now add stock credentials below." }
        : null
      : noticeState;
  const [stockCount, setStockCount] = useState(product?.stock ?? 0);
  // Category names offered in the dropdown (a newly created one is added after saving)
  const [categoryNames, setCategoryNames] = useState<string[]>(() => categories.map((c) => c.name));

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const category = form.category === NEW_CATEGORY ? form.newCategory.trim() : form.category;
  const logoText = (form.brandLogoText || form.brand.replace(/[^a-z0-9]/gi, "").slice(0, 3) || "VPN").toUpperCase();

  const preview: Product = useMemo(
    () => ({
      id: product?.id ?? "preview",
      name: form.name || "Product name",
      category: category || "Category",
      categoryLabel: category || "Category",
      brand: form.brand || "Brand",
      brandLogoText: logoText,
      brandColor: form.brandColor,
      brandLogoUrl: form.brandLogoUrl,
      stock: mode === "create" ? lines(form.initialStock).length : stockCount,
      priceNGN: Number(form.priceNGN) || 0,
      priceUSD: Number(form.priceUSD) || 0,
      rules: lines(form.rules),
      description: form.description || "Short description shown on the product card.",
      isPopular: form.isPopular,
      isActive: form.isActive,
    }),
    [form, category, logoText, mode, stockCount, product?.id]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (!category) {
      setNotice({ kind: "error", text: "Please choose a category or type a new category name." });
      return;
    }
    setSaving(true);
    const payload = {
      name: form.name,
      description: form.description,
      brand: form.brand,
      brandLogoText: form.brandLogoText,
      brandColor: form.brandColor,
      brandLogoUrl: form.brandLogoUrl,
      category,
      priceNGN: form.priceNGN,
      priceUSD: form.priceUSD,
      rules: form.rules,
      isPopular: form.isPopular,
      isActive: form.isActive,
      ...(mode === "create" ? { initialStock: form.initialStock } : {}),
    };
    try {
      if (mode === "create") {
        const res = await api<{ product: Product }>("/api/admin/products", { body: payload });
        router.push(`/admin/products/${encodeURIComponent(res.product.id)}?created=1`);
        return;
      }
      const res = await api<{ product: Product }>(`/api/admin/products/${encodeURIComponent(product!.id)}`, {
        method: "PATCH",
        body: payload,
      });
      if (!categoryNames.includes(res.product.category)) setCategoryNames((names) => [...names, res.product.category]);
      setForm(toForm(res.product, categories));
      setNotice({ kind: "ok", text: "Changes saved. The store is updated." });
      window.scrollTo({ top: 0 });
    } catch (err) {
      setNotice({ kind: "error", text: errorMessage(err) });
      window.scrollTo({ top: 0 });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!product) return;
    if (!confirm(`Delete "${product.name}"?\n\nUnsold stock is removed. Past orders keep their delivered credentials.`)) return;
    try {
      await api(`/api/admin/products/${encodeURIComponent(product.id)}`, { method: "DELETE" });
      router.push("/admin/products");
    } catch (err) {
      setNotice({ kind: "error", text: errorMessage(err) });
    }
  };

  const actions = (
    <>
      <Link href="/admin/products" className={btnSecondary}>
        Cancel
      </Link>
      <button type="submit" disabled={saving} className={btnPrimary}>
        <Save className="h-4 w-4" />
        {saving ? "Saving..." : mode === "create" ? "Create product" : "Save changes"}
      </button>
    </>
  );

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-6 pb-10">
      <PageHeader
        crumbs={[
          { label: "Products & Stock", href: "/admin/products" },
          { label: mode === "create" ? "New product" : "Edit product" },
        ]}
        title={mode === "create" ? "Add new product" : "Edit product"}
        description={
          mode === "create"
            ? "Create a new VPN plan, proxy or account type for the store."
            : "Update details, pricing, visibility and stock credentials."
        }
        actions={actions}
      />

      {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* MAIN COLUMN */}
        <div className="space-y-6 xl:col-span-8">
          <Card title="Basic information" description="Shown on the product card and in the checkout window.">
            <div className="space-y-5">
              <Field label="Product name" required>
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="e.g. NordVPN | 1 Month Premium Account"
                  className={inputCls}
                />
              </Field>
              <Field label="Description" hint="A short summary of what the buyer receives.">
                <textarea
                  rows={4}
                  maxLength={1500}
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  placeholder="High-speed private servers with unlimited bandwidth..."
                  className={textareaCls}
                />
              </Field>
            </div>
          </Card>

          <Card title="Pricing" description="Prices are charged in NGN from the customer's wallet; USD is shown for reference.">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field label="Price (NGN)" required>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">₦</span>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.priceNGN}
                    onChange={(e) => set("priceNGN", e.target.value)}
                    placeholder="1500"
                    className={`${inputCls} pl-7 tabular-nums`}
                  />
                </div>
              </Field>
              <Field
                label="Price (USD)"
                required
                aside={
                  <button
                    type="button"
                    onClick={() =>
                      set("priceUSD", String(Math.round(((Number(form.priceNGN) || 0) / usdRate) * 100) / 100))
                    }
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    Convert from NGN (₦{usdRate.toLocaleString()} = $1)
                  </button>
                }
              >
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">$</span>
                  <input
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    value={form.priceUSD}
                    onChange={(e) => set("priceUSD", e.target.value)}
                    placeholder="1.00"
                    className={`${inputCls} pl-7 tabular-nums`}
                  />
                </div>
              </Field>
            </div>
          </Card>

          <Card title="Usage rules & warranty" description="One rule per line. Shown to the buyer before they pay.">
            <textarea
              rows={5}
              value={form.rules}
              onChange={(e) => set("rules", e.target.value)}
              placeholder={"Do not change password or email.\n1 device only."}
              className={textareaCls}
            />
            <p className="mt-2 text-xs text-slate-500">{lines(form.rules).length} rule(s)</p>
          </Card>

          {mode === "create" ? (
            <Card
              title="Initial stock"
              description="Optional. Paste one account or key per line — each line is delivered to one buyer."
              actions={
                <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold tabular-nums text-slate-700">
                  {lines(form.initialStock).length} items
                </span>
              }
            >
              <textarea
                rows={6}
                value={form.initialStock}
                onChange={(e) => set("initialStock", e.target.value)}
                placeholder={"user1@gmail.com:Pass9981\nuser2@gmail.com:Secret45\nACTIVATION-KEY-1234"}
                className={`${textareaCls} font-mono text-[13px]`}
              />
            </Card>
          ) : (
            product && <InventoryManager productId={product.id} onCountChange={setStockCount} />
          )}
        </div>

        {/* SIDE COLUMN */}
        <div className="space-y-6 xl:col-span-4">
          <Card title="Status">
            <div className="space-y-4">
              <Toggle
                checked={form.isActive}
                onChange={(v) => set("isActive", v)}
                label="Show in store"
                description="Hidden products stay saved but customers can't see or buy them."
              />
              <div className="border-t border-slate-100" />
              <Toggle
                checked={form.isPopular}
                onChange={(v) => set("isPopular", v)}
                label="Popular badge"
                description="Shows a Popular label and lists the product first."
              />
            </div>
          </Card>

          <Card title="Organization">
            <div className="space-y-5">
              <Field label="Brand / service" required>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={form.brand}
                  onChange={(e) => set("brand", e.target.value)}
                  placeholder="e.g. NordVPN"
                  className={inputCls}
                />
              </Field>

              <Field label="Category" required>
                <select
                  value={form.category}
                  onChange={(e) => set("category", e.target.value)}
                  className={`${inputCls} cursor-pointer`}
                >
                  {categoryNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                  {form.category !== NEW_CATEGORY && !categoryNames.includes(form.category) && (
                    <option value={form.category}>{form.category}</option>
                  )}
                  <option value={NEW_CATEGORY}>+ Create new category…</option>
                </select>
              </Field>
              {form.category === NEW_CATEGORY && (
                <Field label="New category name" required>
                  <input
                    type="text"
                    autoFocus
                    maxLength={60}
                    value={form.newCategory}
                    onChange={(e) => set("newCategory", e.target.value)}
                    placeholder="e.g. 3 MONTHS VPN"
                    className={inputCls}
                  />
                </Field>
              )}

              <Field
                label="Custom Brand Logo (PC Upload)"
                hint="Upload a PNG, JPG, or WebP logo image. If set, this logo will be displayed instead of the badge color/text."
              >
                <div className="flex items-center gap-3">
                  {form.brandLogoUrl ? (
                    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white p-1 shadow-xs">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={form.brandLogoUrl}
                        alt="Custom brand logo"
                        className="h-full w-full object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => set("brandLogoUrl", "")}
                        title="Remove custom logo"
                        className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-white shadow-xs hover:bg-rose-700 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-slate-400">
                      <ImageIcon className="h-6 w-6 stroke-1" />
                    </div>
                  )}

                  <div className="flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <ImageUploadButton
                        onUploaded={(url) => set("brandLogoUrl", url)}
                        onError={(msg) => setNotice({ kind: "error", text: msg })}
                        label={form.brandLogoUrl ? "Change logo from PC" : "Upload logo from PC"}
                      />
                      {form.brandLogoUrl && (
                        <button
                          type="button"
                          onClick={() => set("brandLogoUrl", "")}
                          className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition cursor-pointer"
                        >
                          Remove logo
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {form.brandLogoUrl
                        ? "Custom logo active. Color & text below will act as fallback."
                        : "Optional. Leave empty to use the color & badge text below."}
                    </p>
                  </div>
                </div>
              </Field>

              <Field label="Logo badge text" hint="Fallback when no custom logo is uploaded (up to 5 letters).">
                <input
                  type="text"
                  maxLength={5}
                  value={form.brandLogoText}
                  onChange={(e) => set("brandLogoText", e.target.value.toUpperCase())}
                  placeholder={logoText}
                  className={`${inputCls} uppercase`}
                />
              </Field>

              <div>
                <span className="mb-2 block text-sm font-medium text-slate-700">Brand color</span>
                <div className="grid grid-cols-8 gap-2">
                  {BRAND_COLOR_OPTIONS.map((opt) => {
                    const selected = form.brandColor === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        title={opt.label}
                        aria-label={opt.label}
                        onClick={() => set("brandColor", opt.value)}
                        className={`flex aspect-square items-center justify-center rounded-md ${opt.value} ring-offset-2 transition ${
                          selected ? "ring-2 ring-slate-900" : "hover:opacity-80"
                        }`}
                      >
                        {selected && <Check className="h-4 w-4" strokeWidth={3} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </Card>

          <Card title="Card preview" description="How the product appears in the store." actions={<Eye className="h-4 w-4 text-slate-400" />}>
            <div className="pointer-events-none">
              <ProductCard product={preview} onOpen={() => {}} />
            </div>
          </Card>

          {mode === "edit" && product && (
            <Card title="Delete product" description="Removes the product from the store. Unsold stock is deleted too.">
              <button type="button" onClick={handleDelete} className={`${btnDanger} w-full`}>
                <Trash2 className="h-4 w-4" />
                Delete this product
              </button>
            </Card>
          )}
        </div>
      </div>

      {/* BOTTOM ACTIONS */}
      <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-5">{actions}</div>
    </form>
  );
}

/** Unsold credentials of a product: add lines, review and remove them. */
function InventoryManager({ productId, onCountChange }: { productId: string; onCountChange: (n: number) => void }) {
  const url = `/api/admin/products/${encodeURIComponent(productId)}/stock`;
  const { data, setData, loading, error } = useApi<{ items: StockItem[] }>(url);
  const items = data?.items ?? [];
  const [newLines, setNewLines] = useState("");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const update = (next: StockItem[]) => {
    setData({ items: next });
    onCountChange(next.length);
  };

  const addLines = async () => {
    const toAdd = lines(newLines);
    if (!toAdd.length) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await api<{ added: number; items: StockItem[] }>(url, { body: { lines: toAdd } });
      update(res.items);
      setNewLines("");
      setMsg({ kind: "ok", text: `Added ${res.added} item(s) to stock.` });
    } catch (err) {
      setMsg({ kind: "error", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const removeSelected = async () => {
    if (!selected.size || !confirm(`Remove ${selected.size} unsold item(s) from stock?`)) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await api<{ items: StockItem[] }>(url, { method: "DELETE", body: { ids: [...selected] } });
      update(res.items);
      setSelected(new Set());
      setMsg({ kind: "ok", text: "Selected items removed." });
    } catch (err) {
      setMsg({ kind: "error", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const toggle = (id: number) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  return (
    <Card
      id="inventory"
      title="Stock & credentials"
      description="Each unsold line is delivered automatically to one buyer."
      actions={
        <span
          className={`rounded-md px-2 py-1 text-xs font-semibold tabular-nums ${
            items.length === 0 ? "bg-rose-50 text-rose-700" : items.length <= 2 ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {items.length} in stock
        </span>
      }
      bodyClassName="p-0"
    >
      <div className="space-y-3 p-5">
        {(error || msg) && <Notice kind={msg?.kind ?? "error"}>{msg?.text ?? error}</Notice>}
        <Field label="Add credentials" hint="One account / key per line, e.g. email:password">
          <textarea
            rows={4}
            value={newLines}
            onChange={(e) => setNewLines(e.target.value)}
            placeholder={"user1@gmail.com:Pass9981\nuser2@gmail.com:Secret45"}
            className={`${textareaCls} font-mono text-[13px]`}
          />
        </Field>
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500">{lines(newLines).length} line(s) ready</span>
          <button type="button" onClick={addLines} disabled={busy || !lines(newLines).length} className={btnPrimary}>
            <Upload className="h-4 w-4" />
            Add to stock
          </button>
        </div>
      </div>

      <div className="border-t border-slate-100">
        <div className="flex items-center justify-between px-5 py-3">
          <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <Key className="h-4 w-4 text-slate-400" />
            Unsold items
          </span>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => setSelected(selected.size === items.length ? new Set() : new Set(items.map((i) => i.id)))}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                {selected.size === items.length ? "Clear selection" : "Select all"}
              </button>
            )}
            <button
              type="button"
              onClick={removeSelected}
              disabled={!selected.size || busy}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-rose-200 px-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove ({selected.size})
            </button>
          </div>
        </div>

        {loading && !data ? (
          <p className="px-5 pb-5 text-sm text-slate-400">Loading stock...</p>
        ) : items.length === 0 ? (
          <div className="mx-5 mb-5 flex items-center gap-2 rounded-md border border-dashed border-slate-300 px-4 py-6 text-sm text-slate-500">
            <Plus className="h-4 w-4" />
            No unsold items. Add credentials above so customers can buy this product.
          </div>
        ) : (
          <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto border-t border-slate-100">
            {items.map((it) => (
              <li key={it.id}>
                <label className={`flex cursor-pointer items-center gap-3 px-5 py-2.5 text-sm ${selected.has(it.id) ? "bg-rose-50/60" : "hover:bg-slate-50"}`}>
                  <input
                    type="checkbox"
                    checked={selected.has(it.id)}
                    onChange={() => toggle(it.id)}
                    className="h-4 w-4 rounded border-slate-300 accent-rose-600"
                  />
                  <span className="min-w-0 flex-1 truncate font-mono text-[13px] text-slate-800">{it.content}</span>
                  <span className="shrink-0 text-xs text-slate-400">{timeAgo(it.createdAt)}</span>
                  {selected.has(it.id) && <X className="h-3.5 w-3.5 shrink-0 text-rose-500" />}
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
