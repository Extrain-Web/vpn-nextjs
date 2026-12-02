import "server-only";
import { col, nowIso } from "./db";
import { DEFAULT_CONTENT, DEFAULT_SETTINGS, ICON_KEYS } from "@/lib/defaults";
import { badRequest, bool, email, num, oneOf, str, urlOrPath } from "./http";
import { listSlides } from "./slides";
import type { IconKey, PublicSiteData, SiteContent, SiteSettings } from "@/lib/types";

/** Cache tag for anything derived from Website Settings with `use cache` (e.g. page metadata). */
export const SITE_SETTINGS_TAG = "site-settings";

interface SettingRow {
  key: string;
  value: string;
  updated_at: string;
}

async function readJsonSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await (await col<SettingRow>("settings")).findOne({ key }, { projection: { _id: 0, value: 1 } });
  if (!row) return fallback;
  try {
    return { ...fallback, ...JSON.parse(row.value) } as T;
  } catch {
    return fallback;
  }
}

async function writeJsonSetting(key: string, value: unknown) {
  await (await col<SettingRow>("settings")).updateOne(
    { key },
    { $set: { value: JSON.stringify(value), updated_at: nowIso() } },
    { upsert: true }
  );
}

export function whatsappLinkFor(number: string): string {
  const digits = number.replace(/[^0-9]/g, "");
  return digits ? `https://wa.me/${digits}` : "https://wa.me/";
}

export async function getSettings(): Promise<SiteSettings> {
  const s = await readJsonSetting<SiteSettings>("site", DEFAULT_SETTINGS);
  return { ...s, whatsappLink: whatsappLinkFor(s.whatsappNumber) };
}

export async function getContent(): Promise<SiteContent> {
  return readJsonSetting<SiteContent>("content", DEFAULT_CONTENT);
}

export async function getPublicSiteData(): Promise<PublicSiteData> {
  const [settings, content, slides] = await Promise.all([getSettings(), getContent(), listSlides(true)]);
  return { settings, content, slides };
}

export async function saveSettings(input: Record<string, unknown>): Promise<SiteSettings> {
  const current = await getSettings();
  const v = { ...current, ...input };

  const next: SiteSettings = {
    siteName: str(v.siteName, "Site name", { max: 40 }),
    siteTagline: str(v.siteTagline, "Site tagline", { max: 160 }),
    logoSubtitle: str(v.logoSubtitle, "Logo subtitle", { max: 60, optional: true }),
    logoType: oneOf(v.logoType, "Logo style", ["icon", "custom_image"] as const),
    logoImageUrl: urlOrPath(v.logoImageUrl, "Logo image URL", { optional: true }),
    whatsappNumber: str(v.whatsappNumber, "WhatsApp number", { max: 40 }),
    whatsappLink: "",
    telegramChannel: urlOrPath(v.telegramChannel, "Telegram channel link"),
    telegramGroup: urlOrPath(v.telegramGroup, "Telegram group link", { optional: true }),
    supportEmail: v.supportEmail ? email(v.supportEmail, "Support email") : "",
    announcementEnabled: bool(v.announcementEnabled),
    announcementText: str(v.announcementText, "Announcement text", { max: 200, optional: true }),
    defaultCurrency: oneOf(v.defaultCurrency, "Default currency", ["USD", "NGN"] as const),
    usdExchangeRate: num(v.usdExchangeRate, "Exchange rate", { min: 1, max: 1_000_000 }),
    warrantyDurationHours: num(v.warrantyDurationHours, "Warranty period", { min: 0, max: 720, integer: true }),
    warrantyPolicyText: str(v.warrantyPolicyText, "Warranty policy", { max: 1000, optional: true }),
    usdtTrc20Address: str(v.usdtTrc20Address, "USDT address", { max: 120, optional: true }),
    btcAddress: str(v.btcAddress, "BTC address", { max: 120, optional: true }),
    binancePayId: str(v.binancePayId, "Binance Pay ID", { max: 40, optional: true }),
    bankName: str(v.bankName, "Bank name", { max: 120, optional: true }),
    bankAccountNumber: str(v.bankAccountNumber, "Account number", { max: 40, optional: true }),
    bankAccountName: str(v.bankAccountName, "Account name", { max: 120, optional: true }),
    minDepositNGN: num(v.minDepositNGN, "Minimum deposit", { min: 0, max: 100_000_000, integer: true }),
    demoTopupEnabled: bool(v.demoTopupEnabled),
  };
  if (next.logoType === "custom_image" && !next.logoImageUrl) {
    throw badRequest("Please upload or paste a logo image URL for the custom logo style.");
  }
  next.whatsappLink = whatsappLinkFor(next.whatsappNumber);
  await writeJsonSetting("site", next);
  return next;
}

