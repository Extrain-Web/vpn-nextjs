import "server-only";
import type { Db } from "mongodb";
import { DEFAULT_CONTENT, DEFAULT_SETTINGS } from "@/lib/defaults";
import { hashPassword, randomCode, randomDigits } from "./password";

/**
 * Seeds a brand-new database with the store catalog, hero banners, site settings,
 * the administrator account and (optionally) a demo customer with sample activity.
 *
 * Runs only once (guarded by the `seeded_at` settings row). Drop the MongoDB database
 * to start over from these defaults.
 */

export const SEED_CATEGORIES = [
  "One Month Paid VPN",
  "7 DAYS VPN",
  "IP & PROXY",
  "A - USA TEXTING APP",
  "B - OLD GOOGLE VOICE",
  "USA OLD GMAIL",
  "FACEBOOK ACCOUNT",
  "INSTAGRAM ACCOUNT",
  "REDDIT",
  "HQ TIKTOK",
  "TWITTER - ( X )",
];

interface SeedProduct {
  id: string;
  name: string;
  category: string;
  brand: string;
  brandLogoText: string;
  brandColor: string;
  stock: number;
  priceNGN: number;
  priceUSD: number;
  description: string;
  rules: string[];
  isPopular?: boolean;
  credentialStyle: "login" | "key";
}

