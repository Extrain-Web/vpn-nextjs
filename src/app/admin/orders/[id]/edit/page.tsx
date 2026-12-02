"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Save, Info } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { api, errorMessage } from "@/lib/api-client";
import { formatDateTime } from "@/lib/format";
import {
  Card,
  DetailRow,
  Field,
  Notice,
  OrderStatusBadge,
  PageHeader,
  btnPrimary,
  btnSecondary,
  inputCls,
  textareaCls,
} from "@/components/ui";
import type { Order, OrderStatus } from "@/lib/types";

export default function AdminEditOrderPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error } = useApi<{ order: Order }>(`/api/admin/orders/${encodeURIComponent(id)}`);

  if (!data) {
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
  return <OrderEditForm key={data.order.updatedAt} order={data.order} />;
}

function OrderEditForm({ order }: { order: Order }) {
  const router = useRouter();
  const detailsHref = `/admin/orders/${encodeURIComponent(order.id)}`;
  const refunded = order.status === "Refunded";

  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [customerContact, setCustomerContact] = useState(order.customerContact);
  const [adminNote, setAdminNote] = useState(order.adminNote);
  const [credentials, setCredentials] = useState<string[]>(order.credentials);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setSaving(true);
    try {
      await api(`/api/admin/orders/${encodeURIComponent(order.id)}`, {
        method: "PATCH",
        body: {
          ...(refunded ? {} : { status }),
          customerContact,
          adminNote,
          credentials,
        },
      });
      router.push(`${detailsHref}?saved=1`);
    } catch (err) {
      setNotice(errorMessage(err));
      setSaving(false);
      window.scrollTo({ top: 0 });
    }
  };

  const actions = (
    <>
      <Link href={detailsHref} className={btnSecondary}>
        Cancel
      </Link>
      <button type="submit" disabled={saving} className={btnPrimary}>
        <Save className="h-4 w-4" />
        {saving ? "Saving..." : "Save changes"}
      </button>
    </>
  );

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-6 pb-10">
      <PageHeader
        crumbs={[
          { label: "Orders", href: "/admin/orders" },
          { label: order.id, href: detailsHref },
          { label: "Edit" },
        ]}
        title={
          <>
            Edit <span className="font-mono">{order.id}</span>
          </>
        }
        meta={<OrderStatusBadge status={order.status} />}
        description="Change the status, contact details, delivered credentials or the internal note."
        actions={actions}
      />

      {notice && <Notice kind="error">{notice}</Notice>}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <Card
            title="Delivered credentials"
            description="Fix a typo or swap a login by hand. The customer sees the new text immediately."
          >
            {credentials.length === 0 ? (
              <p className="text-sm text-slate-500">This order has no active credentials.</p>
            ) : (
              <div className="space-y-3">
                {credentials.map((cred, idx) => (
                  <Field key={idx} label={`Credential ${idx + 1}`}>
                    <input
                      type="text"
                      required
                      maxLength={1000}
                      value={cred}
                      onChange={(e) => setCredentials((list) => list.map((c, i) => (i === idx ? e.target.value : c)))}
                      className={`${inputCls} font-mono text-[13px]`}
                    />
                  </Field>
                ))}
              </div>
            )}
          </Card>

          <Card title="Internal note" description="Only admins can see this.">
            <textarea
              rows={5}
              maxLength={2000}
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="e.g. Customer reported login issue on WhatsApp, replaced at 3:20 PM."
              className={textareaCls}
            />
          </Card>
        </div>

        <div className="space-y-6 xl:col-span-4">
          <Card title="Status">
            <Field label="Order status">
              <select
                value={status}
                disabled={refunded}
                onChange={(e) => setStatus(e.target.value as OrderStatus)}
                className={`${inputCls} cursor-pointer`}
              >
                {refunded && <option value="Refunded">Refunded</option>}
                <option value="Delivered">Delivered</option>
                <option value="Processing">Processing</option>
                <option value="Replaced">Replaced</option>
              </select>
            </Field>
            <p className="mt-3 flex items-start gap-2 text-xs text-slate-500">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {refunded
                ? "Refunded orders keep their status."
                : "To give money back, use “Refund to wallet” on the order page — it also sets the status."}
            </p>
          </Card>

          <Card title="Customer">
            <Field label="Contact (WhatsApp / Telegram)">
              <input
                type="text"
                maxLength={120}
                value={customerContact}
                onChange={(e) => setCustomerContact(e.target.value)}
                className={inputCls}
              />
            </Field>
            <dl className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
              <DetailRow label="Name">{order.customerName ?? "Deleted account"}</DetailRow>
              <DetailRow label="Email">{order.customerEmail}</DetailRow>
            </dl>
          </Card>

          <Card title="Summary">
            <dl className="divide-y divide-slate-100">
              <DetailRow label="Product">{order.productName}</DetailRow>
              <DetailRow label="Quantity">{order.quantity}</DetailRow>
              <DetailRow label="Total">₦{order.totalNGN.toLocaleString()}</DetailRow>
              <DetailRow label="Placed">{formatDateTime(order.createdAt)}</DetailRow>
            </dl>
          </Card>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-5">{actions}</div>
    </form>
  );
}
