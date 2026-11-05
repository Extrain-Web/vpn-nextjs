"use client";

import React from "react";
import { useSite } from "@/context/site-context";
import { siteIcon } from "@/components/site-icons";

const CARD_COLORS = [
  "text-amber-500 bg-amber-50 border-amber-200/60",
  "text-blue-600 bg-blue-50 border-blue-200/60",
  "text-emerald-600 bg-emerald-50 border-emerald-200/60",
  "text-purple-600 bg-purple-50 border-purple-200/60",
];

/** The feature cards under the hero banner (edited in Admin → Pages & Content). */
export default function HomeFeatures() {
  const { content } = useSite();
  if (!content.homeFeatures.length) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {content.homeFeatures.map((item, idx) => {
          const Icon = siteIcon(item.icon);
          const color = CARD_COLORS[idx % CARD_COLORS.length];
          return (
            <div
              key={idx}
              className="group p-5 sm:p-6 bg-white hover:bg-white border border-slate-200/90 hover:border-blue-300 rounded-2xl shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex items-center gap-4"
            >
              <div
                className={`w-12 h-12 rounded-2xl ${color} border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}
              >
                <Icon className="w-6 h-6" />
              </div>
              <div className="overflow-hidden">
                <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5 truncate">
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
