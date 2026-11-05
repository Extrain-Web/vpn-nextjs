"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Wifi,
  Server,
  CheckCircle2,
} from "lucide-react";
import { useSite } from "@/context/site-context";
import { SiteIcon } from "@/components/site-icons";
import { isOptimizableImage } from "@/lib/format";
import type { HeroSlide } from "@/lib/types";

const STAT_ICONS = [CheckCircle2, Wifi, Server];

export default function HeroSlider({ slidesOverride }: { slidesOverride?: HeroSlide[] }) {
  const { slides } = useSite();
  const slideList = (slidesOverride ?? slides).filter((s) => s.isActive);
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const count = slideList.length;
  const safeIndex = count ? current % count : 0;

  const nextSlide = useCallback(() => {
    if (count) setCurrent((prev) => (prev + 1) % count);
  }, [count]);

  const prevSlide = useCallback(() => {
    if (count) setCurrent((prev) => (prev - 1 + count) % count);
  }, [count]);

  // Auto-play timer (5 seconds)
  useEffect(() => {
    if (isPaused || count < 2) return;
    const timer = setInterval(() => {
      nextSlide();
    }, 5000);
    return () => clearInterval(timer);
  }, [isPaused, nextSlide, count]);

  if (!count) return null;

  const activeSlide = slideList[safeIndex];

  return (
    <div
      className="relative w-full h-[500px] sm:h-[560px] lg:h-[600px] overflow-hidden bg-slate-900 select-none group"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* 1. BACKGROUND SLIDER WITH SMOOTH TRANSITION & SOFT OVERLAY */}
      <AnimatePresence initial={false} mode="wait">
        <motion.div
          key={activeSlide.id}
          initial={{ opacity: 0, scale: 1.03 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
          className="absolute inset-0 w-full h-full"
        >
          {/* High-res clean image */}
          <Image
            src={activeSlide.imageUrl}
            alt={activeSlide.title}
            fill
            loading="eager"
            fetchPriority={safeIndex === 0 ? "high" : "auto"}
            unoptimized={!isOptimizableImage(activeSlide.imageUrl)}
            className="object-cover object-center brightness-[0.92]"
            sizes="100vw"
          />

          {/* Clean modern overlay that is NOT too dark */}
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-950/50 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-slate-950/20" />
        </motion.div>
      </AnimatePresence>

      {/* 2. FOREGROUND CONTENT LAYER */}
      <div className="relative z-10 w-full h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-center">
        <div className="max-w-2xl sm:max-w-3xl space-y-4 sm:space-y-5">

          {/* BADGE PILL */}
          {activeSlide.badgeText && (
            <motion.div
              key={`badge-${activeSlide.id}`}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-600/30 border border-blue-400/40 backdrop-blur-md text-blue-200 text-xs sm:text-sm font-semibold shadow-sm"
            >
              <SiteIcon name={activeSlide.badgeIcon} className="w-4 h-4 text-cyan-300 animate-pulse" />
              <span>{activeSlide.badgeText}</span>
            </motion.div>
          )}

          {/* MAIN HEADLINE */}
          <motion.h1
            key={`title-${activeSlide.id}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.12] drop-shadow-md"
          >
            {activeSlide.title}{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-sky-300 to-blue-400">
              {activeSlide.highlightText}
            </span>
          </motion.h1>

          {/* SUBTITLE */}
          <motion.p
            key={`desc-${activeSlide.id}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="text-sm sm:text-base lg:text-lg text-slate-100 leading-relaxed max-w-2xl font-normal drop-shadow"
          >
            {activeSlide.description}
          </motion.p>

          {/* STATS CHIPS */}
          {activeSlide.stats.length > 0 && (
            <motion.div
              key={`stats-${activeSlide.id}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.35 }}
              className="flex flex-wrap items-center gap-2.5 sm:gap-4 pt-1"
            >
              {activeSlide.stats.map((st, idx) => {
                const StIcon = STAT_ICONS[idx % STAT_ICONS.length];
                return (
                  <div
                    key={idx}
                    className="flex items-center gap-2 bg-slate-900/60 hover:bg-slate-900/80 backdrop-blur-md border border-white/20 px-3.5 py-1.5 rounded-xl text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm"
                  >
                    <StIcon className="w-4 h-4 text-cyan-400" />
                    <span>
                      {st.label}: <strong className="text-white">{st.value}</strong>
                    </span>
                  </div>
                );
              })}
            </motion.div>
          )}

          {/* CALL TO ACTION BUTTONS */}
          <motion.div
            key={`cta-${activeSlide.id}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="flex flex-wrap items-center gap-3.5 pt-2"
          >
            {activeSlide.primaryBtnText && (
              <Link
                href={activeSlide.primaryBtnHref || "/products"}
                className="inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm sm:text-base shadow-lg shadow-blue-600/40 hover:shadow-xl transition-all active:scale-[0.98]"
              >
                <span>{activeSlide.primaryBtnText}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}

            {activeSlide.secondaryBtnText && (
              <Link
                href={activeSlide.secondaryBtnHref || "/about"}
                className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white backdrop-blur-md border border-white/25 font-semibold text-sm sm:text-base transition-all active:scale-[0.98]"
              >
                <span>{activeSlide.secondaryBtnText}</span>
              </Link>
            )}
          </motion.div>

        </div>
      </div>

      {count > 1 && (
        <>
          {/* 3. NAVIGATION ARROWS */}
          <button
            onClick={prevSlide}
            className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-slate-900/50 hover:bg-slate-900/90 text-white border border-white/20 backdrop-blur-md flex items-center justify-center transition-all opacity-80 hover:opacity-100 hover:scale-105 active:scale-95 shadow-lg"
            aria-label="Previous Slide"
          >
            <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          <button
            onClick={nextSlide}
            className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-slate-900/50 hover:bg-slate-900/90 text-white border border-white/20 backdrop-blur-md flex items-center justify-center transition-all opacity-80 hover:opacity-100 hover:scale-105 active:scale-95 shadow-lg"
            aria-label="Next Slide"
          >
            <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          {/* 4. PAGINATION INDICATORS */}
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-slate-950/40 backdrop-blur-md border border-white/10 px-3.5 py-1.5 rounded-full">
            {slideList.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => setCurrent(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  safeIndex === idx
                    ? "w-7 bg-blue-500 shadow-sm shadow-blue-400"
                    : "w-2 bg-white/40 hover:bg-white/70"
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
