"use client";

import React, { useState } from "react";
import {
  Users,
  Search,
  Wallet,
  ShieldCheck,
  Ban,
  CheckCircle2,
  AlertCircle,
  X,
  KeyRound,
  PlusCircle,
  MinusCircle,
  Clock,
  Crown,
} from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/context/auth-context";
import { api, errorMessage } from "@/lib/api-client";
import { formatDate, timeAgo } from "@/lib/format";
import type { AdminUserRow } from "@/lib/types";

export default function AdminUsersPage() {
  const { user: me, refreshUser } = useAuth();
  const { data, setData, loading, error } = useApi<{ users: AdminUserRow[] }>("/api/admin/users");
  const users = data?.users ?? [];
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | "customer" | "admin" | "banned">("ALL");
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [balanceUser, setBalanceUser] = useState<AdminUserRow | null>(null);
  const [passwordUser, setPasswordUser] = useState<AdminUserRow | null>(null);

  const showToast = (text: string, kind: "ok" | "error" = "ok") => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 3500);
  };

  const applyUpdate = (u: AdminUserRow) => setData({ users: users.map((x) => (x.id === u.id ? u : x)) });

  const patchUser = async (u: AdminUserRow, body: Record<string, unknown>, okText: string) => {
    try {
      const res = await api<{ user: AdminUserRow }>(`/api/admin/users/${u.id}`, { method: "PATCH", body });
      applyUpdate(res.user);
      showToast(okText);
      return true;
    } catch (err) {
      showToast(errorMessage(err), "error");
      return false;
    }
  };

  const filtered = users.filter((u) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.phone.toLowerCase().includes(q);
    const matchesRole =
      roleFilter === "ALL" ||
      (roleFilter === "banned" ? u.status === "banned" : u.role === roleFilter && u.status === "active");
    return matchesSearch && matchesRole;
  });

  const customers = users.filter((u) => u.role === "customer");
  const totalBalance = customers.reduce((n, u) => n + u.balanceNGN, 0);

  return (
    <div className="space-y-6 w-full pb-10">
      {/* 1. HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-blue-600 uppercase tracking-wider">
            <Users className="w-4 h-4" />
            <span>Customer Accounts</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-0.5">Customers & Wallets</h1>
          <p className="text-sm text-slate-500">
            View registered buyers, adjust wallet balances, reset passwords, promote admins or suspend accounts.
          </p>
        </div>
      </div>

      {/* 2. STATS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-bold uppercase">Customers</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{data ? customers.length : "—"}</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-bold uppercase">Administrators</div>
          <div className="text-2xl font-black text-amber-600 mt-1">{data ? users.filter((u) => u.role === "admin").length : "—"}</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-bold uppercase">Wallet Liabilities</div>
          <div className="text-2xl font-black text-emerald-600 mt-1">{data ? `₦${totalBalance.toLocaleString()}` : "—"}</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-bold uppercase">Suspended</div>
          <div className="text-2xl font-black text-rose-600 mt-1">{data ? users.filter((u) => u.status === "banned").length : "—"}</div>
        </div>
      </div>

      {toast && (
        <div
          className={`p-4 rounded-2xl border flex items-center gap-2.5 text-xs sm:text-sm font-bold animate-in fade-in duration-150 ${
            toast.kind === "ok" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {toast.kind === "ok" ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <AlertCircle className="w-5 h-5 text-rose-600" />}
          <span>{toast.text}</span>
        </div>
      )}

      {/* 3. SEARCH & FILTER */}
      <div className="p-3.5 sm:p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, email or phone..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl text-sm text-slate-900 focus:outline-none transition-all font-medium"
          />
        </div>
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl overflow-x-auto">
          {(["ALL", "customer", "admin", "banned"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all whitespace-nowrap capitalize ${
                roleFilter === r ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {r === "ALL" ? "All" : r === "customer" ? "Customers" : r === "admin" ? "Admins" : "Suspended"}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold">{error}</div>}

      {/* 4. TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm min-w-[860px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-xs tracking-wider">
              <tr>
                <th className="py-3 px-4 sm:px-5">Account</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Wallet Balance</th>
                <th className="py-3 px-4">Orders / Spent</th>
                <th className="py-3 px-4">Joined / Last Login</th>
                <th className="py-3 px-4 sm:px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading && !data && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-slate-400">Loading accounts...</td>
                </tr>
              )}
              {data && filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-slate-500">No accounts found.</td>
                </tr>
              )}
              {filtered.map((u) => {
                const isMe = u.id === me?.id;
                return (
                  <tr key={u.id} className={`hover:bg-slate-50/70 transition-colors ${u.status === "banned" ? "opacity-60" : ""}`}>
                    <td className="py-3.5 px-4 sm:px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-600/10 border border-blue-200 text-blue-700 flex items-center justify-center font-black text-xs shrink-0">
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="overflow-hidden">
                          <div className="font-bold text-slate-900 truncate">
                            {u.name} {isMe && <span className="text-[10px] text-blue-600 font-bold">(you)</span>}
                          </div>
                          <div className="text-xs text-slate-500 truncate">{u.email}</div>
                          {u.phone && <div className="text-[11px] text-emerald-600 font-mono truncate">{u.phone}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {u.role === "admin" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                          <Crown className="w-3.5 h-3.5" />
                          Admin
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                          Customer
                        </span>
                      )}
                      {u.status === "banned" && (
                        <span className="ml-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold">
                          <Ban className="w-3 h-3" />
                          Suspended
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-black text-slate-900">₦{u.balanceNGN.toLocaleString()}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-bold text-slate-900">{u.ordersCount} orders</div>
                      <div className="text-xs text-slate-500">₦{u.totalSpentNGN.toLocaleString()} spent</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-500">
                      <div>{formatDate(u.createdAt)}</div>
                      <div className="flex items-center gap-1 text-slate-400">
                        <Clock className="w-3 h-3" />
                        <span>{u.lastLoginAt ? timeAgo(u.lastLoginAt) : "Never"}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 sm:px-5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setBalanceUser(u)}
                          className="p-2 rounded-xl bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-600 transition-colors"
                          title="Adjust wallet balance"
                        >
                          <Wallet className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setPasswordUser(u)}
                          className="p-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-600 transition-colors"
                          title="Reset password"
                        >
                          <KeyRound className="w-4 h-4" />
                        </button>
                        {!isMe && (
                          <>
                            <button
                              onClick={() => {
                                const toAdmin = u.role !== "admin";
                                if (!confirm(toAdmin ? `Give ${u.email} full admin access?` : `Remove admin access from ${u.email}?`)) return;
                                patchUser(u, { role: toAdmin ? "admin" : "customer" }, toAdmin ? `${u.name} is now an admin.` : `${u.name} is now a customer.`);
                              }}
                              className="p-2 rounded-xl bg-slate-100 hover:bg-amber-50 text-slate-600 hover:text-amber-600 transition-colors"
                              title={u.role === "admin" ? "Remove admin role" : "Make admin"}
                            >
                              <ShieldCheck className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                const ban = u.status !== "banned";
                                if (!confirm(ban ? `Suspend ${u.email}? They will be signed out immediately.` : `Re-activate ${u.email}?`)) return;
                                patchUser(u, { status: ban ? "banned" : "active" }, ban ? `${u.name} has been suspended.` : `${u.name} has been re-activated.`);
                              }}
                              className={`p-2 rounded-xl transition-colors ${
                                u.status === "banned"
                                  ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                                  : "bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                              }`}
                              title={u.status === "banned" ? "Re-activate account" : "Suspend account"}
                            >
                              {u.status === "banned" ? <CheckCircle2 className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {balanceUser && (
        <BalanceModal
          user={balanceUser}
          onClose={() => setBalanceUser(null)}
          onDone={(u) => {
            applyUpdate(u);
            setBalanceUser(null);
            showToast(`Wallet updated. New balance for ${u.name}: ₦${u.balanceNGN.toLocaleString()}`);
            if (u.id === me?.id) refreshUser();
          }}
        />
      )}

      {passwordUser && (
        <PasswordModal
          user={passwordUser}
          onClose={() => setPasswordUser(null)}
          onSubmit={async (pw) => {
            const ok = await patchUser(passwordUser, { newPassword: pw }, `Password reset for ${passwordUser.email}. Share it with them securely.`);
            if (ok) setPasswordUser(null);
          }}
        />
      )}
    </div>
  );
}

function BalanceModal({
  user,
  onClose,
  onDone,
}: {
  user: AdminUserRow;
  onClose: () => void;
  onDone: (u: AdminUserRow) => void;
}) {
  const [mode, setMode] = useState<"credit" | "debit">("credit");
  const [amount, setAmount] = useState<number>(1000);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await api<{ user: AdminUserRow }>(`/api/admin/users/${user.id}/balance`, {
        body: { amountNGN: mode === "credit" ? Math.abs(amount) : -Math.abs(amount), note },
      });
      onDone(res.user);
    } catch (err) {
      setMsg(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <form onSubmit={submit} className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-black text-slate-900">Adjust Wallet Balance</h3>
            <p className="text-xs text-slate-500">
              {user.email} • Current: <strong>₦{user.balanceNGN.toLocaleString()}</strong>
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode("credit")}
              className={`py-2.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-2 ${
                mode === "credit" ? "bg-emerald-600 text-white border-emerald-600" : "bg-slate-50 text-slate-700 border-slate-200"
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              Add Funds
            </button>
            <button
              type="button"
              onClick={() => setMode("debit")}
              className={`py-2.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-2 ${
                mode === "debit" ? "bg-rose-600 text-white border-rose-600" : "bg-slate-50 text-slate-700 border-slate-200"
              }`}
            >
              <MinusCircle className="w-4 h-4" />
              Deduct Funds
            </button>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Amount (₦)</label>
            <input
              type="number"
              min={1}
              required
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-bold focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Note (internal)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Manual bank transfer confirmed"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
            />
          </div>
          {msg && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">{msg}</div>}
        </div>
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
          <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-white">
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className={`px-6 py-2.5 rounded-xl text-white font-bold text-xs disabled:opacity-60 ${
              mode === "credit" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-600 hover:bg-rose-700"
            }`}
          >
            {busy ? "Saving..." : mode === "credit" ? `Credit ₦${Math.abs(amount || 0).toLocaleString()}` : `Debit ₦${Math.abs(amount || 0).toLocaleString()}`}
          </button>
        </div>
      </form>
    </div>
  );
}

function PasswordModal({
  user,
  onClose,
  onSubmit,
}: {
  user: AdminUserRow;
  onClose: () => void;
  onSubmit: (password: string) => Promise<void>;
}) {
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          await onSubmit(pw);
          setBusy(false);
        }}
        className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden"
      >
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-black text-slate-900">Reset Password</h3>
            <p className="text-xs text-slate-500">{user.email} will be signed out of all devices.</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">New Password (min 6 characters)</label>
          <input
            type="text"
            required
            minLength={6}
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            autoComplete="new-password"
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:border-blue-500"
          />
        </div>
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
          <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-white">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs disabled:opacity-60">
            {busy ? "Saving..." : "Set New Password"}
          </button>
        </div>
      </form>
    </div>
  );
}
