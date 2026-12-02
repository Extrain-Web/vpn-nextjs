"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Sliders,
  Image as ImageIcon,
  Save,
  CheckCircle2,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  ExternalLink,
  Plus,
  Trash2,
  AlertCircle,
  Lightbulb,
} from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { api, errorMessage } from "@/lib/api-client";
import { useSite } from "@/context/site-context";
import { isOptimizableImage } from "@/lib/format";
import { SITE_ICONS, SiteIcon } from "@/components/site-icons";
import ImageUploadButton from "@/components/admin/image-upload-button";
import type { HeroSlide, IconKey } from "@/lib/types";

const BADGE_ICON_CHOICES: IconKey[] = ["zap", "shield", "sparkles", "globe", "lock", "server", "wifi", "clock", "key", "wallet"];

function blankSlide(): HeroSlide {
  return {
    id: -Date.now(),
    badgeText: "New Offer",
    badgeIcon: "sparkles",
    title: "Your New Headline",
    highlightText: "Highlighted Words",
    description: "Write a short, compelling description for this banner slide.",
    primaryBtnText: "Explore Products",
    primaryBtnHref: "/products",
    secondaryBtnText: "Contact Support",
    secondaryBtnHref: "/contact",
    imageUrl: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1920&q=85",
    stats: [
      { value: "99.9%", label: "Uptime" },
      { value: "24/7", label: "Support" },
      { value: "", label: "" },
    ],
    isActive: true,
    sortOrder: 999,
  };
}

/** Always edit exactly three stat chip rows in the form. */
function withThreeStats(s: HeroSlide): HeroSlide {
  const stats = [...s.stats];
  while (stats.length < 3) stats.push({ value: "", label: "" });
  return { ...s, stats: stats.slice(0, 3) };
}

