"use client";

import React, { useState } from "react";
import Link from "next/link";
import Footer from "@/components/footer";
import {
  MessageCircle,
  Send,
  Mail,
  Users,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Headphones,
  AlertCircle,
  ArrowUpRight,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useSite } from "@/context/site-context";
import { useAuth } from "@/context/auth-context";
import { api, errorMessage } from "@/lib/api-client";

interface Channel {
  title: string;
  desc: string;
  value: string;
  action: string;
  href: string;
  icon: LucideIcon;
  iconClass: string;
}

const inputCls =
  "h-11 w-full rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-500 focus:outline-none focus:ring-3 focus:ring-blue-500/15";

export default function ContactPage() {
  const { settings } = useSite();
  const { user } = useAuth();
  const warranty = `${settings.warrantyDurationHours}-Hour`;
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    handle: user?.phone ?? "",
    orderId: "",
    subject: `${settings.warrantyDurationHours}-Hour Replacement Guarantee Request`,
    message: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api("/api/contact", { body: formData });
      setFormSubmitted(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const channels: Channel[] = [
    {
      title: "WhatsApp help desk",
      desc: "Fastest for order issues and replacements",
      value: settings.whatsappNumber,
      action: "Chat",
      href: settings.whatsappLink,
      icon: MessageCircle,
      iconClass: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Telegram channel",
      desc: "Restock alerts, offers and announcements",
      value: settings.telegramChannel.replace(/^https?:\/\//, ""),
      action: "Join",
      href: settings.telegramChannel,
      icon: Send,
      iconClass: "bg-sky-50 text-sky-600",
    },
    ...(settings.telegramGroup
      ? [
          {
            title: "Community group",
            desc: "Ask questions and share setups with other users",
            value: settings.telegramGroup.replace(/^https?:\/\//, ""),
            action: "Join",
            href: settings.telegramGroup,
            icon: Users,
            iconClass: "bg-violet-50 text-violet-600",
          },
        ]
      : []),
    ...(settings.supportEmail
      ? [
          {
            title: "Email support",
            desc: "Detailed requests, partnerships and bulk orders",
            value: settings.supportEmail,
            action: "Email",
            href: `mailto:${settings.supportEmail}`,
            icon: Mail,
            iconClass: "bg-slate-100 text-slate-700",
          },
        ]
      : []),
  ];

  const highlights = [
    { icon: Clock, label: "Typical reply", value: "Under 10 min" },
    { icon: Headphones, label: "Support hours", value: "24/7" },
    { icon: ShieldCheck, label: "Replacement window", value: `${settings.warrantyDurationHours} hour${settings.warrantyDurationHours === 1 ? "" : "s"}` },
  ];

  return (
    <div className="w-full min-h-screen bg-slate-50 flex flex-col justify-between">
      <div>
        {/* 1. PAGE HEADER */}
        <section className="w-full bg-white border-b border-slate-200">
          <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-20 py-10 sm:py-14">
            <nav className="flex items-center gap-1.5 text-sm text-slate-500">
              <Link href="/" className="hover:text-slate-900 transition-colors">
                Home
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              <span className="font-medium text-slate-900">Contact</span>
            </nav>

            <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <p className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600">
                  <Headphones className="h-4 w-4" />
                  Contact & support
                </p>
                <h1 className="mt-2 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900">
                  Talk to a real person, any time
                </h1>
                <p className="mt-3 max-w-2xl text-base text-slate-600">
                  Questions about an account, a proxy key or a {warranty.toLowerCase()} replacement? Message us on the channel you
                  prefer or send the form — we reply fast.
                </p>
              </div>

              <dl className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 lg:col-span-5">
                {highlights.map((h) => (
                  <div key={h.label} className="p-4">
                    <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                      <h.icon className="h-3.5 w-3.5" />
                      {h.label}
                    </dt>
                    <dd className="mt-1 text-base sm:text-lg font-semibold text-slate-900">{h.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* 2. CHANNELS + FORM */}
        <section className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-20 py-10 sm:py-14">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
            {/* LEFT: DIRECT CHANNELS & POLICY */}
            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-lg border border-slate-200 bg-white">
                <div className="border-b border-slate-100 px-5 py-4">
                  <h2 className="text-base font-semibold text-slate-900">Reach us directly</h2>
                  <p className="text-sm text-slate-500">Pick whichever is easiest for you.</p>
                </div>
                <ul className="divide-y divide-slate-100">
                  {channels.map((ch) => (
                    <li key={ch.title}>
                      <a
                        href={ch.href}
                        target="_blank"
                        rel="noreferrer"
                        className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-slate-50"
                      >
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${ch.iconClass}`}>
                          <ch.icon className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-slate-900">{ch.title}</span>
                          <span className="block text-sm text-slate-500">{ch.desc}</span>
                          <span className="mt-0.5 block truncate text-sm font-medium text-slate-700">{ch.value}</span>
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors group-hover:border-blue-200 group-hover:text-blue-600">
                          {ch.action}
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">{warranty} replacement guarantee</h2>
                    <p className="text-sm text-slate-500">Report a failed login and we swap it.</p>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-slate-600">
                  {settings.warrantyPolicyText ||
                    `If an account fails to authenticate on delivery, send your order ID and a screenshot within ${settings.warrantyDurationHours} hour(s) and we replace it immediately.`}
                </p>
                <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
                  {[
                    "Include your order ID for the fastest replacement",
                    "Accounts are checked daily before they go on sale",
                    "Automated delivery runs 24/7, humans answer 24/7",
                  ].map((t) => (
                    <li key={t} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-amber-50 text-amber-600">
                  <Zap className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Instant delivery, around the clock</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Paid orders are delivered automatically to your screen and to{" "}
                    <Link href="/dashboard/orders" className="font-medium text-blue-600 hover:underline">
                      My Orders
                    </Link>
                    , even at night.
                  </p>
                </div>
              </div>
            </div>

            {/* RIGHT: FORM */}
            <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
              <h2 className="text-xl font-semibold text-slate-900">Send us a message</h2>
              <p className="mt-1 text-sm text-slate-500">We reply to your email or Telegram/WhatsApp.</p>

              {formSubmitted ? (
                <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-8 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                  <h3 className="mt-3 text-lg font-semibold text-slate-900">Message received</h3>
                  <p className="mx-auto mt-1 max-w-sm text-sm text-slate-600">
                    Thanks, {formData.name || "there"}. A support agent will review your request and reply shortly.
                  </p>
                  <button
                    onClick={() => {
                      setFormSubmitted(false);
                      setFormData((f) => ({ ...f, orderId: "", message: "" }));
                    }}
                    className="mt-5 rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                  {error && (
                    <div className="flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-medium text-slate-700">Your name</span>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="John Doe"
                        className={inputCls}
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-medium text-slate-700">Email address</span>
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="name@gmail.com"
                        className={inputCls}
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-medium text-slate-700">
                        Telegram or WhatsApp <span className="font-normal text-slate-400">(optional)</span>
                      </span>
                      <input
                        type="text"
                        value={formData.handle}
                        onChange={(e) => setFormData({ ...formData, handle: e.target.value })}
                        placeholder="@username or phone"
                        className={inputCls}
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-medium text-slate-700">
                        Order ID <span className="font-normal text-slate-400">(optional)</span>
                      </span>
                      <input
                        type="text"
                        value={formData.orderId}
                        onChange={(e) => setFormData({ ...formData, orderId: e.target.value })}
                        placeholder="ORD-123456"
                        className={inputCls}
                      />
                    </label>
                  </div>

                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-slate-700">Topic</span>
                    <select
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      className={`${inputCls} cursor-pointer`}
                    >
                      <option>{warranty} Replacement Guarantee Request</option>
                      <option>VPN Connection & Login Help</option>
                      <option>Wallet Balance Deposit Question</option>
                      <option>Bulk Order / Reseller Wholesale</option>
                      <option>Other Inquiry</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-slate-700">Message</span>
                    <textarea
                      required
                      rows={6}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Describe your issue, the account involved, or your question..."
                      className={`${inputCls} h-auto py-3 leading-relaxed`}
                    />
                  </label>

                  <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-slate-500">By sending you agree that we may contact you about this request.</p>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-blue-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
                    >
                      <Send className="h-4 w-4" />
                      {submitting ? "Sending..." : "Send message"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
      </div>

      <Footer />
    </div>
  );
}
