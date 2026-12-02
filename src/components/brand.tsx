"use client";

import React from "react";
import Image from "next/image";
import { useSite } from "@/context/site-context";
import { splitBrand, isOptimizableImage } from "@/lib/format";

/** Vpn Zone Hub mark: a shield with a "Z" whose ends are two hub nodes. Uses currentColor. */
export function ZoneHubIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="8 6 48 52" className={className} aria-hidden="true">
      <path
        d="M32 9.5 L50 16.5 V30.5 C50 41.8 42.4 50.6 32 54.5 C21.6 50.6 14 41.8 14 30.5 V16.5 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      <path
        d="M23.5 22.5 H40.5 L23.5 38.5 H40.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="40.5" cy="22.5" r="3.2" fill="#67e8f9" />
      <circle cx="23.5" cy="38.5" r="3.2" fill="#67e8f9" />
    </svg>
  );
}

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
      <ZoneHubIcon className={iconClassName} />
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
