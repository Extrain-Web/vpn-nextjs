"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  Copy,
  Check,
  Edit2,
  Trash2,
  RefreshCw,
  Undo2,
  Key,
  User,
  Mail,
  Phone,
  ExternalLink,
  StickyNote,
  ShieldAlert,
} from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useSite } from "@/context/site-context";
import { api, errorMessage } from "@/lib/api-client";
import { formatDateTime, timeAgo } from "@/lib/format";
import {
  Card,
  DetailRow,
  Notice,
  OrderStatusBadge,
  PageHeader,
  btnDanger,
  btnSecondary,
} from "@/components/ui";
import type { Order } from "@/lib/types";

export default function AdminOrderDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { settings } = useSite();
  const url = `/api/admin/orders/${encodeURIComponent(id)}`;
  const { data, setData, error } = useApi<{ order: Order }>(url);
  const order = data?.order;

  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const justSaved = useSearchParams().has("saved");
  // undefined = nothing happened on this page yet, so the "saved" flag from the edit page may show
  const [noticeState, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null | undefined>(undefined);
  const notice =
    noticeState === undefined ? (justSaved ? { kind: "ok" as const, text: "Order updated." } : null) : noticeState;

  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1800);
  };

  const runAction = async (body: Record<string, unknown>, okText: string) => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await api<{ order: Order }>(url, { body });
      setData({ order: res.order });
      setNotice({ kind: "ok", text: okText });
    } catch (err) {
      setNotice({ kind: "error", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleRefund = () => {
    if (!order) return;
    if (!confirm(`Refund ₦${order.totalNGN.toLocaleString()} to ${order.customerEmail}'s wallet?`)) return;
    runAction({ action: "refund" }, `Refunded ₦${order.totalNGN.toLocaleString()} to the customer's wallet.`);
  };

  const handleReplace = (indexes?: number[]) => {
    const what = indexes ? "this credential" : `all ${order?.credentials.length ?? 0} credential(s)`;
    if (!confirm(`Replace ${what} with fresh stock from the same product?`)) return;
    runAction({ action: "replace", indexes }, "Fresh replacement credentials delivered to the customer.");
  };

  const handleDelete = async () => {
    if (!order) return;
    const warning = order.status === "Refunded" ? "" : "\n\nNo money is returned. Use Refund first if the customer should be paid back.";
    if (!confirm(`Delete order ${order.id}?${warning}`)) return;
    try {
      await api(url, { method: "DELETE" });
      router.push("/admin/orders");
    } catch (err) {
      setNotice({ kind: "error", text: errorMessage(err) });
    }
  };

  if (!order) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        {error ? (
          <div className="space-y-3">
            <p>{error}</p>
            <Link href="/admin/orders" className={btnSecondary}>
              Back to orders
            </Link>
          </div>
        ) : (
          "Loading order..."
        )}
      </div>
    );
  }

  const refunded = order.status === "Refunded";

  return (
    <div className="w-full space-y-6 pb-10">
      <PageHeader
        crumbs={[{ label: "Orders", href: "/admin/orders" }, { label: order.id }]}
        title={<span className="font-mono">{order.id}</span>}
        meta={<OrderStatusBadge status={order.status} />}
        description={`Placed ${formatDateTime(order.createdAt)} · Paid with ${order.paymentMethod}`}
        actions={
          <>
            <Link href={`/admin/orders/${encodeURIComponent(order.id)}/edit`} className={btnSecondary}>
              <Edit2 className="h-4 w-4" />
              Edit
            </Link>
            <button type="button" onClick={handleDelete} className={btnDanger}>
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          </>
        }
      />

      {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* MAIN */}
        <div className="space-y-6 xl:col-span-8">
          <Card title="Item" bodyClassName="p-0">
            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="min-w-0">
                <p className="font-medium text-slate-900">{order.productName}</p>
                <p className="mt-0.5 text-sm text-slate-500">
                  {order.quantity} × ₦{order.unitPriceNGN.toLocaleString()}
                </p>
              </div>
              <div className="shrink-0 text-right tabular-nums">
                <p className="font-semibold text-slate-900">₦{order.totalNGN.toLocaleString()}</p>
                <p className="text-sm text-slate-500">${order.totalUSD.toFixed(2)}</p>
              </div>
            </div>
            {order.productId && (
              <div className="border-t border-slate-100 px-5 py-3">
                <Link
                  href={`/admin/products/${encodeURIComponent(order.productId)}`}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open product
                </Link>
              </div>
            )}
          </Card>

          <Card
            title="Delivered credentials"
            description="What the customer sees in My Orders."
            actions={
              !refunded &&
              order.credentials.length > 0 && (
                <button type="button" disabled={busy} onClick={() => handleReplace()} className={btnSecondary}>
                  <RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} />
                  Replace all
                </button>
              )
            }
            bodyClassName="p-0"
          >
            {order.credentials.length === 0 ? (
              <p className="px-5 py-6 text-sm text-slate-500">No active credentials on this order.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {order.credentials.map((cred, idx) => (
                  <li key={`${idx}-${cred}`} className="flex items-center gap-3 px-5 py-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold tabular-nums text-slate-600">
                      {idx + 1}
                    </span>
                    <Key className="h-4 w-4 shrink-0 text-slate-400" />
                    <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-slate-900 select-all">{cred}</code>
                    <button
                      type="button"
                      onClick={() => copy(cred, `c-${idx}`)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {copied === `c-${idx}` ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied === `c-${idx}` ? "Copied" : "Copy"}
                    </button>
                    {!refunded && order.credentials.length > 1 && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReplace([idx])}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        title="Replace only this credential"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Swap
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {order.replacedCredentials && order.replacedCredentials.length > 0 && (
              <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-4">
                <p className="text-xs font-medium text-slate-500">Replaced earlier ({order.replacedCredentials.length})</p>
                <ul className="mt-2 space-y-1">
                  {order.replacedCredentials.map((cred, idx) => (
                    <li key={idx} className="truncate font-mono text-[13px] text-slate-400 line-through">
                      {cred}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          <Card
            title="Internal note"
            description="Only visible to admins."
            actions={
              <Link
                href={`/admin/orders/${encodeURIComponent(order.id)}/edit`}
                className="text-sm font-semibold text-blue-600 hover:underline"
              >
                Edit
              </Link>
            }
          >
            {order.adminNote ? (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{order.adminNote}</p>
            ) : (
              <p className="flex items-center gap-2 text-sm text-slate-400">
                <StickyNote className="h-4 w-4" />
                No note yet.
              </p>
            )}
          </Card>
        </div>

        {/* SIDE */}
        <div className="space-y-6 xl:col-span-4">
          <Card title="Customer">
            <div className="space-y-3 text-sm">
              <p className="flex items-center gap-2.5 text-slate-900">
                <User className="h-4 w-4 text-slate-400" />
                <span className="font-medium">{order.customerName ?? "Deleted account"}</span>
              </p>
              <p className="flex items-center gap-2.5 text-slate-700">
                <Mail className="h-4 w-4 text-slate-400" />
                <a href={`mailto:${order.customerEmail}`} className="truncate hover:text-blue-600">
                  {order.customerEmail}
                </a>
              </p>
              {order.customerContact && (
                <p className="flex items-center gap-2.5 text-slate-700">
                  <Phone className="h-4 w-4 text-slate-400" />
                  <span className="truncate">{order.customerContact}</span>
                </p>
              )}
            </div>
            {order.userId && (
              <Link href="/admin/users" className={`${btnSecondary} mt-4 w-full`}>
                View customers
              </Link>
            )}
          </Card>

          <Card title="Payment">
            <dl className="divide-y divide-slate-100">
              <DetailRow label="Unit price">₦{order.unitPriceNGN.toLocaleString()}</DetailRow>
              <DetailRow label="Quantity">{order.quantity}</DetailRow>
              <DetailRow label="Method">{order.paymentMethod}</DetailRow>
              <DetailRow label="Total (USD)">${order.totalUSD.toFixed(2)}</DetailRow>
              <DetailRow label="Total">
                <span className="text-base font-bold">₦{order.totalNGN.toLocaleString()}</span>
              </DetailRow>
            </dl>
          </Card>

          <Card title="Timeline">
            <ol className="space-y-4 border-l border-slate-200 pl-5 text-sm">
              <li className="relative">
                <span className="absolute -left-[25.5px] top-1.5 h-2.5 w-2.5 rounded-full bg-blue-600" />
                <p className="font-medium text-slate-900">Order placed & delivered</p>
                <p className="text-slate-500">{formatDateTime(order.createdAt)}</p>
              </li>
              {order.updatedAt !== order.createdAt && (
                <li className="relative">
                  <span className="absolute -left-[25.5px] top-1.5 h-2.5 w-2.5 rounded-full bg-slate-400" />
                  <p className="font-medium text-slate-900">Last updated · {order.status}</p>
                  <p className="text-slate-500">
                    {formatDateTime(order.updatedAt)} ({timeAgo(order.updatedAt)})
                  </p>
                </li>
              )}
            </ol>
          </Card>

          <Card title="Warranty & refund">
            <p className="text-sm text-slate-600">
              {settings.warrantyDurationHours}-hour replacement window from delivery. Refunding returns the full amount to the
              customer&apos;s wallet.
            </p>
            <div className="mt-4 space-y-2">
              <button
                type="button"
                disabled={busy || refunded || order.credentials.length === 0}
                onClick={() => handleReplace()}
                className={`${btnSecondary} w-full`}
              >
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                Issue replacement
              </button>
              <button type="button" disabled={busy || refunded} onClick={handleRefund} className={`${btnDanger} w-full`}>
                <Undo2 className="h-4 w-4" />
                {refunded ? "Already refunded" : "Refund to wallet"}
              </button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
