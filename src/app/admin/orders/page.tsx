"use client";

import React, { useState } from "react";
import {
  FileText,
  Search,
  CheckCircle2,
  RefreshCw,
  Clock,
  Eye,
  Copy,
  X,
  ShieldAlert,
  Key,
  Undo2,
  AlertCircle,
} from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { api, errorMessage } from "@/lib/api-client";
import { useSite } from "@/context/site-context";
import { compactNgn, formatDateTime, timeAgo } from "@/lib/format";
import type { Order, OrderStats } from "@/lib/types";

export default function AdminOrdersPage() {
  const { settings } = useSite();
  const { data, setData, loading, error, reload } = useApi<{ orders: Order[]; stats: OrderStats }>("/api/admin/orders");
  const orders = data?.orders ?? [];
  const stats = data?.stats;

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [modalMsg, setModalMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) ?? null;

  const filteredOrders = orders.filter((o) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      o.id.toLowerCase().includes(q) ||
      o.customerEmail.toLowerCase().includes(q) ||
      o.productName.toLowerCase().includes(q);
    const matchesStatus = statusFilter === "ALL" || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCopyCredential = (cred: string, keyId: string) => {
    navigator.clipboard.writeText(cred);
    setCopiedKey(keyId);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const applyOrderUpdate = (updated: Order) => {
    if (!data) return;
    setData({ ...data, orders: orders.map((o) => (o.id === updated.id ? updated : o)) });
  };

  const handleIssueReplacement = async (orderId: string, indexes?: number[]) => {
    setBusy(true);
    setModalMsg(null);
    try {
      const res = await api<{ order: Order }>(`/api/admin/orders/${orderId}`, {
        body: { action: "replace", indexes },
      });
      applyOrderUpdate(res.order);
      setModalMsg({ kind: "ok", text: "Fresh replacement credentials delivered to the customer's order." });
      reload();
    } catch (err) {
      setModalMsg({ kind: "error", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleRefund = async (order: Order) => {
    if (!confirm(`Refund ₦${order.totalNGN.toLocaleString()} to ${order.customerEmail}'s wallet for order ${order.id}?`)) return;
    setBusy(true);
    setModalMsg(null);
    try {
      const res = await api<{ order: Order }>(`/api/admin/orders/${order.id}`, { body: { action: "refund" } });
      applyOrderUpdate(res.order);
      setModalMsg({ kind: "ok", text: `Refunded ₦${order.totalNGN.toLocaleString()} to the customer's wallet.` });
      reload();
    } catch (err) {
      setModalMsg({ kind: "error", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 w-full pb-10">

      {/* 1. HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-blue-600 uppercase tracking-wider">
            <FileText className="w-4 h-4" />
            <span>Orders & Delivery Control</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-0.5">
            Customer Orders & Delivered Credentials
          </h1>
          <p className="text-sm text-slate-500">
            View customer purchases, copy delivered VPN passwords/keys, and issue {settings.warrantyDurationHours}-hour warranty replacements.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Automated 0s Delivery</span>
        </div>
      </div>

      {/* 2. STATS ROW */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-bold uppercase">Total Orders</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{stats?.total ?? "—"}</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-bold uppercase">Delivered (0s)</div>
          <div className="text-2xl font-black text-emerald-600 mt-1">{stats?.delivered ?? "—"}</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-bold uppercase">Warranty Replacements</div>
          <div className="text-2xl font-black text-purple-600 mt-1">{stats?.replaced ?? "—"}</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-bold uppercase">Total Volume</div>
          <div className="text-2xl font-black text-blue-600 mt-1">{stats ? compactNgn(stats.volumeNGN) : "—"}</div>
        </div>
      </div>

      {/* 3. SEARCH & STATUS FILTER */}
      <div className="p-3.5 sm:p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Order ID, customer email, or product..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl text-sm text-slate-900 focus:outline-none transition-all font-medium"
          />
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl overflow-x-auto">
          {["ALL", "Delivered", "Replaced", "Refunded"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
                statusFilter === st
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold">{error}</div>}

      {/* 4. ORDERS & CREDENTIALS TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm min-w-[720px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-xs tracking-wider">
              <tr>
                <th className="py-3 px-4 sm:px-5">Order ID & Date</th>
                <th className="py-3 px-4">Customer Contact</th>
                <th className="py-3 px-4">Purchased Product</th>
                <th className="py-3 px-4">Delivered Password / Key</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 sm:px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading && !data && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-slate-400">Loading orders...</td>
                </tr>
              )}
              {data && filteredOrders.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-slate-500">No orders found.</td>
                </tr>
              )}
              {filteredOrders.map((ord) => (
                <tr key={ord.id} className="hover:bg-slate-50/70 transition-colors">
                  {/* ID & DATE */}
                  <td className="py-3.5 px-4 sm:px-5 whitespace-nowrap">
                    <div className="font-mono font-bold text-slate-900 text-sm sm:text-base">{ord.id}</div>
                    <div className="flex items-center gap-1 text-xs text-slate-400 mt-0.5">
                      <Clock className="w-3 h-3" />
                      <span>{timeAgo(ord.createdAt)}</span>
                    </div>
                  </td>

                  {/* CUSTOMER */}
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900 text-sm">{ord.customerEmail}</div>
                    <div className="text-xs text-slate-500 font-mono mt-0.5">
                      {ord.customerContact}
                    </div>
                  </td>

                  {/* PRODUCT */}
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-800 max-w-xs truncate text-sm">
                      {ord.productName}
                    </div>
                    <div className="text-xs text-slate-500">Qty: {ord.quantity} item</div>
                  </td>

                  {/* DELIVERED KEY QUICK PEEK */}
                  <td className="py-3.5 px-4 max-w-xs">
                    <div className="flex items-center gap-1.5 p-1.5 bg-slate-900 text-cyan-300 font-mono text-xs rounded-lg shadow-inner">
                      <Key className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="truncate">{ord.credentials[0] || "No key"}</span>
                      {ord.credentials[0] && (
                        <button
                          onClick={() => handleCopyCredential(ord.credentials[0], ord.id)}
                          className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-white rounded text-[11px] font-sans font-bold shrink-0 transition-colors"
                        >
                          {copiedKey === ord.id ? "Copied" : "Copy"}
                        </button>
                      )}
                    </div>
                  </td>

                  {/* AMOUNT */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="font-black text-slate-900 text-sm">
                      ₦{ord.totalNGN.toLocaleString()}
                    </div>
                    <span className="text-xs font-semibold px-2 py-0.2 rounded bg-slate-100 text-slate-600">
                      {ord.paymentMethod}
                    </span>
                  </td>

                  {/* STATUS */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <StatusBadge status={ord.status} />
                  </td>

                  {/* ACTIONS */}
                  <td className="py-3.5 px-4 sm:px-5 text-right whitespace-nowrap">
                    <button
                      onClick={() => {
                        setModalMsg(null);
                        setSelectedOrderId(ord.id);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white font-bold text-xs sm:text-sm transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Inspect</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. ORDER & CREDENTIALS INSPECT MODAL */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden flex flex-col max-h-[90vh]">

            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-black text-slate-900">
                    Order Details: {selectedOrder.id}
                  </h3>
                  <StatusBadge status={selectedOrder.status} small />
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Customer: {selectedOrder.customerEmail} ({selectedOrder.customerContact})
                </p>
              </div>
              <button
                onClick={() => setSelectedOrderId(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-5 space-y-4 overflow-y-auto">
              {modalMsg && (
                <div
                  className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                    modalMsg.kind === "ok"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-rose-50 border-rose-200 text-rose-700"
                  }`}
                >
                  {modalMsg.kind === "ok" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                  <span>{modalMsg.text}</span>
                </div>
              )}

              <div>
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Item Purchased
                </div>
                <div className="text-base font-bold text-slate-900">
                  {selectedOrder.productName}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Paid ₦{selectedOrder.totalNGN.toLocaleString()} (${selectedOrder.totalUSD} USD) via {selectedOrder.paymentMethod} •{" "}
                  {formatDateTime(selectedOrder.createdAt)}
                </div>
              </div>

              {/* CREDENTIALS BOX */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-700 block">
                  Delivered Account Credentials / Key:
                </span>

                <div className="space-y-2">
                  {selectedOrder.credentials.map((cred, idx) => (
                    <div
                      key={`${cred}-${idx}`}
                      className="p-3 bg-slate-900 text-cyan-300 font-mono text-xs rounded-xl flex items-center justify-between gap-2 shadow-inner"
                    >
                      <span className="truncate select-all">{cred}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => handleCopyCredential(cred, `modal-${idx}`)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-sans font-bold transition-colors flex items-center gap-1"
                        >
                          {copiedKey === `modal-${idx}` ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                        {selectedOrder.status !== "Refunded" && selectedOrder.credentials.length > 1 && (
                          <button
                            onClick={() => handleIssueReplacement(selectedOrder.id, [idx])}
                            disabled={busy}
                            className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-sans font-bold transition-colors flex items-center gap-1 disabled:opacity-50"
                            title="Replace only this credential"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Swap</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {selectedOrder.credentials.length === 0 && (
                    <div className="p-3 bg-slate-100 rounded-xl text-xs text-slate-500">No active credentials on this order.</div>
                  )}
                </div>

                {selectedOrder.replacedCredentials && selectedOrder.replacedCredentials.length > 0 && (
                  <div className="pt-1 space-y-1">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                      Previously replaced ({selectedOrder.replacedCredentials.length})
                    </span>
                    {selectedOrder.replacedCredentials.map((cred, idx) => (
                      <div key={idx} className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] text-slate-400 line-through truncate">
                        {cred}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* WARRANTY REPLACEMENT ACTION */}
              {selectedOrder.status !== "Refunded" && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                    <ShieldAlert className="w-4 h-4 text-amber-600" />
                    <span>{settings.warrantyDurationHours}-Hour Warranty Replacement Control</span>
                  </div>
                  <p className="text-xs text-amber-800 leading-relaxed">
                    If the buyer reports an invalid login within the warranty window, clicking below takes fresh account(s) from this product&apos;s stock and delivers them to the customer immediately.
                  </p>
                  <button
                    onClick={() => handleIssueReplacement(selectedOrder.id)}
                    disabled={busy}
                    className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs sm:text-sm shadow-xs transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <RefreshCw className={`w-4 h-4 ${busy ? "animate-spin" : ""}`} />
                    <span>
                      {selectedOrder.credentials.length > 1
                        ? `Replace All ${selectedOrder.credentials.length} Accounts`
                        : "Issue New Replacement Account"}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              {selectedOrder.status !== "Refunded" ? (
                <button
                  onClick={() => handleRefund(selectedOrder)}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold text-xs disabled:opacity-50"
                >
                  <Undo2 className="w-4 h-4" />
                  <span>Refund to Wallet</span>
                </button>
              ) : (
                <span className="text-xs font-bold text-rose-600">Refunded to customer wallet</span>
              )}
              <button
                onClick={() => setSelectedOrderId(null)}
                className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs"
              >
                Close View
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

function StatusBadge({ status, small = false }: { status: Order["status"]; small?: boolean }) {
  const size = small ? "px-2 py-0.5" : "px-2.5 py-1";
  if (status === "Delivered") {
    return (
      <span className={`inline-flex items-center gap-1 ${size} rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold`}>
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
        Delivered
      </span>
    );
  }
  if (status === "Replaced") {
    return (
      <span className={`inline-flex items-center gap-1 ${size} rounded-full bg-purple-100 text-purple-800 text-xs font-bold`}>
        <RefreshCw className="w-3.5 h-3.5 text-purple-600" />
        Replaced
      </span>
    );
  }
  if (status === "Refunded") {
    return (
      <span className={`inline-flex items-center gap-1 ${size} rounded-full bg-rose-100 text-rose-800 text-xs font-bold`}>
        <Undo2 className="w-3.5 h-3.5 text-rose-600" />
        Refunded
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1 ${size} rounded-full bg-amber-100 text-amber-800 text-xs font-bold`}>
      <Clock className="w-3.5 h-3.5 text-amber-600" />
      Processing
    </span>
  );
}
