import { createElement } from "react";
import {
  Zap,
  Lock,
  ShieldCheck,
  Headphones,
  Globe2,
  Server,
  Wifi,
  Sparkles,
  Clock,
  CheckCircle2,
  Wallet,
  Key,
  Users,
  ShoppingCart,
  type LucideIcon,
} from "lucide-react";
import type { IconKey } from "@/lib/types";

/** Icons the admin can pick for feature cards, stats and hero badges. */
export const SITE_ICONS: Record<IconKey, { icon: LucideIcon; label: string }> = {
  zap: { icon: Zap, label: "Lightning" },
  lock: { icon: Lock, label: "Lock" },
  shield: { icon: ShieldCheck, label: "Shield" },
  headphones: { icon: Headphones, label: "Headphones" },
  globe: { icon: Globe2, label: "Globe" },
  server: { icon: Server, label: "Server" },
  wifi: { icon: Wifi, label: "Wi-Fi" },
  sparkles: { icon: Sparkles, label: "Sparkles" },
  clock: { icon: Clock, label: "Clock" },
  check: { icon: CheckCircle2, label: "Check" },
  wallet: { icon: Wallet, label: "Wallet" },
  key: { icon: Key, label: "Key" },
  users: { icon: Users, label: "Users" },
  cart: { icon: ShoppingCart, label: "Cart" },
};

export function siteIcon(key: string | undefined): LucideIcon {
  return SITE_ICONS[(key as IconKey) ?? "check"]?.icon ?? CheckCircle2;
}

/** Renders one of the admin-selectable icons by key. */
export function SiteIcon({ name, className }: { name: string | undefined; className?: string }) {
  return createElement(siteIcon(name), { className });
}
