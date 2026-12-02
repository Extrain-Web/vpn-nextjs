"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Eye, Edit2, Trash2, Download, PackageSearch, ShoppingBag, CheckCircle2, RefreshCw, Wallet } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { api, errorMessage } from "@/lib/api-client";
import { compactNgn, formatDateTime, timeAgo } from "@/lib/format";
import Pagination, { usePaged } from "@/components/pagination";
import { Notice, OrderStatusBadge, PageHeader, btnSecondary, iconBtn, inputCls } from "@/components/ui";
import type { Order, OrderStats, OrderStatus } from "@/lib/types";

const PER_PAGE = 20;
type Tab = "ALL" | OrderStatus;

function csvCell(v: unknown) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function AdminOrdersPage() {
  const { data, setData, loading, error } = useApi<{ orders: Order[]; stats: OrderStats }>("/api/admin/orders");
  const orders = useMemo(() => data?.orders ?? [], [data]);
  const stats = data?.stats;

  const [searchQuery, setSearchQuery] = useState("");
  const [tab, setTab] = useState<Tab>("ALL");
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return orders.filter((o) => {
      const matchesTab = tab === "ALL" || o.status === tab;
      const matchesSearch =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        (o.customerName ?? "").toLowerCase().includes(q) ||
        o.productName.toLowerCase().includes(q);
      return matchesTab && matchesSearch;
    });
  }, [orders, tab, searchQuery]);

  const { page, setPage, totalPages, pageItems } = usePaged(filtered, PER_PAGE, `${tab}|${searchQuery}`);

  const countOf = (s: Tab) => (s === "ALL" ? orders.length : orders.filter((o) => o.status === s).length);
  const tabs: Tab[] = ["ALL", "Delivered", "Replaced", "Refunded"];

  const handleDelete = async (order: Order) => {
    const warning =
      order.status === "Refunded"
        ? ""
        : "\n\nThis only removes the record — no money is returned. Use Refund on the order page to pay the customer back.";
    if (!confirm(`Delete order ${order.id}?${warning}`)) return;
    try {
      await api(`/api/admin/orders/${encodeURIComponent(order.id)}`, { method: "DELETE" });
      if (data) setData({ ...data, orders: orders.filter((o) => o.id !== order.id), stats: { ...data.stats, total: data.stats.total - 1 } });
      setToast({ kind: "ok", text: `Order ${order.id} deleted.` });
    } catch (err) {
      setToast({ kind: "error", text: errorMessage(err) });
    }
  };

  const exportCsv = () => {
    const header = ["Order ID", "Date", "Customer", "Email", "Contact", "Product", "Qty", "Total NGN", "Total USD", "Payment", "Status"];
    const rows = filtered.map((o) => [
      o.id,
      o.createdAt,
      o.customerName ?? "",
      o.customerEmail,
      o.customerContact,
      o.productName,
      o.quantity,
      o.totalNGN,
      o.totalUSD,
      o.paymentMethod,
      o.status,
    ]);
    const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const statCards = [
    { label: "Total orders", value: stats?.total, icon: ShoppingBag, tone: "text-slate-900" },
    { label: "Delivered", value: stats?.delivered, icon: CheckCircle2, tone: "text-emerald-600" },
    { label: "Warranty replacements", value: stats?.replaced, icon: RefreshCw, tone: "text-violet-600" },
    { label: "Sales volume", value: stats ? compactNgn(stats.volumeNGN) : undefined, icon: Wallet, tone: "text-blue-600" },
  ];

  return (
    <div className="w-full space-y-6 pb-10">
      <PageHeader
        title="Orders"
        description="Every wallet purchase with the credentials that were delivered."
        actions={
          <button type="button" onClick={exportCsv} disabled={!filtered.length} className={btnSecondary}>
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        }
      />

      {toast && <Notice kind={toast.kind}>{toast.text}</Notice>}
      {error && <Notice kind="error">{error}</Notice>}

      {/* STATS */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {statCards.map((s) => (
          <div key={s.label} className="rounded-lg border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <s.icon className="h-4 w-4 text-slate-400" />
              {s.label}
            </div>
            <div className={`mt-2 text-2xl font-bold tabular-nums ${s.tone}`}>{s.value ?? "—"}</div>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-slate-200 bg-white shadow-xs">
        {/* TOOLBAR */}
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex gap-1 overflow-x-auto rounded-md bg-slate-100 p-1">
            {tabs.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                  tab === t ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {t === "ALL" ? "All" : t}
                <span className="text-xs tabular-nums text-slate-400">{countOf(t)}</span>
              </button>
            ))}
          </div>
          <div className="relative lg:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search order ID, customer or product..."
              className={`${inputCls} pl-9`}
            />
          </div>
        </div>

        {/* TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Payment</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="w-28 px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && !data && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                    Loading orders...
                  </td>
                </tr>
              )}
              {data && pageItems.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <PackageSearch className="mx-auto h-7 w-7 text-slate-300" />
                    <p className="mt-2 text-slate-500">{orders.length ? "No orders match these filters." : "No orders yet."}</p>
                  </td>
                </tr>
              )}
              {pageItems.map((o) => {
                const href = `/admin/orders/${encodeURIComponent(o.id)}`;
                return (
                  <tr key={o.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3">
                      <Link href={href} className="font-mono font-semibold text-slate-900 hover:text-blue-600">
                        {o.id}
                      </Link>
                      <div className="text-xs text-slate-500" title={formatDateTime(o.createdAt)}>
                        {timeAgo(o.createdAt)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="max-w-[200px] truncate font-medium text-slate-900">{o.customerName ?? o.customerEmail}</div>
                      <div className="max-w-[200px] truncate text-xs text-slate-500">
                        {o.customerName ? o.customerEmail : o.customerContact}
                      </div>
                    </td>
                    <td className="w-full max-w-0 px-4 py-3">
                      <div className="truncate text-slate-900" title={o.productName}>{o.productName}</div>
                      <div className="text-xs text-slate-500">Qty {o.quantity}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                      <div className="font-semibold text-slate-900">₦{o.totalNGN.toLocaleString()}</div>
                      <div className="text-xs text-slate-500">${o.totalUSD.toFixed(2)}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">{o.paymentMethod}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <OrderStatusBadge status={o.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link href={href} className={iconBtn} title="View details">
                          <Eye className="h-4 w-4" />
                        </Link>
                        <Link href={`${href}/edit`} className={iconBtn} title="Edit order">
                          <Edit2 className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(o)}
                          className={`${iconBtn} hover:bg-rose-50 hover:text-rose-600`}
                          title="Delete order"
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
        {data && filtered.length > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-sm text-slate-500 sm:flex-row">
            <span>
              {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, filtered.length)} of {filtered.length} orders
            </span>
            <div className="[&>nav]:mt-0">
              <Pagination page={page} totalPages={totalPages} onChange={setPage} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