const SEED_PRODUCTS: SeedProduct[] = [
  {
    id: "ipvanish-7d",
    name: "IP VANISH | 7 DAYS premium vpn 1 device",
    category: "7 DAYS VPN",
    brand: "IPVanish",
    brandLogoText: "IP",
    brandColor: "bg-emerald-600 text-white",
    stock: 2,
    priceNGN: 500,
    priceUSD: 0.8,
    isPopular: true,
    description: "IP VANISH 7 DAYS premium vpn 1 device. High speed server for fast browsing and gaming.",
    rules: ["1 Device • 1 User only.", "Valid for 7 Days.", "1-Hour replacement guarantee if login credentials fail."],
    credentialStyle: "login",
  },
  {
    id: "nord-7d",
    name: "NORD VPN | 7 DAYS Premium VPN 1 Device",
    category: "7 DAYS VPN",
    brand: "NordVPN",
    brandLogoText: "N",
    brandColor: "bg-blue-600 text-white",
    stock: 1,
    priceNGN: 500,
    priceUSD: 0.8,
    description: "NORD VPN 7 DAYS Premium VPN 1 Device. P2P and streaming optimized.",
    rules: ["Don't make any attempt to change details.", "One device • One user.", "1-Hour replacement guarantee."],
    credentialStyle: "login",
  },
  {
    id: "pia-7d",
    name: "PIA VPN | 7 DAYS Premium VPN 1 Device",
    category: "7 DAYS VPN",
    brand: "PIA VPN",
    brandLogoText: "PIA",
    brandColor: "bg-green-700 text-white",
    stock: 4,
    priceNGN: 500,
    priceUSD: 0.8,
    description: "PIA VPN 7 DAYS Premium VPN 1 Device. 100% no-logs policy.",
    rules: ["One user authorization only.", "Instant activation code provided.", "1-Hour replacement guarantee."],
    credentialStyle: "login",
  },
  {
    id: "nord-1m",
    name: "NORD VPN | NORD VPN 1 MONTH PREMIUM VPN RULES One device One user",
    category: "One Month Paid VPN",
    brand: "NordVPN",
    brandLogoText: "N",
    brandColor: "bg-blue-600 text-white",
    stock: 1,
    priceNGN: 1650,
    priceUSD: 2.2,
    isPopular: true,
    description: "NordVPN 1 Month Premium. High-speed private servers with unlimited bandwidth.",
    rules: ["One device • One user.", "Don't make any attempt to change details or passwords.", "1-Hour replacement guarantee."],
    credentialStyle: "login",
  },
  {
    id: "express-phone-1m",
    name: "EXPRESS VPN FOR PHONE | 1 Month premium Vpn-you can use it any 1 device ....ios & android all device working",
    category: "One Month Paid VPN",
    brand: "ExpressVPN",
    brandLogoText: "EXP",
    brandColor: "bg-red-600 text-white",
    stock: 13,
    priceNGN: 1650,
    priceUSD: 2.2,
    isPopular: true,
    description: "ExpressVPN 1 Month Premium for Phone. Ultra-low ping and 100% working on iOS and Android.",
    rules: ["Works on any 1 smartphone (iOS & Android).", "Do NOT change credentials.", "1-Hour replacement guarantee."],
    credentialStyle: "login",
  },
  {
    id: "hma-1m",
    name: "HMA VPN | 1 month premium-you can use it only 1 device ....ios android pc all device working",
    category: "One Month Paid VPN",
    brand: "HMA VPN",
    brandLogoText: "HMA",
    brandColor: "bg-amber-600 text-white",
    stock: 3,
    priceNGN: 1600,
    priceUSD: 2.1,
    description: "HideMyAss 1 Month Premium. Compatible with iOS, Android, and PC.",
    rules: ["Only 1 device supported.", "Do not modify credentials.", "1-Hour replacement guarantee."],
    credentialStyle: "login",
  },
  {
    id: "express-pc-1m",
    name: "EXPRESS VPN FOR PC | 1 Month premium-you can use it any 1 device ... PC device working",
    category: "One Month Paid VPN",
    brand: "ExpressVPN",
    brandLogoText: "EXP",
    brandColor: "bg-red-600 text-white",
    stock: 2,
    priceNGN: 1600,
    priceUSD: 2.1,
    description: "ExpressVPN 1 Month premium PC activation. Windows and Mac supported.",
    rules: ["1 PC device only.", "1-Hour replacement policy."],
    credentialStyle: "key",
  },
  {
    id: "9proxy-20ip",
    name: "9 PROXY = 20 ip | Activation Code: Instant",
    category: "IP & PROXY",
    brand: "9 Proxy",
    brandLogoText: "9P",
    brandColor: "bg-indigo-600 text-white",
    stock: 4,
    priceNGN: 1999,
    priceUSD: 2.8,
    isPopular: true,
    description: "20 Residential SOCKS5 IPs activation key. Lifetime proxy credit.",
    rules: ["Redeem code on 9proxy application.", "Instant delivery upon order."],
    credentialStyle: "key",
  },
  {
    id: "9proxy-10ip",
    name: "9 PROXY = 10 ip | Activation Code: Instant",
    category: "IP & PROXY",
    brand: "9 Proxy",
    brandLogoText: "9P",
    brandColor: "bg-indigo-600 text-white",
    stock: 9,
    priceNGN: 1149,
    priceUSD: 1.6,
    description: "10 Residential SOCKS5 IPs activation token. Clean USA and global proxies.",
    rules: ["Redeem directly in 9proxy client.", "Instant token delivery."],
    credentialStyle: "key",
  },
  {
    id: "9proxy-5ip",
    name: "9 PROXY = 5 ip | Activation Code: Instant",
    category: "IP & PROXY",
    brand: "9 Proxy",
    brandLogoText: "9P",
    brandColor: "bg-indigo-600 text-white",
    stock: 5,
    priceNGN: 550,
    priceUSD: 0.9,
    description: "5 Residential SOCKS5 IPs starter pack.",
    rules: ["Redeemable on 9proxy app."],
    credentialStyle: "key",
  },
  {
    id: "nextplus-ms",
    name: "NEXTPLUS (Microsoft Log In) | TEXTPLUS & NEXTPLUS Login Instructions (USA)",
    category: "A - USA TEXTING APP",
    brand: "NextPlus",
    brandLogoText: "NP",
    brandColor: "bg-cyan-700 text-white",
    stock: 9,
    priceNGN: 999,
    priceUSD: 1.4,
    isPopular: true,
    description: "Use OvpnSpider and connect to Japan. Choose server with 0 mins only then login.",
    rules: [
      "Go Textplus App: Tap sign in -> Tap others -> Select sign in with Microsoft.",
      "1-Hour replacement guarantee.",
      "Do NOT change password.",
    ],
    credentialStyle: "login",
  },
  {
    id: "textplus-ms",
    name: "TEXTPLUS (MICROSOFT LOG IN) | TEXTPLUS & NEXTPLUS Login Instructions (USA)",
    category: "A - USA TEXTING APP",
    brand: "TextPlus",
    brandLogoText: "TP",
    brandColor: "bg-violet-600 text-white",
    stock: 7,
    priceNGN: 899,
    priceUSD: 1.3,
    description: "TextPlus verified Microsoft login account for USA calling and SMS verification.",
    rules: ["Follow login instructions carefully.", "1-Hour replacement policy."],
    credentialStyle: "login",
  },
  {
    id: "talkatone-acc",
    name: "TALKATONE | How to Login TALKATONE easily---Use USA IP (LIKE SOCKS IP)",
    category: "A - USA TEXTING APP",
    brand: "Talkatone",
    brandLogoText: "TALK",
    brandColor: "bg-emerald-700 text-white",
    stock: 2,
    priceNGN: 1400,
    priceUSD: 2.0,
    description: "Talkatone USA Calling & Texting account. Sign in with Google using clean USA IP.",
    rules: ["Use USA IP (like Socks IP).", "Sign in with Google.", "1-hour replacement time."],
    credentialStyle: "login",
  },
  {
    id: "gv-old-gmail",
    name: "OLD GMAIL GV (Text, Call & Otp ) | GOOGLE VOICE LOGIN RULES",
    category: "B - OLD GOOGLE VOICE",
    brand: "Google Voice",
    brandLogoText: "GV",
    brandColor: "bg-blue-700 text-white",
    stock: 6,
    priceNGN: 5999,
    priceUSD: 8.0,
    isPopular: true,
    description: "Old Gmail Google Voice account for Call, Text & OTP. Aged and trusted.",
    rules: ["1 Do NOT change password.", "2 Do NOT add passkey.", "3 Turn on Express VPN (USA) first before login."],
    credentialStyle: "login",
  },
  {
    id: "gv-new-otp",
    name: "NEW GOOGLE VOICE(Call & Otp) | No need password change",
    category: "B - OLD GOOGLE VOICE",
    brand: "Google Voice",
    brandLogoText: "GV",
    brandColor: "bg-blue-700 text-white",
    stock: 3,
    priceNGN: 3700,
    priceUSD: 5.0,
    description: "Permanent USA phone number. Use always Express VPN USA location.",
    rules: ["Do NOT change password.", "Always connect to Express VPN USA before logging in.", "1-hour replacement policy."],
    credentialStyle: "login",
  },
  {
    id: "usa-old-gmail-2023",
    name: "2010-2023 USA OLD GMAIL | GMAIL/ PASSWORD/ 2FA / YEAR. ( No Replacment After Login )",
    category: "USA OLD GMAIL",
    brand: "Gmail",
    brandLogoText: "GM",
    brandColor: "bg-rose-600 text-white",
    stock: 1,
    priceNGN: 2400,
    priceUSD: 3.2,
    description: "Aged 2010-2023 USA Gmail account with full 2FA credentials.",
    rules: ["Format: Gmail / Password / 2FA / Year.", "No replacement after successful login."],
    credentialStyle: "login",
  },
  {
    id: "usa-old-gmail-2025",
    name: "2025 USA OLD GMAIL | Gmail/ Password/ 2fa / Year ( No Replacment After Login )",
    category: "USA OLD GMAIL",
    brand: "Gmail",
    brandLogoText: "GM",
    brandColor: "bg-rose-600 text-white",
    stock: 4,
    priceNGN: 1500,
    priceUSD: 2.0,
    description: "USA Gmail account with 2FA key provided.",
    rules: ["Use USA IP for first sign-in.", "No replacement after login or password modification."],
    credentialStyle: "login",
  },
  {
    id: "usa-fb-profile-real",
    name: "USA FACEBOOK BEAUTIFUL PROFILE | USA faceb00k ( 0-50+ FRIENDS)(real+fake friendss mix) YEAR 2024-2025",
    category: "FACEBOOK ACCOUNT",
    brand: "Facebook",
    brandLogoText: "FB",
    brandColor: "bg-blue-800 text-white",
    stock: 13,
    priceNGN: 1399,
    priceUSD: 1.9,
    description: "Aged 2024-2025 USA Facebook profile with active friends and avatar.",
    rules: ["Use clean browser environment.", "2FA credentials provided."],
    credentialStyle: "login",
  },
  {
    id: "twitter-x-aged",
    name: "OLD TWITTER - ( X ) | TWITTER - X(LATEST) ( UNITED STATE) Registration 2013-2019 . 0-5000 Followers . (Fully 2FA)",
    category: "TWITTER - ( X )",
    brand: "Twitter (X)",
    brandLogoText: "X",
    brandColor: "bg-black text-white",
    stock: 2,
    priceNGN: 2499,
    priceUSD: 3.4,
    description: "High authority USA Twitter (X) registration 2013-2019 with Full 2FA.",
    rules: ["You need to set VPN in USA to log in to these accounts.", "1-hour warranty."],
    credentialStyle: "login",
  },
  {
    id: "tiktok-1000",
    name: "TIKTOK 1000+ FOLLOWER | TikTok Accounts | Random Country| Verified By Email | Email Included",
    category: "HQ TIKTOK",
    brand: "TikTok",
    brandLogoText: "TT",
    brandColor: "bg-black text-white",
    stock: 4,
    priceNGN: 3999,
    priceUSD: 5.4,
    description: "Verified TikTok account with 1000+ followers and original email included.",
    rules: ["Email access included. Replacement within 1 hour."],
    credentialStyle: "login",
  },
  {
    id: "insta-1000",
    name: "INSTAGRAM 1000+ FOLLOWER | Instagram Accounts | Verified by email | email included. (Only Log In Replacment.)",
    category: "INSTAGRAM ACCOUNT",
    brand: "Instagram",
    brandLogoText: "IG",
    brandColor: "bg-gradient-to-r from-pink-500 to-amber-500 text-white",
    stock: 0,
    priceNGN: 4000,
    priceUSD: 5.4,
    description: "Instagram account with 1000+ followers. Username, password, and 2FA key provided.",
    rules: ["Only log in replacement applies."],
    credentialStyle: "login",
  },
  {
    id: "reddit-karma",
    name: "REDDIT AGED ACCOUNT | High Karma & Verified Email",
    category: "REDDIT",
    brand: "Reddit",
    brandLogoText: "RD",
    brandColor: "bg-orange-600 text-white",
    stock: 5,
    priceNGN: 1800,
    priceUSD: 2.5,
    description: "Aged Reddit account with karma, suitable for posting and crypto/forex discussions.",
    rules: ["Login with clean residential proxy."],
    credentialStyle: "login",
  },
];

