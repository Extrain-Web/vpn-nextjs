"use client";

import React, { useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";

/** Delivered logins with a one-click copy button on every line. */
export default function CredentialList({ items }: { items: string[] }) {
  const [copied, setCopied] = useState<number | null>(null);

  const copy = (value: string, idx: number) => {
    navigator.clipboard.writeText(value);
    setCopied(idx);
    setTimeout(() => setCopied((c) => (c === idx ? null : c)), 1800);
  };

  if (items.length === 0) {
    return <p className="text-sm text-slate-500">No active logins on this order.</p>;
  }

  return (
    <ul className="divide-y divide-slate-200 overflow-hidden rounded-md border border-slate-200 bg-slate-50">
      {items.map((value, idx) => (
        <li key={idx} className="flex items-center gap-3 px-3 py-2.5">
          <KeyRound className="h-4 w-4 shrink-0 text-slate-400" />
          <span className="min-w-0 flex-1 select-all break-all font-mono text-[13px] text-slate-800">{value}</span>
          <button
            type="button"
            onClick={() => copy(value, idx)}
            className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold transition-colors ${
              copied === idx
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            {copied === idx ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied === idx ? "Copied" : "Copy"}
          </button>
        </li>
      ))}
    </ul>
  );
}
