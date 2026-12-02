import type { SiteContent, SiteSettings } from "@/lib/types";

/** Factory defaults. The live values are stored in the database and edited from the admin panel. */
export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "NexVPN",
  siteTagline: "Premium VPN Accounts, Residential Proxies & Digital Logs",
  logoSubtitle: "Fast & Secure Network",
  logoType: "icon",
  logoImageUrl: "",
  whatsappNumber: "+234 812 345 6789",
  whatsappLink: "https://wa.me/2348123456789",
  telegramChannel: "https://t.me/nexvpn_official",
  telegramGroup: "https://t.me/nexvpn_community",
  supportEmail: "support@nexvpnstore.com",
  announcementEnabled: true,
  announcementText: "Fast 24/7 Delivery Active | All VPNs Come With 1-Hour Replacement Warranty!",
  defaultCurrency: "USD",
  usdExchangeRate: 1550,
  warrantyDurationHours: 1,
  warrantyPolicyText:
    "All purchases come with a strict 1-Hour Replacement Warranty from the exact timestamp of delivery. Test credentials immediately. No password or email changes allowed on shared accounts.",
  usdtTrc20Address: "TQn9Y2khEsLJW1ChVWFMSMeSTow5KaxnSE",
  btcAddress: "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",
  bankName: "Guaranty Trust Bank (GTBank)",
  bankAccountNumber: "0123456789",
  bankAccountName: "NexVPN Enterprise Ltd",
  minDepositNGN: 1000,
  demoTopupEnabled: false,
};

export const DEFAULT_CONTENT: SiteContent = {
  homeFeatures: [
    { title: "Instant Auto-Delivery", desc: "Get credentials in seconds 24/7", icon: "zap" },
    { title: "100% Zero-Logs", desc: "Military-grade 256-bit AES privacy", icon: "lock" },
    { title: "Ultra-Low Ping", desc: "Optimized for gaming & streaming", icon: "shield" },
    { title: "24/7 Live Support", desc: "Telegram & WhatsApp direct help", icon: "headphones" },
  ],
  howItWorks: [
    {
      title: "Choose Your Service",
      desc: "Browse our verified catalog and pick your required VPN account, proxy package, or texting app.",
    },
    {
      title: "Fast & Secure Payment",
      desc: "Pay seamlessly with your funded wallet or contact our admin directly via WhatsApp for instant processing.",
    },
    {
      title: "Instant Credentials & Connect",
      desc: "Receive your login credentials and setup guide instantly on-screen with our 1-hour replacement warranty.",
    },
  ],
  faqs: [
    {
      question: "How fast is the delivery after payment?",
      answer:
        "Delivery is instant and automated. As soon as your order is confirmed, your VPN login credentials, activation key, or proxy access will be delivered directly to your screen and order history 24/7.",
    },
    {
      question: "What does the 1-Hour Replacement Warranty cover?",
      answer:
        "All our verified accounts and VPN licenses come with a 1-hour replacement policy. If your credentials fail to log in on your first attempt, message our support within 1 hour for an instant replacement.",
    },
    {
      question: "Can I change the password or email of the account?",
      answer:
        "No. You must not attempt to change the password, email, or security settings of the provided account. Doing so will immediately terminate the warranty.",
    },
    {
      question: "Which devices are supported?",
      answer:
        "We offer packages for Android, iOS, Windows, Mac, and Linux. Check the device limit mentioned in the title of each product (e.g. 1 Phone device or 1 PC device).",
    },
    {
      question: "How can I contact customer support if I face any issue?",
      answer:
        "You can reach our active support desk directly via WhatsApp or join our official Telegram channel. Our support team is online 24/7 to assist you.",
    },
  ],
  aboutIntro:
    "NexVPN is an automated digital inventory provider delivering verified high-speed VPN licenses, private residential proxies, and aged digital assets with instant on-screen credentials.",
  aboutStats: [
    { value: "50+", label: "Global Server Nodes", icon: "server" },
    { value: "99.9%", label: "Uptime SLA", icon: "shield" },
    { value: "10k+", label: "Delivered Orders", icon: "users" },
    { value: "Instant", label: "24/7 Automated Dispatch", icon: "zap" },
  ],
  aboutServers: [
    { flag: "US", city: "New York, USA", ping: "18ms", load: "12%" },
    { flag: "SG", city: "Singapore Central", ping: "12ms", load: "18%" },
    { flag: "DE", city: "Frankfurt, Germany", ping: "22ms", load: "9%" },
    { flag: "GB", city: "London, UK", ping: "20ms", load: "15%" },
  ],
  aboutLocations: [
    { flag: "US", country: "United States", ping: "18ms" },
    { flag: "SG", country: "Singapore", ping: "12ms" },
    { flag: "DE", country: "Germany", ping: "22ms" },
    { flag: "GB", country: "United Kingdom", ping: "20ms" },
    { flag: "JP", country: "Japan", ping: "28ms" },
    { flag: "CA", country: "Canada", ping: "24ms" },
  ],
  aboutDos: [
    "Connect to the recommended VPN country (e.g. USA or Japan) before opening accounts.",
    "Test your login credentials immediately upon order delivery.",
    "Contact Telegram or WhatsApp support within 1 hour if you encounter any initial issue.",
  ],
  aboutDonts: [
    "Do NOT attempt to change the password, email, or security passkeys of the account.",
    "Do NOT share credentials across multiple unauthorized devices beyond the limit.",
    "Do NOT delay reporting login issues past the 1-hour replacement window.",
  ],
  footerAbout:
    "Legit and trusted automated platform to buy verified VPN accounts, dedicated server access, and private proxies with instant delivery.",
};

export const ICON_KEYS = [
  "zap",
  "lock",
  "shield",
  "headphones",
  "globe",
  "server",
  "wifi",
  "sparkles",
  "clock",
  "check",
  "wallet",
  "key",
  "users",
  "cart",
] as const;

export const BRAND_COLOR_OPTIONS = [
  { label: "Blue", value: "bg-blue-600 text-white" },
  { label: "Royal Blue", value: "bg-blue-700 text-white" },
  { label: "Dark Blue", value: "bg-blue-800 text-white" },
  { label: "Indigo", value: "bg-indigo-600 text-white" },
  { label: "Violet", value: "bg-violet-600 text-white" },
  { label: "Emerald", value: "bg-emerald-600 text-white" },
  { label: "Dark Emerald", value: "bg-emerald-700 text-white" },
  { label: "Green", value: "bg-green-700 text-white" },
  { label: "Cyan", value: "bg-cyan-700 text-white" },
  { label: "Red", value: "bg-red-600 text-white" },
  { label: "Rose", value: "bg-rose-600 text-white" },
  { label: "Orange", value: "bg-orange-600 text-white" },
  { label: "Amber", value: "bg-amber-600 text-white" },
  { label: "Black", value: "bg-black text-white" },
  { label: "Pink Gradient", value: "bg-gradient-to-r from-pink-500 to-amber-500 text-white" },
];