const SEED_SLIDES = [
  {
    badgeText: "Ultra-Fast 10 Gbps Bandwidth",
    badgeIcon: "zap",
    title: "High Speed Dedicated",
    highlightText: "VPN Servers & Proxies",
    description:
      "Unlock ultra-low ping for smooth gaming, seamless 4K streaming, and 100% anonymous browsing across 50+ global server locations.",
    primaryBtnText: "Explore Products",
    primaryBtnHref: "/products",
    secondaryBtnText: "View Locations",
    secondaryBtnHref: "/about",
    imageUrl: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1920&q=85",
    stats: [
      { label: "Uptime Rate", value: "99.9%" },
      { label: "Average Ping", value: "15ms" },
      { label: "Global Nodes", value: "50+ Regions" },
    ],
  },
  {
    badgeText: "Verified Premium Accounts",
    badgeIcon: "shield",
    title: "Top-Tier Paid VPNs &",
    highlightText: "Static Residential IPs",
    description:
      "Instant stock of verified NordVPN, ExpressVPN, IPVanish accounts, and dedicated USA/UK private proxies with maximum confidentiality.",
    primaryBtnText: "Buy VPN Accounts",
    primaryBtnHref: "/products",
    secondaryBtnText: "How It Works",
    secondaryBtnHref: "/about",
    imageUrl: "https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=1920&q=85",
    stats: [
      { label: "Security", value: "256-Bit AES" },
      { label: "Privacy", value: "Strict No-Logs" },
      { label: "Support", value: "Multi-Device" },
    ],
  },
  {
    badgeText: "Instant Delivery System",
    badgeIcon: "sparkles",
    title: "Automated 24/7 Delivery &",
    highlightText: "Replacement Guarantee",
    description:
      "Pay securely using your wallet, USDT, Bitcoin or bank transfer. Receive your verified VPN credentials and config keys instantly with 1-hour warranty.",
    primaryBtnText: "Get Started Now",
    primaryBtnHref: "/register",
    secondaryBtnText: "Contact Support",
    secondaryBtnHref: "/contact",
    imageUrl: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=1920&q=85",
    stats: [
      { label: "Delivery", value: "Instant 0s" },
      { label: "Warranty", value: "1-Hour Policy" },
      { label: "Payment", value: "Wallet / Crypto" },
    ],
  },
];

