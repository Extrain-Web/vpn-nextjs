"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, Inbox, Mail, MessageCircle, Send } from "lucide-react";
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
  textareaCls,
} from "@/components/ui";
import type { Inquiry, Order } from "@/lib/types";

const ISSUES = [
  { value: "Invalid Login Credentials", label: "Login doesn't work" },
  { value: "2FA Code or OTP Required", label: "Asks for 2FA / OTP code" },
  { value: "Expired Subscription", label: "Subscription expired early" },
  { value: "Account Locked by Provider", label: "Account locked or suspended" },
  { value: "Other Technical Inquiries", label: "Something else" },
];

/** Customer-facing label for a ticket's state. */
function ticketStatus(t: Inquiry) {
  if (t.status === "Resolved") return { label: "Resolved", tone: "green" as const };
  if (t.adminReply) return { label: "Replied", tone: "blue" as const };
  if (t.status === "In Review") return { label: "In review", tone: "amber" as const };
  return { label: "Open", tone: "slate" as const };
}

export default function CustomerDashboardSupportPage() {
  const { user } = useAuth();
  const { settings } = useSite();
  const hours = settings.warrantyDurationHours;
  const orderParam = useSearchParams().get("orderId");
  const { data: orderData } = useApi<{ orders: Order[] }>("/api/account/orders");
  const { data: ticketData, setData: setTicketData, loading: ticketsLoading } =
    useApi<{ tickets: Inquiry[] }>("/api/account/tickets");
  const orders = orderData?.orders;
  const tickets = ticketData?.tickets ?? [];

  // null = not chosen yet → default to the order passed from "Orders" (?orderId=...) or the latest one
  const [chosenOrderId, setOrderId] = useState<string | null>(null);
  const orderId = chosenOrderId ?? (orders?.find((o) => o.id === orderParam)?.id || orders?.[0]?.id || "");
  const [issueType, setIssueType] = useState(ISSUES[0].value);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (!message.trim()) {
      setNotice({ kind: "error", text: "Please describe the problem." });
      return;
    }
    setSubmitting(true);
    try {
      const res = await api<{ ticket: Inquiry }>("/api/account/tickets", {
        body: { orderId, issueType, message: message.trim(), email: email.trim(), phone: phone.trim() },
      });
      setTicketData({ tickets: [res.ticket, ...tickets] });
      setMessage("");
      setNotice({ kind: "ok", text: `Ticket ${res.ticket.id} sent. We'll reply here and on your contact as soon as possible.` });
    } catch (err) {
      setNotice({ kind: "error", text: errorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const channels = [
    { label: "WhatsApp", detail: "Fastest way to reach us", href: settings.whatsappLink, icon: MessageCircle },
    { label: "Telegram", detail: "Updates and stock drops", href: settings.telegramChannel, icon: Send },
    {
      label: "Email",
      detail: settings.supportEmail,
      href: settings.supportEmail ? `mailto:${settings.supportEmail}` : "",
      icon: Mail,
    },
  ].filter((c) => c.href);

  return (
    <div className="w-full space-y-6 pb-10">
      <PageHeader
        title="Support"
        description={`Get help with an order or claim a free replacement within ${hours} hour${hours === 1 ? "" : "s"} of purchase.`}
        actions={
          settings.whatsappLink && (
            <a href={settings.whatsappLink} target="_blank" rel="noopener noreferrer" className={btnSecondary}>
              <MessageCircle className="h-4 w-4 text-emerald-600" />
              Chat on WhatsApp
            </a>
          )
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* NEW TICKET */}
        <Card
          className="xl:col-span-8"
          title="New ticket"
          description="Tell us what went wrong. Include any error message you see."
        >
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Order">
                <select value={orderId} onChange={(e) => setOrderId(e.target.value)} className={`${inputCls} cursor-pointer`}>
                  <option value="">General question (no order)</option>
                  {(orders ?? []).map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.id} — {o.productName}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Problem">
                <select value={issueType} onChange={(e) => setIssueType(e.target.value)} className={`${inputCls} cursor-pointer`}>
                  {ISSUES.map((i) => (
                    <option key={i.value} value={i.value}>
                      {i.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Email" required>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
              </Field>
              <Field label="WhatsApp / Telegram">
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234... or @username"
                  className={inputCls}
                />
              </Field>
            </div>
            <Field label="Details" required>
              <textarea
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="e.g. The password is rejected when I sign in on the NordVPN app."
                className={textareaCls}
              />
            </Field>

            {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}

            <div className="flex justify-end border-t border-slate-100 pt-5">
              <button type="submit" disabled={submitting} className={btnPrimary}>
                <Send className="h-4 w-4" />
                {submitting ? "Sending..." : "Send ticket"}
              </button>
            </div>
          </form>
        </Card>

        <div className="space-y-6 xl:col-span-4">
          {channels.length > 0 && (
            <Card title="Contact us" bodyClassName="p-2">
              <ul>
                {channels.map((c) => (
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
          )}

          <Card title="Replacement warranty">
            <ul className="space-y-2.5 text-sm text-slate-600">
              {[
                `Report a broken login within ${hours} hour${hours === 1 ? "" : "s"} of buying it.`,
                "Pick the order above so we can check it straight away.",
                "You get a fresh login, or a refund to your wallet if we're out of stock.",
              ].map((rule) => (
                <li key={rule} className="flex gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                  {rule}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      {/* TICKETS */}
      <Card
        title="My tickets"
        actions={<span className="text-sm text-slate-500">{tickets.length} total</span>}
        bodyClassName=""
      >
        {ticketsLoading && !ticketData ? (
          <div className="px-5 py-12 text-center text-sm text-slate-400">Loading...</div>
        ) : tickets.length === 0 ? (
          <EmptyState icon={Inbox} title="No tickets yet" description="Requests you send appear here with our replies." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {tickets.map((t) => {
              const status = ticketStatus(t);
              return (
                <li key={t.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900">{t.subject}</div>
                      <div className="mt-0.5 text-sm text-slate-500">
                        <span className="font-mono">{t.id}</span>
                        {t.orderId && <> · Order {t.orderId}</>} · {formatDateTime(t.createdAt)}
                      </div>
                    </div>
                    <Badge tone={status.tone}>{status.label}</Badge>
                  </div>
                  {t.adminReply && (
                    <div className="mt-3 rounded-md border border-blue-100 bg-blue-50/60 px-4 py-3 text-sm">
                      <div className="mb-1 text-xs font-semibold text-blue-700">
                        Reply from support{t.repliedAt && ` · ${formatDateTime(t.repliedAt)}`}
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed text-slate-700">{t.adminReply}</p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