export default function AdminHeroCMSPage() {
  const { refreshSite } = useSite();
  const { data, setData, loading, error } = useApi<{ slides: HeroSlide[] }>("/api/admin/slides");
  const slides = (data?.slides ?? []).map(withThreeStats);
  const [selectedSlideId, setSelectedSlideId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const currentIndex = Math.max(0, slides.findIndex((s) => s.id === selectedSlideId));
  const currentSlide = slides[currentIndex];
  const slideNumber = currentIndex + 1;
  const isNew = currentSlide ? currentSlide.id < 0 : false;

  const flash = (kind: "ok" | "error", text: string) => {
    setFeedback({ kind, text });
    setTimeout(() => setFeedback(null), 3500);
  };

  const setSlides = (next: HeroSlide[]) => setData({ slides: next });

  const updateCurrentSlide = (field: keyof HeroSlide, value: unknown) => {
    if (!currentSlide) return;
    setSlides(slides.map((s) => (s.id === currentSlide.id ? { ...s, [field]: value } : s)));
  };

  const updateStat = (idx: number, key: "value" | "label", value: string) => {
    if (!currentSlide) return;
    const stats = currentSlide.stats.map((st, i) => (i === idx ? { ...st, [key]: value } : st));
    updateCurrentSlide("stats", stats);
  };

  const handleAdd = () => {
    const draft = blankSlide();
    setSlides([...slides, draft]);
    setSelectedSlideId(draft.id);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSlide) return;
    setSaving(true);
    const payload = { ...currentSlide, stats: currentSlide.stats.filter((s) => s.value || s.label) };
    try {
      const res = isNew
        ? await api<{ slide: HeroSlide }>("/api/admin/slides", { body: payload })
        : await api<{ slide: HeroSlide }>(`/api/admin/slides/${currentSlide.id}`, { method: "PATCH", body: payload });
      setSlides(slides.map((s) => (s.id === currentSlide.id ? withThreeStats(res.slide) : s)));
      setSelectedSlideId(res.slide.id);
      await refreshSite();
      flash("ok", `Slide #${slideNumber} ${isNew ? "created" : "updated"} successfully! Changes are live on the homepage.`);
    } catch (err) {
      flash("error", errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!currentSlide) return;
    if (!confirm(`Delete Slide #${slideNumber} ("${currentSlide.title}")? This cannot be undone.`)) return;
    try {
      if (!isNew) await api(`/api/admin/slides/${currentSlide.id}`, { method: "DELETE" });
      const remaining = slides.filter((s) => s.id !== currentSlide.id);
      setSlides(remaining);
      setSelectedSlideId(remaining[Math.max(0, currentIndex - 1)]?.id ?? null);
      await refreshSite();
      flash("ok", `Slide #${slideNumber} deleted.`);
    } catch (err) {
      flash("error", errorMessage(err));
    }
  };

  const handleMove = async (dir: -1 | 1) => {
    const target = currentIndex + dir;
    if (!currentSlide || target < 0 || target >= slides.length) return;
    const next = [...slides];
    [next[currentIndex], next[target]] = [next[target], next[currentIndex]];
    setSlides(next);
    const ids = next.filter((s) => s.id > 0).map((s) => s.id);
    try {
      await api("/api/admin/slides", { method: "PUT", body: { ids } });
      await refreshSite();
    } catch (err) {
      flash("error", errorMessage(err));
    }
  };

  return (
    <div className="space-y-6 w-full pb-10">

      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-blue-600 uppercase tracking-wider">
            <Sliders className="w-4 h-4" />
            <span>Visual Hero Customizer</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-0.5">
            Hero Banner & Slider CMS
          </h1>
          <p className="text-sm text-slate-500">
            Add, edit, reorder, hide or delete homepage slides — background images, headlines, badges, and button links.
          </p>
        </div>

        <Link
          href="/"
          target="_blank"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm shadow-xs transition-colors self-start sm:self-auto"
        >
          <ExternalLink className="w-4 h-4" />
          <span>View Live Site</span>
        </Link>
      </div>

      {/* SLIDE SELECTOR TABS */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-white border border-slate-200 rounded-xl w-fit shadow-2xs">
        {slides.map((s, idx) => (
          <button
            key={s.id}
            onClick={() => setSelectedSlideId(s.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all inline-flex items-center gap-1.5 ${
              currentSlide?.id === s.id
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            {!s.isActive && <EyeOff className="w-3.5 h-3.5 opacity-70" />}
            <span>Slide #{idx + 1}</span>
            {s.id < 0 && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" title="Not saved yet" />}
          </button>
        ))}
        <button
          onClick={handleAdd}
          className="px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all inline-flex items-center gap-1.5 text-emerald-700 hover:bg-emerald-50"
        >
          <Plus className="w-4 h-4" />
          <span>Add Slide</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between text-sm font-bold animate-in fade-in duration-150 ${
            feedback.kind === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.kind === "ok" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600" />
            )}
            <span>{feedback.text}</span>
          </div>
          <span className="text-xs font-semibold">{feedback.kind === "ok" ? "Live" : "Error"}</span>
        </div>
      )}

      {error && <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold">{error}</div>}

      {loading && !data && (
        <div className="p-10 bg-white rounded-2xl border border-slate-200 text-center text-sm text-slate-400">Loading slides...</div>
      )}

      {data && !currentSlide && (
        <div className="p-10 bg-white rounded-2xl border border-slate-200 text-center space-y-3">
          <ImageIcon className="w-8 h-8 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">No banner slides yet</h3>
          <p className="text-xs text-slate-500">The homepage hero is hidden until you add at least one active slide.</p>
          <button
            onClick={handleAdd}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Slide</span>
          </button>
        </div>
      )}

      {/* 2-COLUMN GRID: EDIT FORM ON LEFT + LIVE PREVIEW ON RIGHT */}
      {currentSlide && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">

          {/* EDIT FORM (LEFT 7 COLS) */}
          <form
            onSubmit={handleSave}
            className="lg:col-span-7 bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Editing Content for Slide #{slideNumber}
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleMove(-1)}
                  disabled={currentIndex === 0}
                  className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 disabled:opacity-40 transition-colors"
                  title="Move earlier"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMove(1)}
                  disabled={currentIndex === slides.length - 1}
                  className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 disabled:opacity-40 transition-colors"
                  title="Move later"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
                <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={currentSlide.isActive}
                    onChange={(e) => updateCurrentSlide("isActive", e.target.checked)}
                    className="w-4 h-4 accent-blue-600"
                  />
                  <span>{currentSlide.isActive ? "Visible" : "Hidden"}</span>
                </label>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="p-2 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 transition-colors"
                  title="Delete slide"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 1. BACKGROUND IMAGE URL */}
            <div className="space-y-1.5">
              <label className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Background Image *</span>
                <span className="text-[11px] text-slate-400 font-normal">Upload a file or paste a direct image link</span>
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <ImageIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={currentSlide.imageUrl}
                    onChange={(e) => updateCurrentSlide("imageUrl", e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none transition-all font-mono"
                  />
                </div>
                <ImageUploadButton
                  onUploaded={(url) => updateCurrentSlide("imageUrl", url)}
                  onError={(msg) => flash("error", msg)}
                />
              </div>
            </div>

            {/* 2. BADGE TEXT */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700">
                  Badge Tagline *
                </label>
                <input
                  type="text"
                  required
                  value={currentSlide.badgeText}
                  onChange={(e) => updateCurrentSlide("badgeText", e.target.value)}
                  placeholder="e.g. Ultra-Fast 10 Gbps Bandwidth"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">Badge Icon</label>
                <select
                  value={currentSlide.badgeIcon}
                  onChange={(e) => updateCurrentSlide("badgeIcon", e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 focus:border-blue-500 rounded-xl text-xs sm:text-sm font-bold text-slate-800 focus:outline-none"
                >
                  {BADGE_ICON_CHOICES.map((k) => (
                    <option key={k} value={k}>
                      {SITE_ICONS[k].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 3. HEADLINE & HIGHLIGHT TEXT */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Headline (White Text) *
                </label>
                <input
                  type="text"
                  required
                  value={currentSlide.title}
                  onChange={(e) => updateCurrentSlide("title", e.target.value)}
                  placeholder="e.g. High Speed Dedicated"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Highlight Text (colored) *
                </label>
                <input
                  type="text"
                  required
                  value={currentSlide.highlightText}
                  onChange={(e) => updateCurrentSlide("highlightText", e.target.value)}
                  placeholder="e.g. VPN Servers & Proxies"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none transition-all font-semibold text-blue-600"
                />
              </div>
            </div>

            {/* 4. DESCRIPTION */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Slide Subtitle / Description *
              </label>
              <textarea
                required
                rows={3}
                value={currentSlide.description}
                onChange={(e) => updateCurrentSlide("description", e.target.value)}
                placeholder="Enter compelling description for buyers..."
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none transition-all leading-relaxed"
              />
            </div>

            {/* 5. CALL TO ACTION BUTTONS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Primary Button Label
                </label>
                <input
                  type="text"
                  value={currentSlide.primaryBtnText}
                  onChange={(e) => updateCurrentSlide("primaryBtnText", e.target.value)}
                  placeholder="Explore Products"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Primary Button Link
                </label>
                <input
                  type="text"
                  value={currentSlide.primaryBtnHref}
                  onChange={(e) => updateCurrentSlide("primaryBtnHref", e.target.value)}
                  placeholder="/products"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none transition-all font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Secondary Button Label
                </label>
                <input
                  type="text"
                  value={currentSlide.secondaryBtnText}
                  onChange={(e) => updateCurrentSlide("secondaryBtnText", e.target.value)}
                  placeholder="View Locations"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Secondary Button Link
                </label>
                <input
                  type="text"
                  value={currentSlide.secondaryBtnHref}
                  onChange={(e) => updateCurrentSlide("secondaryBtnHref", e.target.value)}
                  placeholder="/about"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none transition-all font-mono"
                />
              </div>
            </div>

            {/* 6. STATS CHIPS CONFIG */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
              {currentSlide.stats.map((st, idx) => (
                <div key={idx} className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Stat Chip {idx + 1} (Value: Label)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={st.value}
                      onChange={(e) => updateStat(idx, "value", e.target.value)}
                      placeholder="99.9%"
                      className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                    />
                    <input
                      type="text"
                      value={st.label}
                      onChange={(e) => updateStat(idx, "label", e.target.value)}
                      placeholder="Uptime"
                      className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* SUBMIT BUTTON */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md shadow-blue-500/25 active:scale-95 transition-all disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? "Saving..." : isNew ? `Create Slide #${slideNumber}` : `Save Slide #${slideNumber} Changes`}</span>
              </button>
              <span className="text-xs text-slate-400 inline-flex items-center gap-1">Instantly previewed on the right <ArrowRight className="w-3.5 h-3.5 inline-block align-[-2px]" /></span>
            </div>
          </form>

          {/* LIVE VISUAL PREVIEW CARD (RIGHT 5 COLS) */}
          <div className="lg:col-span-5 space-y-4 sticky top-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                <Eye className="w-4 h-4 text-blue-600" />
                <span>Real-Time Visitor Preview</span>
              </div>
              <span className="text-[11px] text-slate-400">Scale: 100% Responsive</span>
            </div>

            {/* MINIATURE HERO BANNER PREVIEW */}
            <div className="relative w-full h-[380px] rounded-3xl overflow-hidden bg-slate-900 border border-slate-800 shadow-xl flex flex-col justify-center p-6 text-white select-none">
              {/* Background Image Preview */}
              <div className="absolute inset-0">
                {currentSlide.imageUrl && (
                  <Image
                    src={currentSlide.imageUrl}
                    alt="Preview"
                    fill
                    sizes="480px"
                    unoptimized={!isOptimizableImage(currentSlide.imageUrl)}
                    className="object-cover brightness-[0.85]"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-950/50 to-transparent" />
              </div>

              {/* Foreground Content */}
              <div className="relative z-10 space-y-3">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/30 border border-blue-400/30 text-blue-200 text-[10px] font-bold">
                  <SiteIcon name={currentSlide.badgeIcon} className="w-3 h-3 text-cyan-300" />
                  <span>{currentSlide.badgeText}</span>
                </div>

                <h2 className="text-xl sm:text-2xl font-black text-white leading-tight">
                  {currentSlide.title}{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-blue-400">
                    {currentSlide.highlightText}
                  </span>
                </h2>

                <p className="text-xs text-slate-200 line-clamp-3 leading-relaxed">
                  {currentSlide.description}
                </p>

                {/* Chips */}
                <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px]">
                  {currentSlide.stats
                    .filter((st) => st.value || st.label)
                    .map((st, idx) => (
                      <span key={idx} className="bg-slate-900/60 px-2 py-1 rounded-md border border-white/20 font-bold">
                        {st.label}: {st.value}
                      </span>
                    ))}
                </div>

                {/* Buttons */}
                <div className="pt-2 flex items-center gap-2">
                  {currentSlide.primaryBtnText && (
                    <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white font-bold text-xs shadow-sm">
                      <span>{currentSlide.primaryBtnText}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  )}
                  {currentSlide.secondaryBtnText && (
                    <span className="inline-flex items-center px-3 py-2 rounded-lg bg-white/15 border border-white/25 text-white font-semibold text-xs">
                      {currentSlide.secondaryBtnText}
                    </span>
                  )}
                </div>
              </div>

              {/* Live Badge */}
              <div className="absolute top-3 right-3 z-10">
                <span
                  className={`px-2 py-0.5 rounded-full text-white text-[9px] font-bold ${
                    currentSlide.isActive ? "bg-emerald-500/80" : "bg-slate-500/80"
                  }`}
                >
                  {currentSlide.isActive ? "Live Preview" : "Hidden from site"}
                </span>
              </div>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 text-xs text-slate-500 leading-relaxed">
              <Lightbulb className="w-4 h-4 text-amber-500 inline-block align-[-3px] mr-1" /><strong>Admin Note:</strong> Slides are saved in the store database and shown on the homepage in the order of the tabs above. Hidden slides stay saved but are not shown to visitors. Uploaded images are stored locally in the <code>data/uploads</code> folder.
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
