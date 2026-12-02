"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Clock, LifeBuoy, PackageOpen, Search, ShieldOff, Store, Undo2 } from "lucide-react";
import { useCurrency } from "@/context/currency-context";
import { useSite } from "@/context/site-context";
import { useApi } from "@/hooks/use-api";
import { formatDateTime, warrantyState } from "@/lib/format";
import Pagination, { usePaged } from "@/components/pagination";
import CredentialList from "@/components/dashboard/credential-list";
import { EmptyState, Notice, OrderStatusBadge, PageHeader, btnPrimary, inputCls } from "@/components/ui";
import type { Order, OrderStatus } from "@/lib/types";

const PER_PAGE = 10;
type Tab = "ALL" | OrderStatus;

export default function CustomerDashboardOrdersPage() {
  const { formatPrice } = useCurrency();
  const { settings } = useSite();
  const { data, loading, error } = useApi<{ orders: Order[] }>("/api/account/orders");
  const orders = useMemo(() => data?.orders ?? [], [data]);
  const [searchQuery, setSearchQuery] = useState("");
  const [tab, setTab] = useState<Tab>("ALL");

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return orders.filter(
      (o) =>
        (tab === "ALL" || o.status === tab) &&
        (!q || o.id.toLowerCase().includes(q) || o.productName.toLowerCase().includes(q))
    );
  }, [orders, tab, searchQuery]);
  const { page, setPage, totalPages, pageItems } = usePaged(filtered, PER_PAGE, `${tab}|${searchQuery}`);

  // Only show the status tabs that actually have orders
  const tabs: Tab[] = ["ALL", ...(["Delivered", "Replaced", "Refunded"] as const).filter((s) => orders.some((o) => o.status === s))];
  const countOf = (t: Tab) => (t === "ALL" ? orders.length : orders.filter((o) => o.status === t).length);

  return (
    <div className="w-full space-y-6 pb-10">
      <PageHeader
        title="Orders"
        description="Every purchase and the logins delivered to you."
        actions={
          <Link href="/products" className={btnPrimary}>
            <Store className="h-4 w-4" />
            Shop products
          </Link>
        }
      />

      {error && <Notice kind="error">{error}</Notice>}

      {/* TOOLBAR */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {tabs.length > 1 ? (
          <div className="flex gap-1 overflow-x-auto rounded-md border border-slate-200 bg-white p-1">
            {tabs.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                  tab === t ? "bg-slate-100 text-slate-900" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {t === "ALL" ? "All" : t}
                <span className="text-xs tabular-nums text-slate-400">{countOf(t)}</span>
              </button>
            ))}
          </div>
        ) : (
          <span className="text-sm text-slate-500">
            {data ? `${orders.length} order${orders.length === 1 ? "" : "s"}` : ""}
          </span>
        )}
        <div className="relative sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order ID or product..."
            className={`${inputCls} pl-9`}
          />
        </div>
      </div>

      {/* LIST */}
      {loading && !data ? (
        <div className="rounded-lg border border-slate-200 bg-white px-5 py-14 text-center text-sm text-slate-400">
          Loading your orders...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white">
          {orders.length === 0 ? (
            <EmptyState
              icon={PackageOpen}
              title="No orders yet"
              description="When you buy an account, its login details show up here instantly."
              action={
                <Link href="/products" className={btnPrimary}>
                  Browse products
                </Link>
              }
            />
          ) : (
            <EmptyState icon={Search} title="No matching orders" description="Try a different order ID or product name." />
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {pageItems.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              total={formatPrice(order.totalNGN, order.totalUSD)}
              warrantyHours={settings.warrantyDurationHours}
            />
          ))}
          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </div>
      )}
    </div>
  );
}

function OrderCard({ order, total, warrantyHours }: { order: Order; total: string; warrantyHours: number }) {
  const warranty = warrantyState(order.createdAt, warrantyHours);
  const supportHref = `/dashboard/support?orderId=${encodeURIComponent(order.id)}`;

  return (
    <article className="rounded-lg border border-slate-200 bg-white shadow-xs">
      <header className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="font-semibold text-slate-900">{order.productName}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
            <span className="font-mono font-medium text-slate-700">{order.id}</span>
            <span className="text-slate-300">·</span>
            <span>{formatDateTime(order.createdAt)}</span>
            <span className="text-slate-300">·</span>
            <span>Qty {order.quantity}</span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end sm:gap-1.5">
          <span className="text-base font-bold tabular-nums text-slate-900">{total}</span>
          <OrderStatusBadge status={order.status} />
        </div>
      </header>

      <div className="px-5 py-4">
        {order.status === "Refunded" ? (
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <Undo2 className="h-4 w-4 text-slate-400" />
            This order was refunded to your wallet.
          </p>
        ) : (
          <CredentialList items={order.credentials} />
        )}
      </div>

      {order.status !== "Refunded" && (
        <footer className="flex flex-col gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          {warranty.active ? (
            <span className="flex items-center gap-2 text-emerald-700">
              <Clock className="h-4 w-4" />
              Replacement warranty active · {warranty.left} left
            </span>
          ) : (
            <span className="flex items-center gap-2 text-slate-500">
              <ShieldOff className="h-4 w-4 text-slate-400" />
              Replacement warranty ended
            </span>
          )}
          <Link href={supportHref} className="inline-flex items-center gap-1.5 font-medium text-blue-600 hover:text-blue-700">
            <LifeBuoy className="h-4 w-4" />
            Report a problem
          </Link>
        </footer>
      )}
    </article>
  );
}
