"use client";

import React from "react";
import Image from "next/image";
import { ShieldCheck } from "lucide-react";
import { useSite } from "@/context/site-context";
import { splitBrand, isOptimizableImage } from "@/lib/format";

/**
 * The square logo mark. Shows the default shield badge or the custom logo image
 * configured in Admin → Website Settings.
 */
export function LogoMark({
  className = "w-10 h-10 rounded-xl",
  iconClassName = "w-6 h-6",
  badgeClassName = "bg-blue-600 text-white shadow-md shadow-blue-500/20",
  override,
}: {
  className?: string;
  iconClassName?: string;
  badgeClassName?: string;
  override?: { logoType: string; logoImageUrl: string };
}) {
  const { settings } = useSite();
  const logoType = override?.logoType ?? settings.logoType;
  const logoImageUrl = override?.logoImageUrl ?? settings.logoImageUrl;

  if (logoType === "custom_image" && logoImageUrl) {
    return (
      <div className={`${className} relative overflow-hidden bg-white border border-slate-200 shrink-0`}>
        <Image
          src={logoImageUrl}
          alt="Logo"
          fill
          sizes="48px"
          unoptimized={!isOptimizableImage(logoImageUrl)}
          className="object-cover"
        />
      </div>
    );
  }
  return (
    <div className={`${className} ${badgeClassName} flex items-center justify-center shrink-0`}>
      <ShieldCheck className={iconClassName} />
    </div>
  );
}

/** Brand name with the highlighted second half, e.g. Nex<span>VPN</span>. */
export function BrandName({
  highlightClassName = "text-blue-600",
  name,
}: {
  highlightClassName?: string;
  name?: string;
}) {
  const { settings } = useSite();
  const [plain, highlight] = splitBrand(name ?? settings.siteName);
  return (
    <>
      {plain}
      {highlight && <span className={highlightClassName}>{highlight}</span>}
    </>
  );
}