function demoCredential(p: SeedProduct, n: number): string {
  if (p.credentialStyle === "key") {
    return `${p.brandLogoText.replace(/[^A-Z0-9]/gi, "").toUpperCase()}-DEMO-${randomCode(4)}-${randomCode(4)}-${randomCode(4)}`;
  }
  const slug = p.brand.toLowerCase().replace(/[^a-z0-9]+/g, "");
  return `demo.${slug}.${n}@nexvpn.store : Demo${randomDigits(4)}!${randomCode(2)}`;
}

function isoMinutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

/** Inserts a document, ignoring "already exists" errors (another worker got there first). */
async function insertIgnore(db: Db, name: string, doc: Record<string, unknown>) {
  try {
    await db.collection(name).insertOne(doc);
  } catch (err) {
    if ((err as { code?: number }).code !== 11000) throw err;
  }
}

async function counter(db: Db, name: string, count = 1): Promise<number> {
  const res = await db
    .collection<{ _id: string; seq: number }>("counters")
    .findOneAndUpdate({ _id: name }, { $inc: { seq: count } }, { upsert: true, returnDocument: "after" });
  return (res?.seq ?? count) - count + 1;
}

async function isSeeded(db: Db) {
  return !!(await db.collection("settings").findOne({ key: "seeded_at" }));
}

