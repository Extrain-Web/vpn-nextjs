"use client";

import React from "react";
import { ShoppingCart, CreditCard, KeyRound } from "lucide-react";
import { useSite } from "@/context/site-context";

const STEP_ICONS = [ShoppingCart, CreditCard, KeyRound];

export default function HowItWorks() {
  const { content } = useSite();
  const steps = content.howItWorks;
  if (!steps.length) return null;

  return (
    <section className="w-full py-16 sm:py-20 bg-white border-y border-slate-200">
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-20">
        {/* SECTION HEADER */}
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-blue-600">How it works</p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            From order to connection in {steps.length} steps
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-500">
            Getting your private VPN or proxy account takes less than two minutes.
          </p>
        </div>

        {/* STEPS */}
        <ol className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
          {steps.map((item, idx) => {
            const Icon = STEP_ICONS[idx % STEP_ICONS.length];
            return (
              <li key={idx} className="relative rounded-lg border border-slate-200 bg-slate-50/60 p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-md bg-blue-600 text-white">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-slate-400">Step {idx + 1}</span>
                </div>
                <h3 className="mt-5 text-base font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
