"use client";

import React, { useState } from "react";
import {
  CreditCard,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  AlertCircle,
  Copy,
} from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { api, errorMessage } from "@/lib/api-client";
import { timeAgo } from "@/lib/format";
import type { Deposit } from "@/lib/types";

export default function AdminDepositsPage() {
  const { data, setData, loading, error } = useApi<{ deposits: Deposit[] }>("/api/admin/deposits");
  const deposits = data?.deposits ?? [];

  const [activeTab, setActiveTab] = useState<"ALL" | "Pending" | "Approved" | "Rejected">("ALL");
  const [feedback, setFeedback] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const showFeedback = (text: string, kind: "ok" | "error" = "ok") => {
    setFeedback({ kind, text });
    setTimeout(() => setFeedback(null), 3500);
  };

  const review = async (id: string, action: "approve" | "reject", note?: string) => {
    setBusyId(id);
    try {
      const res = await api<{ deposit: Deposit }>(`/api/admin/deposits/${id}`, { body: { action, note } });
      setData({ deposits: deposits.map((d) => (d.id === id ? res.deposit : d)) });
      return res.deposit;
    } finally {
      setBusyId(null);
    }
  };

  const handleApprove = async (id: string, email: string, amountNGN: number) => {
    if (!confirm(`Approve ${id} and credit ₦${amountNGN.toLocaleString()} to ${email}?\n\nOnly approve after confirming the payment arrived.`)) return;
    try {
      await review(id, "approve");
      showFeedback(`Approved deposit ${id}! Credited ₦${amountNGN.toLocaleString()} to ${email}.`);
    } catch (err) {
      showFeedback(errorMessage(err), "error");
    }
  };

  const handleReject = async (id: string) => {
    const note = prompt("Reason for rejection (shown to the customer, optional):", "Payment not found");
    if (note === null) return;
    try {
      await review(id, "reject", note);
      showFeedback(`Deposit ${id} has been rejected.`);
    } catch (err) {
      showFeedback(errorMessage(err), "error");
    }
  };

  const filteredDeposits = deposits.filter((d) => {
    if (activeTab === "ALL") return true;
    return d.status === activeTab;
  });

  const pendingCount = deposits.filter((d) => d.status === "Pending").length;

  return (
    <div className="space-y-6 w-full pb-10">
      
      {/* 1. HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-blue-600 uppercase tracking-wider">
            <CreditCard className="w-4 h-4" />
            <span>Financial Approvals</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-0.5">
            Wallet Deposit Approvals
          </h1>
          <p className="text-sm text-slate-500">
            Verify blockchain transactions and bank payment proofs to credit user wallets.
          </p>
        </div>

        {pendingCount > 0 && (
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold animate-pulse">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>{pendingCount} Pending Approvals Require Attention</span>
          </div>
        )}
      </div>

      {/* FEEDBACK TOAST */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between text-xs sm:text-sm font-bold animate-in fade-in duration-150 ${
            feedback.kind === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.kind === "ok" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600" />
            )}
            <span>{feedback.text}</span>
          </div>
          <span className="text-xs font-semibold">{feedback.kind === "ok" ? "Done" : "Error"}</span>
        </div>
      )}

      {error && <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold">{error}</div>}

      {/* 2. TABS */}
      <div className="flex items-center gap-2 p-1.5 bg-white border border-slate-200 rounded-2xl w-fit shadow-2xs">
        {(["ALL", "Pending", "Approved", "Rejected"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeTab === tab
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            {tab} {tab === "Pending" && pendingCount > 0 && `(${pendingCount})`}
          </button>
        ))}
      </div>

      {/* 3. DEPOSITS TABLE */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm min-w-[680px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3.5 px-4 sm:px-6">Deposit ID & Time</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Method & Hash</th>
                <th className="py-3.5 px-4">Amount (NGN / USD)</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Review Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading && !data && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-slate-400">Loading deposits...</td>
                </tr>
              )}
              {data && filteredDeposits.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-slate-500">No deposits in this tab.</td>
                </tr>
              )}
              {filteredDeposits.map((dep) => (
                <tr key={dep.id} className="hover:bg-slate-50/60 transition-colors">
                  {/* ID & TIME */}
                  <td className="py-4 px-4 sm:px-6">
                    <div className="font-mono font-bold text-slate-900">{dep.id}</div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5">
                      <Clock className="w-3 h-3" />
                      <span>{timeAgo(dep.createdAt)}</span>
                    </div>
                  </td>

                  {/* CUSTOMER */}
                  <td className="py-4 px-4">
                    <div className="font-bold text-slate-900">{dep.customerEmail}</div>
                    <div className="text-[10px] text-slate-400">Verified Buyer</div>
                  </td>

                  {/* METHOD & TX HASH */}
                  <td className="py-4 px-4 max-w-xs">
                    <div className="font-bold text-slate-800">{dep.method}</div>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(dep.txHash);
                        setCopied(dep.id);
                        setTimeout(() => setCopied(null), 1500);
                      }}
                      className="flex items-center gap-1 max-w-full text-[11px] text-blue-600 font-mono hover:text-blue-800 text-left"
                      title="Copy transaction hash"
                    >
                      <span className="truncate">Tx: {dep.txHash}</span>
                      {copied === dep.id ? <CheckCircle2 className="w-3 h-3 shrink-0 text-emerald-600" /> : <Copy className="w-3 h-3 shrink-0" />}
                    </button>
                    {dep.adminNote && <div className="text-[10px] text-slate-400 truncate">Note: {dep.adminNote}</div>}
                  </td>

                  {/* AMOUNT */}
                  <td className="py-4 px-4 whitespace-nowrap">
                    <div className="font-black text-slate-900 text-sm">
                      ₦{dep.amountNGN.toLocaleString()}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-400">
                      ${dep.amountUSD.toFixed(2)} USD
                    </div>
                  </td>

                  {/* STATUS */}
                  <td className="py-4 px-4 whitespace-nowrap">
                    {dep.status === "Pending" && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
                        <Clock className="w-3 h-3 text-amber-600" />
                        Pending Review
                      </span>
                    )}
                    {dep.status === "Approved" && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Approved & Credited
                      </span>
                    )}
                    {dep.status === "Rejected" && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-800 border border-rose-200 text-xs font-bold">
                        <XCircle className="w-3 h-3 text-rose-600" />
                        Rejected
                      </span>
                    )}
                  </td>

                  {/* ACTION BUTTONS */}
                  <td className="py-4 px-4 sm:px-6 text-right whitespace-nowrap">
                    {dep.status === "Pending" ? (
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleApprove(dep.id, dep.customerEmail, dep.amountNGN)}
                          disabled={busyId === dep.id}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors disabled:opacity-50"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleReject(dep.id)}
                          disabled={busyId === dep.id}
                          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 font-bold text-xs transition-colors disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400 font-medium">
                        {dep.reviewedAt ? `Reviewed ${timeAgo(dep.reviewedAt)}` : "Completed"}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