function nowIso() {
  return new Date().toISOString();
}

export async function seedDatabase(db: Db) {
  if (await isSeeded(db)) {
    await ensureAdminExists(db);
    return;
  }

  // Only one process seeds: whoever creates the lock row. Others wait for it to finish.
  try {
    await db.collection("settings").insertOne({ key: "seeding_lock", value: JSON.stringify(nowIso()), updated_at: nowIso() });
  } catch (err) {
    if ((err as { code?: number }).code !== 11000) throw err;
    for (let i = 0; i < 60 && !(await isSeeded(db)); i++) await new Promise((r) => setTimeout(r, 500));
    return;
  }

  try {
    const now = nowIso();
    const settings = db.collection("settings");
    await settings.updateOne({ key: "site" }, { $set: { value: JSON.stringify(DEFAULT_SETTINGS), updated_at: now } }, { upsert: true });
    await settings.updateOne({ key: "content" }, { $set: { value: JSON.stringify(DEFAULT_CONTENT), updated_at: now } }, { upsert: true });

    // Categories
    for (const [idx, name] of SEED_CATEGORIES.entries()) {
      if (await db.collection("categories").findOne({ name })) continue;
      await insertIgnore(db, "categories", { id: await counter(db, "categories"), name, sort_order: idx, created_at: now });
    }

    // Products + demo inventory
    for (const [idx, p] of SEED_PRODUCTS.entries()) {
      await insertIgnore(db, "products", {
        id: p.id,
        name: p.name,
        category: p.category,
        brand: p.brand,
        brand_logo_text: p.brandLogoText,
        brand_color: p.brandColor,
        brand_logo_url: "",
        price_ngn: p.priceNGN,
        price_usd: p.priceUSD,
        description: p.description,
        rules: JSON.stringify(p.rules),
        is_popular: p.isPopular ? 1 : 0,
        is_active: 1,
        sort_order: idx,
        deleted_at: null,
        created_at: now,
        updated_at: now,
      });
      if (p.stock > 0) {
        const first = await counter(db, "stock_items", p.stock);
        await db.collection("stock_items").insertMany(
          Array.from({ length: p.stock }, (_, i) => ({
            id: first + i,
            product_id: p.id,
            content: demoCredential(p, i + 1),
            status: "available",
            order_id: null,
            created_at: now,
            sold_at: null,
          }))
        );
      }
    }

    // Hero slides
    for (const [idx, s] of SEED_SLIDES.entries()) {
      await db.collection("hero_slides").insertOne({
        id: await counter(db, "hero_slides"),
        badge_text: s.badgeText,
        badge_icon: s.badgeIcon,
        title: s.title,
        highlight_text: s.highlightText,
        description: s.description,
        primary_btn_text: s.primaryBtnText,
        primary_btn_href: s.primaryBtnHref,
        secondary_btn_text: s.secondaryBtnText,
        secondary_btn_href: s.secondaryBtnHref,
        image_url: s.imageUrl,
        stats: JSON.stringify(s.stats),
        is_active: 1,
        sort_order: idx,
        created_at: now,
        updated_at: now,
      });
    }

    await ensureAdminExists(db);

    if (process.env.SEED_DEMO_DATA !== "false") await seedDemoActivity(db);

    await settings.updateOne({ key: "seeded_at" }, { $set: { value: JSON.stringify(now), updated_at: now } }, { upsert: true });
  } finally {
    await db.collection("settings").deleteOne({ key: "seeding_lock" });
  }
}

