import "server-only";
import type { DatabaseSync } from "node:sqlite";
import { DEFAULT_CONTENT, DEFAULT_SETTINGS } from "@/lib/defaults";
import { hashPassword, randomCode, randomDigits } from "./password";

/**
 * Seeds a brand-new database with the store catalog, hero banners, site settings,
 * the administrator account and (optionally) a demo customer with sample activity.
 *
 * Runs only once (guarded by the `seeded_at` settings row). Delete the `data/` folder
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

export function seedDatabase(db: DatabaseSync) {
  const seededQuery = db.prepare("SELECT value FROM settings WHERE key = 'seeded_at'");
  if (seededQuery.get()) {
    ensureAdminExists(db);
    return;
  }

  const now = new Date().toISOString();
  // Take the write lock first, then re-check: another process (e.g. a parallel
  // `next build` worker) may have seeded the database while we were waiting.
  db.exec("BEGIN IMMEDIATE");
  if (seededQuery.get()) {
    db.exec("COMMIT");
    return;
  }
  try {
    // Settings & content
    const putSetting = db.prepare(
      "INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, ?)"
    );
    putSetting.run("site", JSON.stringify(DEFAULT_SETTINGS), now);
    putSetting.run("content", JSON.stringify(DEFAULT_CONTENT), now);

    // Categories
    const insertCategory = db.prepare(
      "INSERT OR IGNORE INTO categories (name, sort_order, created_at) VALUES (?, ?, ?)"
    );
    SEED_CATEGORIES.forEach((name, idx) => insertCategory.run(name, idx, now));

    // Products + demo inventory
    const insertProduct = db.prepare(`
      INSERT INTO products (id, name, category, brand, brand_logo_text, brand_color, brand_logo_url, price_ngn, price_usd,
        description, rules, is_popular, is_active, sort_order, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, 1, ?, ?, ?)
    `);
    const insertStock = db.prepare(
      "INSERT INTO stock_items (product_id, content, status, created_at) VALUES (?, ?, 'available', ?)"
    );
    SEED_PRODUCTS.forEach((p, idx) => {
      insertProduct.run(
        p.id,
        p.name,
        p.category,
        p.brand,
        p.brandLogoText,
        p.brandColor,
        p.priceNGN,
        p.priceUSD,
        p.description,
        JSON.stringify(p.rules),
        p.isPopular ? 1 : 0,
        idx,
        now,
        now
      );
      for (let i = 1; i <= p.stock; i++) insertStock.run(p.id, demoCredential(p, i), now);
    });

    // Hero slides
    const insertSlide = db.prepare(`
      INSERT INTO hero_slides (badge_text, badge_icon, title, highlight_text, description, primary_btn_text,
        primary_btn_href, secondary_btn_text, secondary_btn_href, image_url, stats, is_active, sort_order,
        created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    `);
    SEED_SLIDES.forEach((s, idx) => {
      insertSlide.run(
        s.badgeText,
        s.badgeIcon,
        s.title,
        s.highlightText,
        s.description,
        s.primaryBtnText,
        s.primaryBtnHref,
        s.secondaryBtnText,
        s.secondaryBtnHref,
        s.imageUrl,
        JSON.stringify(s.stats),
        idx,
        now,
        now
      );
    });

    ensureAdminExists(db);

    if (process.env.SEED_DEMO_DATA !== "false") seedDemoActivity(db);

    putSetting.run("seeded_at", JSON.stringify(now), now);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

function ensureAdminExists(db: DatabaseSync) {
  const admin = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  if (admin) return;
  const now = new Date().toISOString();
  const email = (process.env.ADMIN_EMAIL || "admin@nexvpn.store").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "Admin@12345";
  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email) as { id: number } | undefined;
  if (existing) {
    db.prepare("UPDATE users SET role = 'admin', updated_at = ? WHERE id = ?").run(now, existing.id);
    return;
  }
  db.prepare(`
    INSERT INTO users (name, email, phone, password_hash, role, status, balance_ngn, created_at, updated_at)
    VALUES (?, ?, ?, ?, 'admin', 'active', 0, ?, ?)
  `).run("Admin Manager", email, "", hashPassword(password), now, now);
}

function seedDemoActivity(db: DatabaseSync) {
  const now = new Date().toISOString();
  const email = (process.env.DEMO_USER_EMAIL || "user@example.com").trim().toLowerCase();
  const password = process.env.DEMO_USER_PASSWORD || "User@12345";
  const exists = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (exists) return;

  const startBalance = 25000;
  const res = db
    .prepare(`
      INSERT INTO users (name, email, phone, password_hash, role, status, balance_ngn, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'customer', 'active', ?, ?, ?)
    `)
    .run("Demo Customer", email, "+234 809 111 2233", hashPassword(password), startBalance, isoMinutesAgo(60 * 24 * 3), now);
  const userId = Number(res.lastInsertRowid);

  let balance = startBalance;
  const addLedger = db.prepare(`
    INSERT INTO wallet_transactions (user_id, type, amount_ngn, balance_after, reference, note, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  addLedger.run(userId, "adjustment", startBalance, startBalance, "", "Opening demo balance", isoMinutesAgo(60 * 24 * 3));

  // Two delivered sample orders taken from the real inventory
  const sample = [
    { productId: "express-phone-1m", qty: 1, minutesAgo: 10 },
    { productId: "9proxy-10ip", qty: 2, minutesAgo: 120 },
  ];
  for (const s of sample) {
    const p = db
      .prepare("SELECT id, name, price_ngn, price_usd FROM products WHERE id = ?")
      .get(s.productId) as { id: string; name: string; price_ngn: number; price_usd: number } | undefined;
    if (!p) continue;
    const items = db
      .prepare("SELECT id FROM stock_items WHERE product_id = ? AND status = 'available' ORDER BY id LIMIT ?")
      .all(p.id, s.qty) as { id: number }[];
    if (items.length < s.qty) continue;
    const orderId = `ORD-${randomDigits(6)}`;
    const total = p.price_ngn * s.qty;
    const createdAt = isoMinutesAgo(s.minutesAgo);
    db.prepare(`
      INSERT INTO orders (id, user_id, customer_email, customer_contact, product_id, product_name, quantity,
        unit_price_ngn, total_ngn, total_usd, payment_method, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Wallet', 'Delivered', ?, ?)
    `).run(orderId, userId, email, "+234 809 111 2233", p.id, p.name, s.qty, p.price_ngn, total,
      Math.round(p.price_usd * s.qty * 100) / 100, createdAt, createdAt);
    for (const it of items) {
      db.prepare("UPDATE stock_items SET status = 'sold', order_id = ?, sold_at = ? WHERE id = ?").run(orderId, createdAt, it.id);
    }
    balance -= total;
    addLedger.run(userId, "purchase", -total, balance, orderId, p.name, createdAt);
  }
  db.prepare("UPDATE users SET balance_ngn = ? WHERE id = ?").run(balance, userId);

  // Sample deposits
  db.prepare(`
    INSERT INTO deposits (id, user_id, customer_email, method, amount_ngn, amount_usd, tx_hash, status, admin_note, created_at, reviewed_at)
    VALUES (?, ?, ?, 'USDT (TRC-20)', 15500, 10, ?, 'Pending', '', ?, NULL)
  `).run(`DEP-${randomDigits(5)}`, userId, email, "4c7a6f8b9e1d2c3b4a5f6e7d8c9b0a1f2e3d4c5b6a7f8e9d0c1b2a3f4e5d6c7b", isoMinutesAgo(12));

  // Sample inquiries
  db.prepare(`
    INSERT INTO inquiries (id, user_id, source, name, email, handle, order_id, subject, message, status, admin_reply, replied_at, created_at, updated_at)
    VALUES (?, NULL, 'contact', ?, ?, ?, '', ?, ?, 'Unread', '', NULL, ?, ?)
  `).run(
    `QRY-${randomDigits(4)}`,
    "David Adeleke",
    "david.rich@gmail.com",
    "+234 701 444 8899",
    "Bulk Order / Reseller Wholesale",
    "Hello, I want to purchase 50 ExpressVPN keys and 100 USA Gmail accounts per week for my marketing firm. Do you offer bulk discounts?",
    isoMinutesAgo(45),
    isoMinutesAgo(45)
  );
  db.prepare(`
    INSERT INTO inquiries (id, user_id, source, name, email, handle, order_id, subject, message, status, admin_reply, replied_at, created_at, updated_at)
    VALUES (?, ?, 'support', ?, ?, ?, '', ?, ?, 'Resolved', ?, ?, ?, ?)
  `).run(
    `TKT-${randomDigits(4)}`,
    userId,
    "Demo Customer",
    email,
    "+234 809 111 2233",
    "1-Hour Warranty Claim [General]: Other Technical Inquiries",
    "How do I connect the ExpressVPN account on my iPhone?",
    "Download ExpressVPN from the App Store, tap Sign In and paste the delivered email & password. Connect to any USA server.",
    isoMinutesAgo(60 * 20),
    isoMinutesAgo(60 * 22),
    isoMinutesAgo(60 * 20)
  );
}
