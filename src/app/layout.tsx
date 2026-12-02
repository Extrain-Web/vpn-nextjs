import type { Metadata } from "next";
import { Suspense } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { Inter } from "next/font/google";
import "./globals.css";
import AppShell from "@/components/app-shell";
import { getSettings, SITE_SETTINGS_TAG } from "@/lib/server/settings";

/** One typeface for the whole site (headings, body, numbers and codes). */
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

/** Cached site title/description; invalidated instantly when the admin saves Website Settings. */
export async function generateMetadata(): Promise<Metadata> {
  "use cache";
  cacheLife("max");
  cacheTag(SITE_SETTINGS_TAG);
  try {
    const s = getSettings();
    return {
      title: `${s.siteName} - Fast & Secure Servers`,
      description: s.siteTagline,
    };
  } catch {
    return {
      title: "VPN Store - Fast & Secure Servers",
      description: "High speed, secure and premium VPN servers & accounts.",
    };
  }
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 selection:bg-blue-600 selection:text-white">
        <Suspense fallback={<div className="flex-1 min-h-screen bg-slate-50" />}>
          <AppShell>{children}</AppShell>
        </Suspense>
      </body>
    </html>
  );
}