function list<T>(value: unknown, field: string, max: number, map: (item: Record<string, unknown>, i: number) => T): T[] {
  if (!Array.isArray(value)) throw badRequest(`${field} must be a list.`);
  if (value.length > max) throw badRequest(`${field} can have at most ${max} items.`);
  return value.map((item, i) => map((item ?? {}) as Record<string, unknown>, i));
}

function icon(value: unknown): IconKey {
  return (ICON_KEYS as readonly string[]).includes(String(value)) ? (value as IconKey) : "check";
}

export async function saveContent(input: Record<string, unknown>): Promise<SiteContent> {
  const current = await getContent();
  const v = { ...current, ...input } as Record<string, unknown>;
  const next: SiteContent = {
    homeFeatures: list(v.homeFeatures, "Home feature cards", 8, (it, i) => ({
      title: str(it.title, `Feature #${i + 1} title`, { max: 60 }),
      desc: str(it.desc, `Feature #${i + 1} description`, { max: 140 }),
      icon: icon(it.icon),
    })),
    howItWorks: list(v.howItWorks, "How it works steps", 6, (it, i) => ({
      title: str(it.title, `Step #${i + 1} title`, { max: 80 }),
      desc: str(it.desc, `Step #${i + 1} description`, { max: 300 }),
    })),
    faqs: list(v.faqs, "FAQs", 40, (it, i) => ({
      question: str(it.question, `FAQ #${i + 1} question`, { max: 200 }),
      answer: str(it.answer, `FAQ #${i + 1} answer`, { max: 2000 }),
    })),
    aboutIntro: str(v.aboutIntro, "About intro", { max: 600, optional: true }),
    aboutStats: list(v.aboutStats, "About stats", 8, (it, i) => ({
      value: str(it.value, `Stat #${i + 1} value`, { max: 30 }),
      label: str(it.label, `Stat #${i + 1} label`, { max: 60 }),
      icon: icon(it.icon),
    })),
    aboutServers: list(v.aboutServers, "Live node monitor", 10, (it, i) => ({
      flag: str(it.flag, `Node #${i + 1} flag`, { max: 16, optional: true }),
      city: str(it.city, `Node #${i + 1} city`, { max: 60 }),
      ping: str(it.ping, `Node #${i + 1} ping`, { max: 20, optional: true }),
      load: str(it.load, `Node #${i + 1} load`, { max: 20, optional: true }),
    })),
    aboutLocations: list(v.aboutLocations, "Server locations", 24, (it, i) => ({
      flag: str(it.flag, `Location #${i + 1} flag`, { max: 16, optional: true }),
      country: str(it.country, `Location #${i + 1} country`, { max: 60 }),
      ping: str(it.ping, `Location #${i + 1} ping`, { max: 20, optional: true }),
    })),
    aboutDos: list(v.aboutDos, "Do's list", 12, (it, i) =>
      str(typeof it === "string" ? it : (it as unknown as string), `Do #${i + 1}`, { max: 300 })
    ),
    aboutDonts: list(v.aboutDonts, "Don'ts list", 12, (it, i) =>
      str(typeof it === "string" ? it : (it as unknown as string), `Don't #${i + 1}`, { max: 300 })
    ),
    footerAbout: str(v.footerAbout, "Footer description", { max: 400, optional: true }),
  };
  await writeJsonSetting("content", next);
  return next;
}
