/** Human friendly relative time, e.g. "Just now", "12 mins ago", "3 hours ago", "Mar 4, 2026". */
export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "—";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "—";
  const diff = Math.max(0, Date.now() - then);
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return formatDate(iso);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

export function ngn(amount: number): string {
  return `₦${Math.round(amount).toLocaleString()}`;
}

export function compactNgn(amount: number): string {
  if (amount >= 1_000_000) return `₦${(amount / 1_000_000).toFixed(2).replace(/\.?0+$/, "")}M`;
  if (amount >= 10_000) return `₦${(amount / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return ngn(amount);
}

/** Splits a brand name into a plain part and a highlighted part: "NexVPN" -> ["Nex", "VPN"]. */
export function splitBrand(name: string): [string, string] {
  const trimmed = name.trim();
  for (let i = 1; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (trimmed[i - 1] === " ") return [trimmed.slice(0, i), trimmed.slice(i)];
    if (ch >= "A" && ch <= "Z" && trimmed[i - 1] >= "a" && trimmed[i - 1] <= "z") {
      return [trimmed.slice(0, i), trimmed.slice(i)];
    }
  }
  return [trimmed, ""];
}

export function whatsappHref(number: string, text?: string): string {
  const digits = (number || "").replace(/[^0-9]/g, "");
  const base = `https://wa.me/${digits}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/** next/image only optimises hosts listed in next.config; everything else is rendered as-is. */
export function isOptimizableImage(src: string): boolean {
  return src.startsWith("https://images.unsplash.com/");
}

/** Whether the replacement warranty of an order is still running, and how long is left. */
export function warrantyState(createdAt: string, hours: number): { active: boolean; left: string } {
  const end = new Date(createdAt).getTime() + hours * 3_600_000;
  const ms = end - Date.now();
  if (!Number.isFinite(ms) || ms <= 0) return { active: false, left: "" };
  const mins = Math.ceil(ms / 60_000);
  if (mins < 60) return { active: true, left: `${mins} min` };
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return { active: true, left: m ? `${h}h ${m}m` : `${h}h` };
}
