import type { ObjectId, WithId } from "mongodb";
import type { Product } from "@/types/product";
import type { Deposit, Order, SupportTicket } from "@/types/store";
import { timeAgo } from "./http";

/* eslint-disable @typescript-eslint/no-explicit-any */

const iso = (d: Date | undefined) => (d ? new Date(d).toISOString() : "");
const idStr = (v: ObjectId | null | undefined) => (v ? v.toHexString() : "");

export function toProduct(doc: any): Product {
  return {
    id: doc.id,
    name: doc.name,
    category: doc.category,
    categoryLabel: doc.categoryLabel || doc.category,
    brand: doc.brand,
    brandLogoText: doc.brandLogoText,
    brandColor: doc.brandColor,
    stock: doc.stock ?? 0,
    priceNGN: doc.priceNGN ?? 0,
    priceUSD: doc.priceUSD ?? 0,
    rules: Array.isArray(doc.rules) ? doc.rules : [],
    description: doc.description || "",
    isPopular: !!doc.isPopular,
  };
}

export function toOrder(doc: WithId<any>): Order {
  return {
    id: doc.id,
    userId: idStr(doc.userId),
    customerEmail: doc.customerEmail,
    customerContact: doc.customerContact || "",
    productId: doc.productId,
    productName: doc.productName,
    quantity: doc.quantity,
    totalNGN: doc.totalNGN,
    totalUSD: doc.totalUSD,
    paymentMethod: doc.paymentMethod,
    status: doc.status,
    credentials: doc.credentials || [],
    createdAt: iso(doc.createdAt),
    timestamp: timeAgo(doc.createdAt),
  };
}

export function toDeposit(doc: WithId<any>): Deposit {
  return {
    id: doc.id,
    userId: idStr(doc.userId),
    customerEmail: doc.customerEmail,
    method: doc.method,
    amountNGN: doc.amountNGN,
    amountUSD: doc.amountUSD,
    txHash: doc.txHash,
    status: doc.status,
    createdAt: iso(doc.createdAt),
    timestamp: timeAgo(doc.createdAt),
  };
}

export function toTicket(doc: WithId<any>): SupportTicket {
  return {
    id: doc.id,
    userId: doc.userId ? idStr(doc.userId) : null,
    name: doc.name,
    email: doc.email,
    handle: doc.handle || "",
    orderId: doc.orderId || "N/A",
    subject: doc.subject,
    message: doc.message,
    status: doc.status,
    createdAt: iso(doc.createdAt),
    timestamp: timeAgo(doc.createdAt),
  };
}
