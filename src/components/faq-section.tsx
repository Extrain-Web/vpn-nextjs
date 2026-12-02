"use client";

import React, { useState } from "react";
import { ChevronDown, MessageCircle, Send, LifeBuoy } from "lucide-react";
import { useSite } from "@/context/site-context";

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const { content, settings } = useSite();
  const faqs = content.faqs;

  if (!faqs.length) return null;

  return (
    <section className="w-full py-16 sm:py-20 bg-slate-50">
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          {/* LEFT: HEADER & SUPPORT BOX */}
          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-28">
            <div>
              <p className="text-sm font-semibold text-blue-600">FAQ</p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Frequently asked questions</h2>
              <p className="mt-2 text-sm sm:text-base text-slate-500">
                Delivery speed, replacement warranty, devices and support — everything in one place.
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                  <LifeBuoy className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Still need help?</h3>
                  <p className="text-sm text-slate-500">Our team answers 24/7.</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <a
                  href={settings.whatsappLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp
                </a>
                <a
                  href={settings.telegramChannel}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <Send className="h-4 w-4 text-sky-600" />
                  Telegram
                </a>
              </div>
            </div>
          </div>

          {/* RIGHT: ACCORDION */}
          <div className="lg:col-span-8 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
            {faqs.map((faq, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={idx}>
                  <button
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-semibold text-slate-900 transition-colors hover:text-blue-600"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180 text-blue-600" : ""}`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 -mt-1 text-sm leading-relaxed text-slate-600 whitespace-pre-line">{faq.answer}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
