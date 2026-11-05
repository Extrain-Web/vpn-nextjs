"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { api } from "@/lib/api-client";
import type { SessionUser } from "@/lib/types";

interface AuthContextType {
  user: SessionUser | null;
  isLoggedIn: boolean;
  isAdmin: boolean;
  setUser: (user: SessionUser | null) => void;
  /** Updates the wallet balance shown everywhere (after a purchase / deposit). */
  setBalance: (balanceNGN: number) => void;
  refreshUser: () => Promise<SessionUser | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({
  initialUser,
  children,
}: {
  initialUser: SessionUser | null;
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<SessionUser | null>(initialUser);
  const [prevInitial, setPrevInitial] = useState(initialUser);
  if (initialUser !== prevInitial) {
    setPrevInitial(initialUser);
    setUser(initialUser);
  }

  const refreshUser = useCallback(async () => {
    try {
      const data = await api<{ user: SessionUser | null }>("/api/auth/me");
      setUser(data.user);
      return data.user;
    } catch {
      return null;
    }
  }, []);

  const setBalance = useCallback((balanceNGN: number) => {
    setUser((u) => (u ? { ...u, balanceNGN } : u));
  }, []);

  const logout = useCallback(async () => {
    try {
      await api("/api/auth/logout", { method: "POST" });
    } catch (e) {
      console.error(e);
    }
    setUser(null);
    // Full reload so every cached screen forgets the old session.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- intentional hard reload on sign-out
    window.location.href = "/";
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoggedIn: !!user,
        isAdmin: user?.role === "admin",
        setUser,
        setBalance,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
