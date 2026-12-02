"use client";

import React, { useState } from "react";
import { Bitcoin, Building2, Check, Coins, Copy, Plus, ReceiptText, Send, Wallet } from "lucide-react";
import { useCurrency } from "@/context/currency-context";
import { useAuth } from "@/context/auth-context";
import { useSite } from "@/context/site-context";
import { useApi } from "@/hooks/use-api";
import { api, errorMessage } from "@/lib/api-client";
import { formatDateTime } from "@/lib/format";
import {
  Badge,
  Card,
  EmptyState,
  Field,
  Notice,
  PageHeader,
  btnPrimary,
  btnSecondary,
  inputCls,
} from "@/components/ui";
import type { Deposit, DepositMethod, DepositStatus } from "@/lib/types";

const DEPOSIT_TONE: Record<DepositStatus, "green" | "amber" | "red"> = {
  Approved: "green",
  Pending: "amber",
  Rejected: "red",
};

function CopyValue({ label, value, mono = true }: { label: string; value: string; mono?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <div className="mb-1.5 text-sm font-medium text-slate-700">{label}</div>
      <div className="flex items-stretch gap-2">
        <div
          className={`flex min-h-10 min-w-0 flex-1 items-center rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 ${
            mono ? "break-all font-mono text-[13px]" : "font-medium"
          }`}
        >
          {value}
        </div>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
          className={`${btnSecondary} shrink-0 px-3`}
        >
          {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}

export default function CustomerDashboardWalletPage() {
  const { formatPrice, formatSecondary, usdRate } = useCurrency();
  const { user, setBalance } = useAuth();
  const { settings } = useSite();
  const balanceNGN = user?.balanceNGN ?? 0;
  const { data, setData, loading } = useApi<{ deposits: Deposit[] }>("/api/account/deposits");
  const deposits = data?.deposits ?? [];

  const methods = (
    [
      { id: "USDT (TRC-20)", label: "USDT TRC-20", icon: Coins, enabled: !!settings.usdtTrc20Address },
      { id: "Bitcoin (BTC)", label: "Bitcoin", icon: Bitcoin, enabled: !!settings.btcAddress },
      { id: "Binance Pay", label: "Binance Pay", icon: Wallet, enabled: !!settings.binancePayId },
      { id: "Direct Bank Transfer", label: "Bank transfer", icon: Building2, enabled: !!settings.bankAccountNumber },
    ] as const
  ).filter((m) => m.enabled);

  const [chosenMethod, setMethod] = useState<DepositMethod | null>(null);
  const method: DepositMethod | undefined = chosenMethod ?? methods[0]?.id;
  const [amount, setAmount] = useState(String(Math.max(15500, settings.minDepositNGN)));
  const [txHash, setTxHash] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const amountNGN = parseFloat(amount) || 0;

  const addDemoFunds = async () => {
    setNotice(null);
    try {
      const res = await api<{ balanceNGN: number }>("/api/account/demo-topup", { body: { amountNGN: 10000 } });
      setBalance(res.balanceNGN);
      setNotice({ kind: "ok", text: "₦10,000 demo balance added to your wallet." });
    } catch (e) {
      setNotice({ kind: "error", text: errorMessage(e) });
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!method) return;
    setNotice(null);
    if (!txHash.trim()) {
      setNotice({ kind: "error", text: "Enter the transaction hash or bank transfer reference." });
      return;
    }
    setSubmitting(true);
    try {
      const res = await api<{ deposit: Deposit }>("/api/account/deposits", {
        body: { method, amountNGN, txHash: txHash.trim(), email: user?.email ?? "" },
      });
      setData({ deposits: [res.deposit, ...deposits] });
      setTxHash("");
      setNotice({ kind: "ok", text: "Deposit submitted. We'll credit your wallet as soon as it's confirmed." });
    } catch (err) {
      setNotice({ kind: "error", text: errorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full space-y-6 pb-10">
      <PageHeader
        title="Wallet"
        description="Top up once and pay for every order instantly from your balance."
        actions={
          settings.demoTopupEnabled && (
            <button type="button" onClick={addDemoFunds} className={btnSecondary}>
              <Plus className="h-4 w-4" />
              Demo ₦10,000
            </button>
          )
        }
      />

      {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* ADD FUNDS */}
        <Card
          className="xl:col-span-8"
          title="Add funds"
          description="Send the payment first, then submit its reference so we can credit your wallet."
        >
          {methods.length === 0 ? (
            <p className="text-sm text-slate-500">Deposits are not available right now. Please contact support.</p>
          ) : (
            <form onSubmit={submit} className="space-y-6">
              <div>
                <div className="mb-2 text-sm font-medium text-slate-700">1. Payment method</div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {methods.map((m) => {
                    const active = method === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMethod(m.id)}
                        className={`flex h-11 items-center gap-2.5 rounded-md border px-3 text-sm font-medium transition-colors ${
                          active
                            ? "border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600"
                            : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <m.icon className={`h-4 w-4 ${active ? "text-blue-600" : "text-slate-400"}`} />
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-2 text-sm font-medium text-slate-700">2. Send the payment</div>
                <div className="space-y-4 rounded-md border border-slate-200 bg-slate-50 p-4">
                  {method === "USDT (TRC-20)" && (
                    <>
                      <CopyValue label="USDT address (TRON / TRC-20)" value={settings.usdtTrc20Address} />
                      <Notice kind="warn">
                        Send USDT on the <strong>TRC-20</strong> network only. Funds sent on any other network are lost.
                      </Notice>
                    </>
                  )}
                  {method === "Bitcoin (BTC)" && (
                    <>
                      <CopyValue label="Bitcoin address" value={settings.btcAddress} />
                      <Notice kind="warn">Send native BTC only. Credit happens after 1–2 network confirmations.</Notice>
                    </>
                  )}
                  {method === "Binance Pay" && (
                    <>
                      <CopyValue label="Binance Pay ID" value={settings.binancePayId} />
                      <Notice kind="warn">
                        In the Binance app open <strong>Pay → Send</strong>, paste this Pay ID and send the amount
                        in USDT. Then paste the Binance Pay <strong>Order ID</strong> below.
                      </Notice>
                    </>
                  )}
                  {method === "Direct Bank Transfer" && (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <CopyValue label="Bank" value={settings.bankName} mono={false} />
                      <CopyValue label="Account number" value={settings.bankAccountNumber} />
                      <CopyValue label="Account name" value={settings.bankAccountName} mono={false} />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <div className="mb-2 text-sm font-medium text-slate-700">3. Confirm your deposit</div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field
                    label="Amount (NGN)"
                    required
                    hint={
                      <>
                        ≈ ${(amountNGN / usdRate).toFixed(2)}
                        {settings.minDepositNGN > 0 && ` · Minimum ₦${settings.minDepositNGN.toLocaleString()}`}
                      </>
                    }
                  >
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">₦</span>
                      <input
                        type="number"
                        required
                        min={settings.minDepositNGN || 1}
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className={`${inputCls} pl-7 tabular-nums`}
                      />
                    </div>
                  </Field>
                  <Field label="Transaction hash / reference" required hint={`Credited to ${user?.email}`}>
                    <input
                      type="text"
                      required
                      value={txHash}
                      onChange={(e) => setTxHash(e.target.value)}
                      placeholder={
                        method === "Binance Pay" ? "Paste the Binance Pay Order ID" : "Paste the TxID or bank reference"
                      }
                      className={`${inputCls} font-mono text-[13px]`}
                    />
                  </Field>
                </div>
              </div>

              <div className="flex items-center justify-end border-t border-slate-100 pt-5">
                <button type="submit" disabled={submitting} className={btnPrimary}>
                  <Send className="h-4 w-4" />
                  {submitting ? "Submitting..." : "Submit deposit"}
                </button>
              </div>
            </form>
          )}
        </Card>

        <div className="space-y-6 xl:col-span-4">
          {/* BALANCE */}
          <Card>
            <div className="text-sm text-slate-500">Available balance</div>
            <div className="mt-1 text-3xl font-bold tracking-tight tabular-nums text-slate-900">
              {formatPrice(balanceNGN)}
            </div>
            <div className="mt-0.5 text-sm text-slate-500">≈ {formatSecondary(balanceNGN)}</div>
            <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
              Exchange rate: 1 USD = ₦{usdRate.toLocaleString()}
            </div>
          </Card>

          {/* HOW IT WORKS */}
          <Card title="How deposits work">
            <ol className="space-y-4">
              {[
                ["Choose a method", "USDT, Bitcoin or a bank transfer — whatever is easiest for you."],
                ["Send the payment", "Use the exact details shown. Double-check the network for crypto."],
                ["Submit the reference", "We verify it and credit your wallet, usually within 5–15 minutes."],
              ].map(([title, text], i) => (
                <li key={title} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300 text-xs font-semibold text-slate-600">
                    {i + 1}
                  </span>
                  <div>
                    <div className="text-sm font-medium text-slate-900">{title}</div>
                    <p className="mt-0.5 text-sm text-slate-500">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>

      {/* HISTORY */}
      <Card
        title="Deposit history"
        actions={<span className="text-sm text-slate-500">{deposits.length} total</span>}
        bodyClassName=""
      >
        {loading && !data ? (
          <div className="px-5 py-12 text-center text-sm text-slate-400">Loading...</div>
        ) : deposits.length === 0 ? (
          <EmptyState icon={ReceiptText} title="No deposits yet" description="Your top-ups and their status appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Deposit</th>
                  <th className="px-5 py-2.5 font-medium">Method</th>
                  <th className="px-5 py-2.5 font-medium">Reference</th>
                  <th className="px-5 py-2.5 text-right font-medium">Amount</th>
                  <th className="px-5 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {deposits.map((d) => (
                  <tr key={d.id} className="align-top hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-3">
                      <div className="font-mono font-semibold text-slate-900">{d.id}</div>
                      <div className="text-xs text-slate-500">{formatDateTime(d.createdAt)}</div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">{d.method}</td>
                    <td className="w-full max-w-0 px-5 py-3">
                      <div className="truncate font-mono text-[13px] text-slate-600" title={d.txHash}>
                        {d.txHash}
                      </div>
                      {d.status === "Rejected" && d.adminNote && (
                        <div className="mt-1 text-xs text-rose-600">{d.adminNote}</div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-semibold tabular-nums text-slate-900">
                      {formatPrice(d.amountNGN, d.amountUSD)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <Badge tone={DEPOSIT_TONE[d.status] ?? "slate"}>{d.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
