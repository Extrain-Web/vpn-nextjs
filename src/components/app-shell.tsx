import React from "react";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/server/auth";
import { getPublicSiteData } from "@/lib/server/settings";
import { SiteProvider } from "@/context/site-context";
import { AuthProvider } from "@/context/auth-context";
import { CurrencyProvider } from "@/context/currency-context";
import Navbar from "@/components/navbar";
import AnnouncementBar from "@/components/announcement-bar";

/**
 * Loads the live site settings and the signed-in user on the server (per request)
 * and hands them to the client providers, so every page renders with real data
 * on first paint — no flicker, no stale build-time values.
 */
export default async function AppShell({ children }: { children: React.ReactNode }) {
  await connection();
  const [user, site] = [await getCurrentUser(), getPublicSiteData()];

  return (
    <SiteProvider initial={site}>
      <AuthProvider initialUser={user}>
        <CurrencyProvider>
          <AnnouncementBar />
          <Navbar />
          <main className="flex-1">{children}</main>
        </CurrencyProvider>
      </AuthProvider>
    </SiteProvider>
  );
}
