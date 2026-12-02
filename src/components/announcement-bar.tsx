"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";
import { useSite } from "@/context/site-context";

/** Top notice bar, controlled from Admin → Website Settings → Announcement & Alert Banner. */
export default function AnnouncementBar() {
  const pathname = usePathname();
  const { settings } = useSite();

  if (pathname.startsWith("/admin") || pathname.startsWith("/dashboard")) return null;
  if (!settings.announcementEnabled || !settings.announcementText.trim()) return null;

  return (
    <div className="w-full bg-blue-600 text-white">
      <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-20 py-2 text-center text-xs sm:text-sm font-bold flex items-center justify-center gap-2">
        <Bell className="w-4 h-4 shrink-0 text-cyan-200" />
        <span>{settings.announcementText}</span>
      </div>
    </div>
  );
}
