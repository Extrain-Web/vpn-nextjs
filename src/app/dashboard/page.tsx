"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Headphones,
  KeyRound,
  Mail,
  MessageCircle,
  PackageOpen,
  Plus,
  Send,
  ShieldCheck,
  Store,
  Wallet,
} from "lucide-react";
import { useCurrency } from "@/context/currency-context";
import { useAuth } from "@/context/auth-context";
import { useSite } from "@/context/site-context";
import { useApi } from "@/hooks/use-api";
import { api, errorMessage } from "@/lib/api-client";
import { formatDate, timeAgo, warrantyState } from "@/lib/format";
import CredentialList from "@/components/dashboard/credential-list";
import {
  Card,
  EmptyState,
  Notice,
  OrderStatusBadge,
  PageHeader,
  btnPrimary,
  btnSecondary,
} from "@/components/ui";
import type { Inquiry, Order } from "@/lib/types";

export default function CustomerDashboardPage() {
  const { formatPrice, formatSecondary } = useCurrency();
  const { user, setBalance } = useAuth();
  const { settings } = useSite();
  const { data, loading } = useApi<{ orders: Order[] }>("/api/account/orders");
  const { data: ticketData } = useApi<{ tickets: Inquiry[] }>("/api/account/tickets");
  const orders = data?.orders ?? [];
  const openTickets = ticketData ? ticketData.tickets.filter((t) => t.status !== "Resolved").length : null;
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const balanceNGN = user?.balanceNGN ?? 0;
  const firstName = (user?.name ?? "").trim().split(/\s+/)[0] || "there";
  const hours = settings.warrantyDurationHours;
  const latest = orders[0] ?? null;
  const latestWarranty = latest ? warrantyState(latest.createdAt, hours) : null;
  const delivered = orders.reduce((n, o) => n + o.credentials.length, 0);

  const addDemoFunds = async () => {
    setToast(null);
    try {
      const res = await api<{ balanceNGN: number }>("/api/account/demo-topup", { body: { amountNGN: 10000 } });
      setBalance(res.balanceNGN);
      setToast({ kind: "ok", text: "₦10,000 demo balance added to your wallet." });
    } catch (e) {
      setToast({ kind: "error", text: errorMessage(e) });
    }
  };

  const stats = [
    {
      label: "Wallet balance",
      value: formatPrice(balanceNGN),
      sub: formatSecondary(balanceNGN),
      icon: Wallet,
      link: { label: "Add funds", href: "/dashboard/wallet" },
    },
    {
      label: "Orders",
      value: data ? String(orders.length) : "—",
      sub: data ? `${delivered} login${delivered === 1 ? "" : "s"} delivered` : "Loading...",
      icon: KeyRound,
      link: { label: "View orders", href: "/dashboard/orders" },
    },
    {
      label: "Open tickets",
      value: openTickets === null ? "—" : String(openTickets),
      sub: "Support requests in progress",
      icon: Headphones,
      link: { label: "Get help", href: "/dashboard/support" },
    },
    {
      label: "Replacement warranty",
      value: `${hours} hour${hours === 1 ? "" : "s"}`,
      sub: "From the time of purchase",
      icon: ShieldCheck,
      link: { label: "How it works", href: "/dashboard/support" },
    },
  ];

  return (
    <div className="w-full space-y-6 pb-10">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description="Your orders, logins and wallet in one place."
        actions={
          <>
            {settings.demoTopupEnabled && (
              <button type="button" onClick={addDemoFunds} className={btnSecondary}>
                <Plus className="h-4 w-4" />
                Demo ₦10,000
              </button>
            )}
            <Link href="/products" className={btnPrimary}>
              <Store className="h-4 w-4" />
              Shop products
            </Link>
          </>
        }
      />

      {toast && <Notice kind={toast.kind}>{toast.text}</Notice>}

      {/* STATS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">{s.label}</span>
              <s.icon className="h-4 w-4 text-slate-400" />
            </div>
            <div className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-slate-900">{s.value}</div>
            <div className="mt-0.5 truncate text-xs text-slate-500">{s.sub}</div>
            <Link
              href={s.link.href}
              className="mt-4 inline-flex items-center gap-1 self-start text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              {s.link.label}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          {/* LATEST ORDER */}
          <Card
            title="Latest order"
            description={latest ? `${latest.id} · ${timeAgo(latest.createdAt)}` : undefined}
            actions={
              latest && (
                <Link href="/dashboard/orders" className="text-sm font-medium text-blue-600 hover:text-blue-700">
                  All orders
                </Link>
              )
            }
            bodyClassName={latest ? "p-5" : ""}
          >
            {!latest ? (
              loading && !data ? (
                <div className="px-5 py-12 text-center text-sm text-slate-400">Loading...</div>
              ) : (
                <EmptyState
                  icon={PackageOpen}
                  title="No orders yet"
                  description="Logins you buy appear here the moment payment goes through."
                  action={
                    <Link href="/products" className={btnPrimary}>
                      Browse products
                    </Link>
                  }
                />
              )
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-slate-900">{latest.productName}</h3>
                    <p className="mt-0.5 text-sm text-slate-500">
                      Qty {latest.quantity} · {formatPrice(latest.totalNGN, latest.totalUSD)}
                    </p>
                  </div>
                  <OrderStatusBadge status={latest.status} />
                </div>
                <CredentialList items={latest.credentials} />
                {latest.status !== "Refunded" && latestWarranty && (
                  <p className="text-sm text-slate-500">
                    {latestWarranty.active ? (
                      <>
                        Something wrong with a login? You can request a replacement for the next{" "}
                        <span className="font-medium text-slate-900">{latestWarranty.left}</span>.{" "}
                        <Link
                          href={`/dashboard/support?orderId=${encodeURIComponent(latest.id)}`}
                          className="font-medium text-blue-600 hover:text-blue-700"
                        >
                          Report a problem
                        </Link>
                      </>
                    ) : (
                      "The replacement warranty for this order has ended."
                    )}
                  </p>
                )}
              </div>
            )}
          </Card>

          {/* RECENT ORDERS */}
          {orders.length > 1 && (
            <Card title="Recent orders" bodyClassName="">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                    <tr>
                      <th className="px-5 py-2.5 font-medium">Order</th>
                      <th className="px-5 py-2.5 font-medium">Product</th>
                      <th className="px-5 py-2.5 text-right font-medium">Total</th>
                      <th className="px-5 py-2.5 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders.slice(0, 5).map((o) => (
                      <tr key={o.id} className="hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-5 py-3">
                          <div className="font-mono font-semibold text-slate-900">{o.id}</div>
                          <div className="text-xs text-slate-500">{timeAgo(o.createdAt)}</div>
                        </td>
                        <td className="w-full max-w-0 px-5 py-3">
                          <div className="truncate text-slate-900" title={o.productName}>
                            {o.productName}
                          </div>
                          <div className="text-xs text-slate-500">Qty {o.quantity}</div>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-right font-semibold tabular-nums text-slate-900">
                          {formatPrice(o.totalNGN, o.totalUSD)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3">
                          <OrderStatusBadge status={o.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-6 xl:col-span-4">
          {/* ACCOUNT */}
          <Card
            title="Account"
            actions={
              <Link href="/dashboard/profile" className="text-sm font-medium text-blue-600 hover:text-blue-700">
                Edit
              </Link>
            }
          >
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-slate-500">Name</dt>
                <dd className="font-medium text-slate-900">{user?.name}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Email</dt>
                <dd className="break-all font-medium text-slate-900">{user?.email}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Member since</dt>
                <dd className="font-medium text-slate-900">{formatDate(user?.createdAt)}</dd>
              </div>
            </dl>
          </Card>

          {/* HELP */}
          <Card title="Need help?" description="Our team replies around the clock." bodyClassName="p-2">
            <ul>
              {[
                { label: "WhatsApp", detail: "Chat with support", href: settings.whatsappLink, icon: MessageCircle },
                { label: "Telegram", detail: "Updates and stock drops", href: settings.telegramChannel, icon: Send },
                {
                  label: "Email",
                  detail: settings.supportEmail,
                  href: settings.supportEmail ? `mailto:${settings.supportEmail}` : "",
                  icon: Mail,
                },
              ]
                .filter((c) => c.href)
                .map((c) => (
                  <li key={c.label}>
                    <a
                      href={c.href}
                      target={c.href.startsWith("http") ? "_blank" : undefined}
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 rounded-md px-3 py-2.5 transition-colors hover:bg-slate-50"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-500">
                        <c.icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-slate-900">{c.label}</span>
                        <span className="block truncate text-xs text-slate-500">{c.detail}</span>
                      </span>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400" />
                    </a>
                  </li>
                ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
