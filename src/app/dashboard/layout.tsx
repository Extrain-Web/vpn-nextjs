"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Headphones,
  KeyRound,
  LayoutGrid,
  LogOut,
  Menu,
  Settings2,
  Store,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { useCurrency } from "@/context/currency-context";
import { useAuth } from "@/context/auth-context";
import { LogoMark, BrandName } from "@/components/brand";

const NAV = [
  { name: "Overview", href: "/dashboard", icon: LayoutGrid },
  { name: "Orders", href: "/dashboard/orders", icon: KeyRound },
  { name: "Wallet", href: "/dashboard/wallet", icon: Wallet },
  { name: "Support", href: "/dashboard/support", icon: Headphones },
  { name: "Account", href: "/dashboard/profile", icon: UserRound },
];

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "U") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export default function CustomerDashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { currency, setCurrency, formatPrice } = useCurrency();
  const { user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Session expired or signed out → back to login
  useEffect(() => {
    if (!user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [user, router, pathname]);

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-blue-600/30 border-t-blue-600" />
      </div>
    );
  }

  const current = NAV.find((n) => n.href === pathname)?.name ?? "Dashboard";

  const sidebar = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-5">
        <Link href="/" onClick={onNavigate} className="flex items-center gap-2.5">
          <LogoMark className="h-8 w-8 rounded-md" iconClassName="h-4.5 w-4.5" badgeClassName="bg-blue-600 text-white" />
          <span className="text-[17px] font-bold tracking-tight text-slate-900">
            <BrandName highlightClassName="text-blue-600" />
          </span>
        </Link>
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Menu</p>
        <ul className="space-y-0.5">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  className={`flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors ${
                    active ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <item.icon className={`h-4 w-4 shrink-0 ${active ? "text-blue-600" : "text-slate-400"}`} />
                  {item.name}
                </Link>
              </li>
            );
          })}
        </ul>

        <p className="px-3 pb-2 pt-6 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Store</p>
        <ul className="space-y-0.5">
          <li>
            <Link
              href="/products"
              onClick={onNavigate}
              className="flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <Store className="h-4 w-4 shrink-0 text-slate-400" />
              Shop
            </Link>
          </li>
          {user.role === "admin" && (
            <li>
              <Link
                href="/admin"
                onClick={onNavigate}
                className="flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                <Settings2 className="h-4 w-4 shrink-0 text-slate-400" />
                Admin panel
              </Link>
            </li>
          )}
        </ul>
      </nav>

      <div className="shrink-0 border-t border-slate-200 p-3">
        <div className="flex items-center gap-3 rounded-md px-2 py-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
            {initials(user.name || "User")}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-slate-900">{user.name}</div>
            <div className="truncate text-xs text-slate-500">{user.email}</div>
          </div>
          <button
            type="button"
            onClick={() => {
              onNavigate?.();
              logout();
            }}
            className="rounded-md p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-slate-200 bg-white lg:block">
        {sidebar()}
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/40" onClick={() => setDrawerOpen(false)} />
          <aside className="relative h-full w-64 max-w-[85%] bg-white shadow-xl">{sidebar(() => setDrawerOpen(false))}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="-ml-1.5 rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="truncate text-sm font-semibold text-slate-900">{current}</span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="flex items-center rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
              {(["USD", "NGN"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  className={`rounded px-2.5 py-1 transition-colors ${
                    currency === c ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <Link
              href="/dashboard/wallet"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-sm font-semibold tabular-nums text-slate-900 transition-colors hover:bg-slate-50"
              title="Wallet balance"
            >
              <Wallet className="h-4 w-4 text-emerald-600" />
              {formatPrice(user.balanceNGN)}
            </Link>
            <Link
              href="/"
              className="hidden h-8 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:inline-flex"
            >
              Website
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
