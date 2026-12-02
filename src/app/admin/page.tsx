"use client";

import React from "react";
import Link from "next/link";
import {
  DollarSign,
  ShoppingBag,
  Sliders,
  ArrowRight,
  AlertTriangle,
  Plus,
  CheckCircle2,
  Settings,
  MessageSquare,
  Clock,
  RefreshCw,
  CreditCard,
} from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { timeAgo } from "@/lib/format";
import type { AdminOverview } from "@/lib/types";

export default function AdminOverviewPage() {
  const { data, loading, error, reload } = useApi<AdminOverview>("/api/admin/overview");

  const stats = [
    {
      title: "Total Revenue",
      value: data ? `₦${data.totalRevenueNGN.toLocaleString()}.00` : "—",
      subtext:
        data?.revenueChangePct === null || data?.revenueChangePct === undefined
          ? "All-time wallet sales"
          : `${data.revenueChangePct >= 0 ? "+" : ""}${data.revenueChangePct}% vs last month`,
      icon: DollarSign,
      color: "bg-emerald-50 text-emerald-600 border-emerald-200",
      href: "/admin/orders",
    },
    {
      title: "Completed Orders",
      value: data ? `${data.completedOrders}` : "—",
      subtext: "Instant 0s delivery",
      icon: ShoppingBag,
      color: "bg-blue-50 text-blue-600 border-blue-200",
      href: "/admin/orders",
    },
    {
      title: "Active Listed Products",
      value: data ? `${data.activeProducts} Items` : "—",
      subtext: data ? `Across ${data.categoriesCount} categories` : "",
      icon: Sliders,
      color: "bg-purple-50 text-purple-600 border-purple-200",
      href: "/admin/products",
    },
    {
      title: "Contact Inquiries",
      value: data ? `${data.inquiriesTotal} Messages` : "—",
      subtext: data ? `${data.inquiriesUnread} unread` : "From Contact Page",
      icon: MessageSquare,
      color: "bg-amber-50 text-amber-600 border-amber-200",
      href: "/admin/queries",
    },
  ];

  const lowStockItems = data?.lowStock ?? [];
  const recentOrders = data?.recentOrders ?? [];
  const recentInquiries = data?.recentInquiries ?? [];

  return (
    <div className="space-y-6 w-full pb-8">

      {/* 1. TOP WELCOME & QUICK CMS BANNER (TIGHT PADDING & CRISP TYPOGRAPHY) */}
      <div className="p-4 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
            <span>Store Content Management System</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Administrator Dashboard
          </h1>
          <p className="text-sm text-slate-500 max-w-xl">
            Live control over the entire website: modify the Hero banner, logo, products, stock, customer orders, and support inquiries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={reload}
            className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition-all cursor-pointer"
            title="Refresh statistics"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <Link
            href="/admin/hero"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-xs transition-all"
          >
            <Sliders className="w-4 h-4" />
            <span>Hero Banner CMS</span>
          </Link>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow-xs transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add / Edit Product</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold">{error}</div>
      )}

      {/* PENDING DEPOSITS ALERT */}
      {data && data.pendingDeposits > 0 && (
        <Link
          href="/admin/deposits"
          className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center justify-between text-xs sm:text-sm font-bold hover:bg-amber-100/70 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <CreditCard className="w-5 h-5 text-amber-600 shrink-0" />
            <span>
              {data.pendingDeposits} wallet deposit{data.pendingDeposits === 1 ? "" : "s"} waiting for your approval
            </span>
          </div>
          <span className="text-xs text-amber-700 font-semibold inline-flex items-center gap-1">Review <ArrowRight className="w-3.5 h-3.5 inline-block align-[-2px]" /></span>
        </Link>
      )}

      {/* 2. STATS 4-COLUMN CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {stats.map((st, idx) => {
          const Icon = st.icon;
          return (
            <Link
              key={idx}
              href={st.href}
              className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-2 hover:border-blue-400 transition-all block"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase">{st.title}</span>
                <div className={`w-9 h-9 rounded-xl ${st.color} border flex items-center justify-center shrink-0`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-black text-slate-900">{st.value}</div>
                <div className="text-xs text-slate-500 font-semibold mt-0.5">{st.subtext}</div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* 3. TWO-COLUMN LAYOUT: RECENT ORDERS & SUPPORT INQUIRIES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">

        {/* LEFT COLUMN: RECENT PURCHASES (7 COLS) */}
        <div className="lg:col-span-7 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm sm:text-base font-bold text-slate-900">Recent Customer Purchases</h3>
            </div>
            <Link href="/admin/orders" className="text-xs sm:text-sm font-bold text-blue-600 hover:underline">
              View All Orders <ArrowRight className="w-3.5 h-3.5 inline-block align-[-2px]" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm min-w-[480px]">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500 font-bold uppercase text-[11px]">
                  <th className="pb-2">Order ID</th>
                  <th className="pb-2">Product</th>
                  <th className="pb-2">Amount</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {!loading && recentOrders.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-xs text-slate-400">No orders yet.</td>
                  </tr>
                )}
                {recentOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5">
                      <div className="font-mono font-bold text-slate-900">{ord.id}</div>
                      <div className="text-[10px] text-slate-400">{timeAgo(ord.createdAt)}</div>
                    </td>
                    <td className="py-2.5 text-slate-800 max-w-[160px] truncate">{ord.productName}</td>
                    <td className="py-2.5 font-bold text-slate-900">₦{ord.totalNGN.toLocaleString()}.00</td>
                    <td className="py-2.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold border ${
                          ord.status === "Refunded"
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : ord.status === "Replaced"
                            ? "bg-purple-50 text-purple-700 border-purple-200"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {ord.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* RIGHT COLUMN: RECENT CONTACT INQUIRIES (5 COLS) */}
        <div className="lg:col-span-5 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm sm:text-base font-bold text-slate-900">Recent Contact Inquiries</h3>
            </div>
            <Link href="/admin/queries" className="text-xs sm:text-sm font-bold text-blue-600 hover:underline">
              View All ({data?.inquiriesTotal ?? 0}) <ArrowRight className="w-3.5 h-3.5 inline-block align-[-2px]" />
            </Link>
          </div>

          <div className="space-y-2">
            {!loading && recentInquiries.length === 0 && (
              <div className="py-6 text-center text-xs text-slate-400">No inquiries yet.</div>
            )}
            {recentInquiries.map((q) => (
              <Link
                key={q.id}
                href="/admin/queries"
                className="block p-3 rounded-xl bg-slate-50 hover:bg-blue-50/50 border border-slate-200/80 transition-all space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-xs sm:text-sm">{q.name}</span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.2 rounded-full ${
                      q.status === "Resolved" ? "text-emerald-700 bg-emerald-100" : "text-amber-700 bg-amber-100"
                    }`}
                  >
                    {q.status}
                  </span>
                </div>
                <div className="text-xs text-slate-600 truncate font-medium">{q.subject}</div>
                <div className="flex items-center gap-1 text-[11px] text-slate-400">
                  <Clock className="w-3 h-3" />
                  <span>{timeAgo(q.createdAt)}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>

      </div>

      {/* LOW STOCK WARNING */}
      {lowStockItems.length > 0 && (
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-amber-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm sm:text-base font-bold text-slate-900">Low Stock Alerts</h3>
            </div>
            <Link href="/admin/products" className="text-xs sm:text-sm font-bold text-blue-600 hover:underline">
              Upload Logs <ArrowRight className="w-3.5 h-3.5 inline-block align-[-2px]" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {lowStockItems.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="overflow-hidden">
                  <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">{item.name}</div>
                  <div className="text-[11px] text-slate-500">{item.category}</div>
                </div>
                <span
                  className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-bold ${
                    item.stock <= 0 ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {item.stock <= 0 ? "Out of Stock" : `${item.stock} left`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. LOW STOCK & FAST CMS SHORTCUTS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
        <Link
          href="/admin/hero"
          className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs hover:border-blue-400 transition-all flex items-center justify-between group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold shrink-0">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                Hero Banner Customizer
              </div>
              <div className="text-xs text-slate-500">Edit slide images, titles, and buttons</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
        </Link>

        <Link
          href="/admin/products"
          className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs hover:border-blue-400 transition-all flex items-center justify-between group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                Product & Stock Manager
              </div>
              <div className="text-xs text-slate-500">Add accounts, set prices, update quantity</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
        </Link>

        <Link
          href="/admin/settings"
          className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs hover:border-blue-400 transition-all flex items-center justify-between group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold shrink-0">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                Site Identity & Logo
              </div>
              <div className="text-xs text-slate-500">Update WhatsApp, Telegram, and branding</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
        </Link>
      </div>

    </div>
  );
}
