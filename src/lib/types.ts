// Shared types used by both the server (API / database layer) and the client UI.
export type { Product } from "@/types/product";

export type UserRole = "customer" | "admin";
export type UserStatus = "active" | "banned";

/** The signed-in user as exposed to the browser (never contains secrets). */
export interface SessionUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  balanceNGN: number;
  createdAt: string;
}

export interface AdminUserRow extends SessionUser {
  status: UserStatus;
  ordersCount: number;
  totalSpentNGN: number;
  lastLoginAt: string | null;
}

export type LogoType = "icon" | "custom_image";
export type CurrencyCode = "USD" | "NGN";

export interface SiteSettings {
  siteName: string;
  siteTagline: string;
  logoSubtitle: string;
  logoType: LogoType;
  logoImageUrl: string;
  whatsappNumber: string;
  whatsappLink: string;
  telegramChannel: string;
  telegramGroup: string;
  supportEmail: string;
  announcementEnabled: boolean;
  announcementText: string;
  defaultCurrency: CurrencyCode;
  usdExchangeRate: number;
  warrantyDurationHours: number;
  warrantyPolicyText: string;
  usdtTrc20Address: string;
  btcAddress: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountName: string;
  minDepositNGN: number;
  demoTopupEnabled: boolean;
}

export type IconKey =
  | "zap"
  | "lock"
  | "shield"
  | "headphones"
  | "globe"
  | "server"
  | "wifi"
  | "sparkles"
  | "clock"
  | "check"
  | "wallet"
  | "key"
  | "users"
  | "cart";

export interface FeatureCard {
  title: string;
  desc: string;
  icon: IconKey;
}

export interface StepCard {
  title: string;
  desc: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface StatItem {
  value: string;
  label: string;
  icon: IconKey;
}

export interface ServerItem {
  flag: string;
  city: string;
  ping: string;
  load: string;
}

export interface LocationItem {
  flag: string;
  country: string;
  ping: string;
}

export interface SiteContent {
  homeFeatures: FeatureCard[];
  howItWorks: StepCard[];
  faqs: FaqItem[];
  aboutIntro: string;
  aboutStats: StatItem[];
  aboutServers: ServerItem[];
  aboutLocations: LocationItem[];
  aboutDos: string[];
  aboutDonts: string[];
  footerAbout: string;
}

export interface HeroStat {
  value: string;
  label: string;
}

export interface HeroSlide {
  id: number;
  badgeText: string;
  badgeIcon: IconKey;
  title: string;
  highlightText: string;
  description: string;
  primaryBtnText: string;
  primaryBtnHref: string;
  secondaryBtnText: string;
  secondaryBtnHref: string;
  imageUrl: string;
  stats: HeroStat[];
  isActive: boolean;
  sortOrder: number;
}

export interface Category {
  id: number;
  name: string;
  sortOrder: number;
  productCount: number;
}

/** Everything the public site needs on every page. */
export interface PublicSiteData {
  settings: SiteSettings;
  content: SiteContent;
  slides: HeroSlide[];
}

export type OrderStatus = "Delivered" | "Processing" | "Replaced" | "Refunded";

export interface Order {
  id: string;
  userId: number | null;
  customerEmail: string;
  customerContact: string;
  productId: string | null;
  productName: string;
  quantity: number;
  unitPriceNGN: number;
  totalNGN: number;
  totalUSD: number;
  paymentMethod: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  credentials: string[];
  replacedCredentials?: string[];
  /** Internal note, only visible in the admin panel. */
  adminNote: string;
  /** Account name of the buyer (null when the account was deleted). */
  customerName: string | null;
}

export type DepositMethod = "USDT (TRC-20)" | "Bitcoin (BTC)" | "Direct Bank Transfer";
export type DepositStatus = "Pending" | "Approved" | "Rejected";

export interface Deposit {
  id: string;
  userId: number | null;
  customerEmail: string;
  method: DepositMethod;
  amountNGN: number;
  amountUSD: number;
  txHash: string;
  status: DepositStatus;
  adminNote: string;
  createdAt: string;
  reviewedAt: string | null;
}

export type InquiryStatus = "Unread" | "In Review" | "Resolved";
export type InquirySource = "contact" | "support";

export interface Inquiry {
  id: string;
  userId: number | null;
  source: InquirySource;
  name: string;
  email: string;
  handle: string;
  orderId: string;
  subject: string;
  message: string;
  status: InquiryStatus;
  adminReply: string;
  repliedAt: string | null;
  createdAt: string;
}

export interface StockItem {
  id: number;
  content: string;
  createdAt: string;
}

export interface AdminOverview {
  totalRevenueNGN: number;
  revenueChangePct: number | null;
  completedOrders: number;
  activeProducts: number;
  categoriesCount: number;
  inquiriesTotal: number;
  inquiriesUnread: number;
  pendingDeposits: number;
  customersCount: number;
  recentOrders: Order[];
  recentInquiries: Inquiry[];
  lowStock: { id: string; name: string; stock: number; category: string }[];
}

export interface OrderStats {
  total: number;
  delivered: number;
  replaced: number;
  refunded: number;
  volumeNGN: number;
}
