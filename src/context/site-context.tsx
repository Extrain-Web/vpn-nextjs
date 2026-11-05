"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { api } from "@/lib/api-client";
import type { PublicSiteData } from "@/lib/types";

interface SiteContextType extends PublicSiteData {
  /** Re-fetches settings, page content and banners (e.g. after the admin saves changes). */
  refreshSite: () => Promise<void>;
}

const SiteContext = createContext<SiteContextType | undefined>(undefined);

export function SiteProvider({ initial, children }: { initial: PublicSiteData; children: React.ReactNode }) {
  const [site, setSite] = useState<PublicSiteData>(initial);
  const [prevInitial, setPrevInitial] = useState(initial);
  if (initial !== prevInitial) {
    // The server re-rendered the layout with newer data (e.g. router.refresh()).
    setPrevInitial(initial);
    setSite(initial);
  }

  const refreshSite = useCallback(async () => {
    try {
      const data = await api<PublicSiteData>("/api/site");
      setSite(data);
    } catch (e) {
      console.error(e);
    }
  }, []);

  return <SiteContext.Provider value={{ ...site, refreshSite }}>{children}</SiteContext.Provider>;
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used within a SiteProvider");
  return ctx;
}
