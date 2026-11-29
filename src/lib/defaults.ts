import type { HeroSlide, SiteSettings } from "@/types/store";

// Initial values written to the database on first start.
// After that, everything is edited from the admin panel.

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "NexVPN",
  siteTagline: "Premium VPN Accounts, Residential Proxies & Digital Logs",
  logoType: "icon",
  logoImageUrl: "",
  primaryColor: "blue",
  whatsappNumber: "+234 812 345 6789",
  telegramChannel: "https://t.me/nexvpn_official",
  telegramGroup: "https://t.me/nexvpn_community",
  supportEmail: "support@nexvpnstore.com",
  announcementEnabled: true,
  announcementText: "⚡ Fast 24/7 Delivery Active | All VPNs Come With 1-Hour Replacement Warranty!",
  announcementBg: "bg-blue-600",
  defaultCurrency: "NGN",
  usdExchangeRate: "1550",
  warrantyDurationHours: "1",
  warrantyPolicyText:
    "All purchases come with a strict 1-Hour Replacement Warranty from the exact timestamp of delivery. Test credentials immediately. No password or email changes allowed on shared accounts.",
  usdtTrc20Address: "",
  btcAddress: "",
  bankName: "",
  bankAccountNumber: "",
  bankAccountName: "",
};

export const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    id: 1,
    badgeText: "Ultra-Fast 10 Gbps Bandwidth",
    title: "High Speed Dedicated",
    highlightText: "VPN Servers & Proxies",
    description:
      "Unlock ultra-low ping for smooth gaming, seamless 4K streaming, and 100% anonymous browsing across 50+ global server locations.",
    primaryBtnText: "Explore Products",
    primaryBtnHref: "/products",
    secondaryBtnText: "View Locations",
    secondaryBtnHref: "/about",
    imageUrl:
      "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1920&q=85",
    stat1Value: "99.9%",
    stat1Label: "Uptime Rate",
    stat2Value: "15ms",
    stat2Label: "Average Ping",
  },
  {
    id: 2,
    badgeText: "Verified Premium Accounts",
    title: "Top-Tier Paid VPNs &",
    highlightText: "Static Residential IPs",
    description:
      "Instant stock of verified NordVPN, ExpressVPN, IPVanish accounts, and dedicated USA/UK private proxies with maximum confidentiality.",
    primaryBtnText: "Buy VPN Accounts",
    primaryBtnHref: "/products",
    secondaryBtnText: "How It Works",
    secondaryBtnHref: "/about",
    imageUrl:
      "https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=1920&q=85",
    stat1Value: "256-Bit AES",
    stat1Label: "Security",
    stat2Value: "Strict No-Logs",
    stat2Label: "Privacy",
  },
  {
    id: 3,
    badgeText: "Instant Delivery System",
    title: "Automated 24/7 Delivery &",
    highlightText: "Replacement Guarantee",
    description:
      "Pay securely using bKash, Nagad, or Crypto. Receive your verified VPN credentials and config keys instantly with 1-hour warranty.",
    primaryBtnText: "Get Started Now",
    primaryBtnHref: "/register",
    secondaryBtnText: "Contact Support",
    secondaryBtnHref: "/contact",
    imageUrl:
      "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=1920&q=85",
    stat1Value: "Instant 0s",
    stat1Label: "Delivery",
    stat2Value: "1-Hour Policy",
    stat2Label: "Warranty",
  },
];

/** Builds a wa.me link from a phone number like "+234 812 345 6789". */
export function whatsappLink(number: string, text?: string): string {
  const digits = (number || "").replace(/\D/g, "");
  const base = digits ? `https://wa.me/${digits}` : "https://wa.me/";
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
