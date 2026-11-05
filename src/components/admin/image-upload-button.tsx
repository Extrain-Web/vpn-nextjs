"use client";

import React, { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { api, errorMessage } from "@/lib/api-client";

/** Uploads an image to the local media store (data/uploads) and returns its URL. */
export default function ImageUploadButton({
  onUploaded,
  onError,
  label = "Upload",
  className = "inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shrink-0 transition-colors cursor-pointer disabled:opacity-60",
}: {
  onUploaded: (url: string) => void;
  onError?: (message: string) => void;
  label?: string;
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await api<{ url: string }>("/api/admin/uploads", { form });
      onUploaded(res.url);
    } catch (err) {
      const msg = errorMessage(err);
      if (onError) onError(msg);
      else alert(msg);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      <button type="button" disabled={busy} onClick={() => input.current?.click()} className={className}>
        <Upload className="w-4 h-4" />
        <span>{busy ? "Uploading..." : label}</span>
      </button>
    </>
  );
}
