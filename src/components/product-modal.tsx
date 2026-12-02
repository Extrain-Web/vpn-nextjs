"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCurrency } from "@/context/currency-context";
import { useAuth } from "@/context/auth-context";
import { useSite } from "@/context/site-context";
import { api, ApiError, errorMessage } from "@/lib/api-client";
import { whatsappHref } from "@/lib/format";
import { Product } from "@/types/product";
import type { Order } from "@/lib/types";
import {
  X,
  AlertCircle,
  Minus,
  Plus,
  MessageCircle,
  Wallet,
  CheckCircle2,
  Copy,
  Clock,
  Key,
  ArrowRight,
  Zap,
} from "lucide-react";

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  /** Called after a successful purchase so the catalog can refresh its stock numbers. */
  onPurchased?: () => void;
}

export default function ProductModal({ product, onClose, onPurchased }: ProductModalProps) {
  if (!product) return null;
  // Keyed by product so every product opens with a fresh checkout state.
  return <ProductModalBody key={product.id} product={product} onClose={onClose} onPurchased={onPurchased} />;
}

function ProductModalBody({
  product,
  onClose,
  onPurchased,
}: {
  product: Product;
  onClose: () => void;
  onPurchased?: () => void;
}) {
  const { formatPrice, formatSecondary } = useCurrency();
  const { user, setBalance } = useAuth();
  const { settings } = useSite();
  const router = useRouter();
  const pathname = usePathname();

  const [quantity, setQuantity] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [purchaseSuccess, setPurchaseSuccess] = useState(false);
  const [insufficientBalance, setInsufficientBalance] = useState(false);
  const [userBalance, setUserBalance] = useState<number>(user?.balanceNGN ?? 0);
  const [deliveredOrder, setDeliveredOrder] = useState<Order | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const warrantyHours = settings.warrantyDurationHours;

  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isProcessing) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, isProcessing]);

  const maxQty = Math.max(1, product.stock);

  const handleDecrease = () => {
    if (quantity > 1) setQuantity(quantity - 1);
  };

  const handleIncrease = () => {
    if (quantity < product.stock) setQuantity(quantity + 1);
  };

  const totalPriceNGN = product.priceNGN * quantity;
  const totalPriceUSD = (product.priceUSD * quantity).toFixed(2);

  // WhatsApp order direct message link
  const whatsappUrl = whatsappHref(
    settings.whatsappNumber,
    `Hello! I want to order from ${settings.siteName} Store:\n\nProduct: ${product.name}\nQuantity: ${quantity}\nTotal Amount: ₦${totalPriceNGN.toLocaleString()} ($${totalPriceUSD})\n\nPlease provide payment details and delivery.`
  );

  // Instant Wallet Checkout (server verifies balance & stock, then delivers credentials)
  const handleWalletPurchase = async () => {
    setErrorText(null);
    setInsufficientBalance(false);

    if (!user) {
      onClose();
      router.push(`/login?next=${encodeURIComponent(pathname || "/products")}`);
      return;
    }

    setIsProcessing(true);
    try {
      const res = await api<{ order: Order; balanceNGN: number }>("/api/account/orders", {
        body: { productId: product.id, quantity },
      });
      setDeliveredOrder(res.order);
      setBalance(res.balanceNGN);
      setPurchaseSuccess(true);
      onPurchased?.();
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        setUserBalance(Number(err.data.balanceNGN ?? 0));
        setInsufficientBalance(true);
      } else if (err instanceof ApiError && err.status === 401) {
        onClose();
        router.push(`/login?next=${encodeURIComponent(pathname || "/products")}`);
      } else {
        setErrorText(errorMessage(err));
        if (err instanceof ApiError && err.status === 409) onPurchased?.();
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={() => !isProcessing && onClose()}
    >

      {/* MODAL CARD */}
      <div
        className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >

        {/* ============================================================ */}
        {/* CASE 1: INSTANT DELIVERY CONFIRMATION SCREEN (SUCCESS)        */}
        {/* ============================================================ */}
        {purchaseSuccess && deliveredOrder ? (
          <div className="p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto">

            {/* SUCCESS BANNER */}
            <div className="text-center space-y-2">
              <div className="w-14 h-14 bg-emerald-100 border border-emerald-200 rounded-full flex items-center justify-center text-emerald-600 mx-auto shadow-sm">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full border border-emerald-200">
                <Zap className="w-3.5 h-3.5 inline-block align-[-2px] mr-1" />Instant Auto Delivery
              </span>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                Order Successful!
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Payment verified. Order <span className="font-mono font-bold text-blue-600">{deliveredOrder.id}</span> has been fulfilled automatically.
              </p>
            </div>

            {/* DELIVERED CREDENTIALS BOX */}
            <div className="bg-slate-900 rounded-2xl p-5 text-white space-y-3 shadow-lg">
              <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2.5 gap-3">
                <div className="flex items-center gap-2 text-blue-400 font-bold uppercase tracking-wider shrink-0">
                  <Key className="w-4 h-4" />
                  <span>Delivered Login Credentials ({deliveredOrder.credentials.length})</span>
                </div>
                <span className="text-slate-400 font-mono text-[11px] truncate">
                  {deliveredOrder.productName}
                </span>
              </div>

              <div className="space-y-2">
                {deliveredOrder.credentials.map((cred: string, idx: number) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-3 p-3 bg-slate-800/90 rounded-xl border border-slate-700/80 font-mono text-xs sm:text-sm"
                  >
                    <span className="text-emerald-400 select-all truncate">{cred}</span>
                    <button
                      onClick={() => handleCopy(cred, `cred-${idx}`)}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-sans font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    >
                      {copiedKey === `cred-${idx}` ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* WARRANTY WARNING CALLOUT */}
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
              <div className="flex items-center gap-2 font-bold uppercase tracking-wide text-amber-800">
                <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{warrantyHours}-Hour Replacement Guarantee Active</span>
              </div>
              <p className="leading-relaxed">
                Please test your credentials immediately. If any issue arises, contact support or request a replacement within {warrantyHours * 60} minutes with your Order ID.
              </p>
            </div>

            {/* ACTION BUTTONS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <Link
                href="/dashboard/orders"
                onClick={onClose}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md transition-colors"
              >
                <span>View in My Orders</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <button
                onClick={onClose}
                className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm transition-colors cursor-pointer"
              >
                Done / Close
              </button>
            </div>

          </div>
        ) : (
          /* ============================================================ */
          /* CASE 2: REGULAR PRODUCT DETAILS & CHECKOUT SCREEN            */
          /* ============================================================ */
          <>
            {/* HEADER */}
            <div className="p-6 bg-slate-50/90 border-b border-slate-200 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                {product.brandLogoUrl ? (
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center overflow-hidden border border-slate-200 bg-white p-1 shadow-xs shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={product.brandLogoUrl}
                      alt={product.brand || "Brand logo"}
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm ${product.brandColor} shadow-xs shrink-0`}>
                    {product.brandLogoText}
                  </div>
                )}
                <div>
                  <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
                    {product.categoryLabel}
                  </span>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                    {product.name}
                  </h2>
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-slate-200/80 hover:bg-slate-300 text-slate-600 hover:text-slate-900 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* BODY */}
            <div className="p-6 space-y-5 max-h-[60vh] sm:max-h-[65vh] overflow-y-auto">

              {/* INSUFFICIENT BALANCE ALERT */}
              {insufficientBalance && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-2 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between font-bold">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>Insufficient Wallet Balance</span>
                    </div>
                    <span className="font-mono">₦{userBalance.toLocaleString()} available</span>
                  </div>
                  <p>
                    You need <strong>₦{totalPriceNGN.toLocaleString()}</strong> to complete this purchase. Please deposit funds into your wallet to proceed.
                  </p>
                  <Link
                    href="/dashboard/wallet"
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 font-bold text-rose-700 hover:underline pt-1"
                  >
                    <span>Go to Wallet & Fund Account</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}

              {/* GENERIC ERROR (e.g. stock changed) */}
              {errorText && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2 animate-in fade-in duration-150">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{errorText}</span>
                </div>
              )}

              {/* STOCK & PRICING OVERVIEW */}
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-center">
                <div>
                  <div className="text-xs text-slate-500 font-medium">Availability</div>
                  {product.stock > 0 ? (
                    <div className="text-sm sm:text-base font-bold text-emerald-600 flex items-center justify-center gap-1.5 mt-0.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span>{product.stock} qty. in stock</span>
                    </div>
                  ) : (
                    <div className="text-sm sm:text-base font-bold text-rose-600 flex items-center justify-center gap-1.5 mt-0.5">
                      <span className="w-2 h-2 rounded-full bg-rose-500" />
                      <span>Out of stock</span>
                    </div>
                  )}
                </div>
                <div className="border-l border-slate-200">
                  <div className="text-xs text-slate-500 font-medium">Per Quantity</div>
                  <div className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">
                    {formatPrice(product.priceNGN, product.priceUSD)}
                    <span className="text-xs text-slate-500 font-normal ml-1">
                      {formatSecondary(product.priceNGN, product.priceUSD)}
                    </span>
                  </div>
                </div>
              </div>

              {/* DESCRIPTION */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Product Details & Instructions
                </h4>
                <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-100 whitespace-pre-line">
                  {product.description}
                </p>
              </div>

              {/* RULES & WARRANTY */}
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-300/60 space-y-2">
                <div className="flex items-center gap-2 text-amber-950 font-bold text-xs uppercase tracking-wide">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Important Usage Rules & Warranty</span>
                </div>
                <ul className="text-xs text-amber-950/90 space-y-1.5 pl-5 list-disc">
                  {product.rules.map((rule, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {rule}
                    </li>
                  ))}
                  <li className="font-semibold text-amber-900">
                    Strict {warrantyHours}-Hour Replacement Warranty from instant time of purchase.
                  </li>
                </ul>
              </div>

              {/* QUANTITY SELECTOR & PRICING CALCULATION */}
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200">
                <div>
                  <div className="text-xs text-slate-500 font-medium">Quantity</div>
                  <div className="flex items-center gap-3 mt-1.5">
                    <button
                      onClick={handleDecrease}
                      disabled={quantity <= 1}
                      className="w-8 h-8 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center font-bold disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-base font-bold text-slate-900 min-w-6 text-center">
                      {quantity}
                    </span>
                    <button
                      onClick={handleIncrease}
                      disabled={quantity >= maxQty || product.stock <= 0}
                      className="w-8 h-8 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center font-bold disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs text-slate-500 font-medium">Total Price</div>
                  <div className="text-xl sm:text-2xl font-black text-slate-900">
                    {formatPrice(totalPriceNGN, parseFloat(totalPriceUSD))}
                    <span className="text-xs text-slate-500 font-normal ml-1.5">
                      {formatSecondary(totalPriceNGN, parseFloat(totalPriceUSD))}
                    </span>
                  </div>
                </div>
              </div>

            </div>

            {/* FOOTER ACTIONS */}
            <div className="p-5 bg-slate-50 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-sm transition-all"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Order via WhatsApp</span>
              </a>

              <button
                onClick={handleWalletPurchase}
                disabled={isProcessing || product.stock <= 0}
                className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Wallet className="w-4 h-4" />
                <span>
                  {isProcessing
                    ? "Processing..."
                    : user
                      ? "Pay with Wallet Balance"
                      : "Login to Pay with Wallet"}
                </span>
              </button>
            </div>
          </>
        )}

      </div>
    </div>
  );
}
