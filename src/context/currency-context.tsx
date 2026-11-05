"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useSite } from "@/context/site-context";

export type Currency = "USD" | "NGN";

interface CurrencyContextType {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  toggleCurrency: () => void;
  symbol: string;
  usdRate: number; // 1 USD = X NGN (managed in Admin → Website Settings)
  formatPrice: (ngn: number, usd?: number) => string;
  formatSecondary: (ngn: number, usd?: number) => string;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useSite();
  const [currency, setCurrencyState] = useState<Currency>(settings.defaultCurrency);
  const usdRate = settings.usdExchangeRate > 0 ? settings.usdExchangeRate : 1550;

  // Load the visitor's preferred currency from localStorage after hydration
  // (reading it during render would make server and client HTML differ).
  useEffect(() => {
    try {
      const saved = localStorage.getItem("app_currency");
      if (saved === "USD" || saved === "NGN") {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only preference, applied post-hydration
        setCurrencyState(saved);
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const setCurrency = (c: Currency) => {
    setCurrencyState(c);
    try {
      localStorage.setItem("app_currency", c);
    } catch (e) {
      console.error(e);
    }
  };

  const toggleCurrency = () => {
    const next = currency === "USD" ? "NGN" : "USD";
    setCurrency(next);
  };

  const symbol = currency === "USD" ? "$" : "₦";

  // Primary formatted string
  const formatPrice = (ngn: number, usd?: number): string => {
    if (currency === "USD") {
      const val = usd !== undefined ? usd : ngn / usdRate;
      return `$${val.toFixed(2)}`;
    } else {
      return `₦${Math.round(ngn).toLocaleString()}.00`;
    }
  };

  // Secondary formatted string for small subtext
  const formatSecondary = (ngn: number, usd?: number): string => {
    if (currency === "USD") {
      return `(₦${Math.round(ngn).toLocaleString()})`;
    } else {
      const val = usd !== undefined ? usd : ngn / usdRate;
      return `($${val.toFixed(2)})`;
    }
  };

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        toggleCurrency,
        symbol,
        usdRate,
        formatPrice,
        formatSecondary,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error("useCurrency must be used within a CurrencyProvider");
  }
  return context;
}