async function ensureAdminExists(db: Db) {
  const users = db.collection("users");
  if (await users.findOne({ role: "admin" })) return;
  const now = nowIso();
  const email = (process.env.ADMIN_EMAIL || "admin@nexvpn.store").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "Admin@12345";
  const existing = await users.findOne({ email });
  if (existing) {
    await users.updateOne({ id: existing.id }, { $set: { role: "admin", updated_at: now } });
    return;
  }
  await insertIgnore(db, "users", {
    id: await counter(db, "users"),
    name: "Admin Manager",
    email,
    phone: "",
    password_hash: hashPassword(password),
    role: "admin",
    status: "active",
    balance_ngn: 0,
    created_at: now,
    updated_at: now,
    last_login_at: null,
  });
}

async function seedDemoActivity(db: Db) {
  const now = nowIso();
  const email = (process.env.DEMO_USER_EMAIL || "user@example.com").trim().toLowerCase();
  const password = process.env.DEMO_USER_PASSWORD || "User@12345";
  if (await db.collection("users").findOne({ email })) return;

  const startBalance = 25000;
  const userId = await counter(db, "users");
  await db.collection("users").insertOne({
    id: userId,
    name: "Demo Customer",
    email,
    phone: "+234 809 111 2233",
    password_hash: hashPassword(password),
    role: "customer",
    status: "active",
    balance_ngn: startBalance,
    created_at: isoMinutesAgo(60 * 24 * 3),
    updated_at: now,
    last_login_at: null,
  });

  let balance = startBalance;
  const addLedger = async (type: string, amount: number, after: number, reference: string, note: string, createdAt: string) =>
    db.collection("wallet_transactions").insertOne({
      id: await counter(db, "wallet_transactions"),
      user_id: userId,
      type,
      amount_ngn: amount,
      balance_after: after,
      reference,
      note,
      created_at: createdAt,
    });
  await addLedger("adjustment", startBalance, startBalance, "", "Opening demo balance", isoMinutesAgo(60 * 24 * 3));

  // Two delivered sample orders taken from the real inventory
  const sample = [
    { productId: "express-phone-1m", qty: 1, minutesAgo: 10 },
    { productId: "9proxy-10ip", qty: 2, minutesAgo: 120 },
  ];
  for (const s of sample) {
    const p = await db.collection("products").findOne({ id: s.productId });
    if (!p) continue;
    const items = await db
      .collection("stock_items")
      .find({ product_id: p.id, status: "available" })
      .sort({ id: 1 })
      .limit(s.qty)
      .toArray();
    if (items.length < s.qty) continue;
    const orderId = `ORD-${randomDigits(6)}`;
    const total = p.price_ngn * s.qty;
    const createdAt = isoMinutesAgo(s.minutesAgo);
    await db.collection("orders").insertOne({
      id: orderId,
      user_id: userId,
      customer_email: email,
      customer_contact: "+234 809 111 2233",
      product_id: p.id,
      product_name: p.name,
      quantity: s.qty,
      unit_price_ngn: p.price_ngn,
      total_ngn: total,
      total_usd: Math.round(p.price_usd * s.qty * 100) / 100,
      payment_method: "Wallet",
      status: "Delivered",
      admin_note: "",
      created_at: createdAt,
      updated_at: createdAt,
    });
    await db
      .collection("stock_items")
      .updateMany({ id: { $in: items.map((i) => i.id) } }, { $set: { status: "sold", order_id: orderId, sold_at: createdAt } });
    balance -= total;
    await addLedger("purchase", -total, balance, orderId, p.name, createdAt);
  }
  await db.collection("users").updateOne({ id: userId }, { $set: { balance_ngn: balance } });

  // Sample deposit
  await db.collection("deposits").insertOne({
    id: `DEP-${randomDigits(5)}`,
    user_id: userId,
    customer_email: email,
    method: "USDT (TRC-20)",
    amount_ngn: 15500,
    amount_usd: 10,
    tx_hash: "4c7a6f8b9e1d2c3b4a5f6e7d8c9b0a1f2e3d4c5b6a7f8e9d0c1b2a3f4e5d6c7b",
    status: "Pending",
    admin_note: "",
    created_at: isoMinutesAgo(12),
    reviewed_at: null,
  });

  // Sample inquiries
  await db.collection("inquiries").insertMany([
    {
      id: `QRY-${randomDigits(4)}`,
      user_id: null,
      source: "contact",
      name: "David Adeleke",
      email: "david.rich@gmail.com",
      handle: "+234 701 444 8899",
      order_id: "",
      subject: "Bulk Order / Reseller Wholesale",
      message:
        "Hello, I want to purchase 50 ExpressVPN keys and 100 USA Gmail accounts per week for my marketing firm. Do you offer bulk discounts?",
      status: "Unread",
      admin_reply: "",
      replied_at: null,
      created_at: isoMinutesAgo(45),
      updated_at: isoMinutesAgo(45),
    },
    {
      id: `TKT-${randomDigits(4)}`,
      user_id: userId,
      source: "support",
      name: "Demo Customer",
      email,
      handle: "+234 809 111 2233",
      order_id: "",
      subject: "1-Hour Warranty Claim [General]: Other Technical Inquiries",
      message: "How do I connect the ExpressVPN account on my iPhone?",
      status: "Resolved",
      admin_reply:
        "Download ExpressVPN from the App Store, tap Sign In and paste the delivered email & password. Connect to any USA server.",
      replied_at: isoMinutesAgo(60 * 20),
      created_at: isoMinutesAgo(60 * 22),
      updated_at: isoMinutesAgo(60 * 20),
    },
  ]);
}
