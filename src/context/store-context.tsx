"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { DEFAULT_SETTINGS } from "@/lib/defaults";
import type { PublicUser, SiteSettings } from "@/types/store";

interface StoreContextType {
  user: PublicUser | null;
  userLoading: boolean;
  setUser: (u: PublicUser | null) => void;
  refreshUser: () => Promise<PublicUser | null>;
  logout: () => Promise<void>;
  settings: SiteSettings;
  settingsLoaded: boolean;
  setSettings: (s: SiteSettings) => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [userLoading, setUserLoading] = useState(true);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  const refreshUser = useCallback(async () => {
    try {
      const { user } = await api<{ user: PublicUser | null }>("/api/auth/me");
      setUser(user);
      return user;
    } catch {
      setUser(null);
      return null;
    } finally {
      setUserLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await api("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    api<{ settings: SiteSettings }>("/api/settings")
      .then(({ settings }) => setSettings(settings))
      .catch(() => {})
      .finally(() => setSettingsLoaded(true));
  }, [refreshUser]);

  return (
    <StoreContext.Provider
      value={{ user, userLoading, setUser, refreshUser, logout, settings, settingsLoaded, setSettings }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
