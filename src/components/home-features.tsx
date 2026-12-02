"use client";

import React from "react";
import { useSite } from "@/context/site-context";
import { siteIcon } from "@/components/site-icons";

const CARD_COLORS = [
  "text-amber-600 bg-amber-50 border-amber-100",
  "text-blue-600 bg-blue-50 border-blue-100",
  "text-emerald-600 bg-emerald-50 border-emerald-100",
  "text-purple-600 bg-purple-50 border-purple-100",
];

/** The feature cards under the hero banner (edited in Admin → Pages & Content). */
export default function HomeFeatures() {
  const { content } = useSite();
  if (!content.homeFeatures.length) return null;

  return (
    <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-20 pt-8 sm:pt-10">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {content.homeFeatures.map((item, idx) => {
          const Icon = siteIcon(item.icon);
          const color = CARD_COLORS[idx % CARD_COLORS.length];
          return (
            <div
              key={idx}
              className="p-5 bg-white border border-slate-200 rounded-lg flex items-center gap-4"
            >
              <div
                className={`w-11 h-11 rounded-md ${color} border flex items-center justify-center shrink-0`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div className="overflow-hidden">
                <h3 className="text-[15px] font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-500 mt-0.5 line-clamp-1">
                  {item.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
