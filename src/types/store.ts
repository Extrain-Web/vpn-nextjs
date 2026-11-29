// Shared types used by both API routes and client pages.

export type UserRole = "admin" | "customer";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  walletNGN: number;
  createdAt: string;
}

export type OrderStatus = "Delivered" | "Processing" | "Replaced" | "Refunded";
export type PaymentMethod = "Wallet" | "WhatsApp" | "USDT";

export interface Order {
  id: string;
  userId: string;
  customerEmail: string;
  customerContact: string;
  productId: string;
  productName: string;
  quantity: number;
  totalNGN: number;
  totalUSD: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  credentials: string[];
  createdAt: string;
  timestamp: string; // human readable, e.g. "5 minutes ago"
}

export type DepositMethod = "USDT (TRC-20)" | "Bitcoin (BTC)" | "Direct Bank Transfer";
export type DepositStatus = "Pending" | "Approved" | "Rejected";

export interface Deposit {
  id: string;
  userId: string;
  customerEmail: string;
  method: DepositMethod;
  amountNGN: number;
  amountUSD: number;
  txHash: string;
  status: DepositStatus;
  createdAt: string;
  timestamp: string;
}

export type TicketStatus = "Unread" | "In Review" | "Resolved";

export interface SupportTicket {
  id: string;
  userId: string | null;
  name: string;
  email: string;
  handle: string;
  orderId: string;
  subject: string;
  message: string;
  status: TicketStatus;
  createdAt: string;
  timestamp: string;
}

export interface SiteSettings {
  siteName: string;
  siteTagline: string;
  logoType: "icon" | "custom_image";
  logoImageUrl: string;
  primaryColor: string;
  whatsappNumber: string;
  telegramChannel: string;
  telegramGroup: string;
  supportEmail: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementBg: string;
  defaultCurrency: "NGN" | "USD";
  usdExchangeRate: string;
  warrantyDurationHours: string;
  warrantyPolicyText: string;
  usdtTrc20Address: string;
  btcAddress: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountName: string;
}

export interface HeroSlide {
  id: number;
  badgeText: string;
  title: string;
  highlightText: string;
  description: string;
  primaryBtnText: string;
  primaryBtnHref: string;
  secondaryBtnText: string;
  secondaryBtnHref: string;
  imageUrl: string;
  stat1Value: string;
  stat1Label: string;
  stat2Value: string;
  stat2Label: string;
}
