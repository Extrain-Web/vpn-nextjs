"use client";

import React from "react";
import Link from "next/link";
import Footer from "@/components/footer";
import {
  ChevronRight,
  ArrowRight,
  Check,
  CircleCheck,
  CircleX,
  Globe2,
  Activity,
  Lock,
  Signal,
  MapPin,
} from "lucide-react";
import { useSite } from "@/context/site-context";
import { SiteIcon } from "@/components/site-icons";
import { flagToCode } from "@/lib/emoji";

function CountryCode({ value, className = "" }: { value: string; className?: string }) {
  const code = flagToCode(value);
  return (
    <span
      className={`inline-flex h-7 min-w-9 items-center justify-center rounded-md border border-slate-200 bg-slate-50 px-1.5 text-xs font-semibold tracking-wide text-slate-700 ${className}`}
    >
      {code || <MapPin className="h-3.5 w-3.5" />}
    </span>
  );
}

function loadPercent(load: string): number {
  const n = parseFloat(load);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0;
}

export default function AboutPage() {
  const { content, settings } = useSite();
  const warranty = `${settings.warrantyDurationHours}-hour`;

  const highlights = ["Instant 24/7 delivery", "Zero activity logs", `${settings.warrantyDurationHours}-hour replacement warranty`];

  return (
    <div className="w-full min-h-screen bg-slate-50 flex flex-col justify-between">
      <div>
        {/* 1. HERO */}
        <section className="w-full bg-white border-b border-slate-200">
          <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-20 py-10 sm:py-16">
            <nav className="flex items-center gap-1.5 text-sm text-slate-500">
              <Link href="/" className="hover:text-slate-900 transition-colors">
                Home
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              <span className="font-medium text-slate-900">About</span>
            </nav>

            <div className="mt-8 grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
              {/* Copy */}
              <div className="lg:col-span-7">
                <p className="text-sm font-semibold text-blue-600">About {settings.siteName}</p>
                <h1 className="mt-2 text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1]">
                  Fast, private and <span className="text-blue-600">unrestricted access</span> for everyone
                </h1>
                <p className="mt-5 max-w-2xl text-base sm:text-lg leading-relaxed text-slate-600">{content.aboutIntro}</p>

                <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
                  {highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2 text-sm font-medium text-slate-700">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                        <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      </span>
                      {h}
                    </li>
                  ))}
                </ul>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link
                    href="/products"
                    className="inline-flex h-11 items-center gap-2 rounded-md bg-blue-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                  >
                    Browse inventory
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/contact"
                    className="inline-flex h-11 items-center rounded-md border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                  >
                    Contact support
                  </Link>
                </div>
              </div>

              {/* Network card */}
              <div className="lg:col-span-5">
                <div className="rounded-lg border border-slate-200 bg-white shadow-[0_20px_50px_-30px_rgba(15,23,42,0.35)]">
                  <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                        <Activity className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">Network status</p>
                        <p className="text-xs text-slate-500">Low-latency server cluster</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Operational
                    </span>
                  </div>

                  <ul className="divide-y divide-slate-100">
                    {content.aboutServers.map((srv, idx) => (
                      <li key={idx} className="flex items-center gap-3 px-5 py-3.5">
                        <CountryCode value={srv.flag} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-medium text-slate-800">{srv.city}</span>
                            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold tabular-nums text-emerald-700">
                              <Signal className="h-3.5 w-3.5" />
                              {srv.ping}
                            </span>
                          </div>
                          {srv.load && (
                            <div className="mt-2 flex items-center gap-2">
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                                <div className="h-full rounded-full bg-blue-500" style={{ width: `${loadPercent(srv.load)}%` }} />
                              </div>
                              <span className="w-16 shrink-0 text-right text-[11px] tabular-nums text-slate-500">Load {srv.load}</span>
                            </div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>

                  <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-slate-400" />
                      256-bit AES encryption
                    </span>
                    <span>Updated continuously</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. STATS */}
        {content.aboutStats.length > 0 && (
          <section className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-20 py-10 sm:py-14">
            <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 lg:grid-cols-4">
              {content.aboutStats.map((st, idx) => (
                <div key={idx} className="bg-white p-6 sm:p-8">
                  <dt className="flex items-center gap-2 text-sm font-medium text-slate-500">
                    <SiteIcon name={st.icon} className="h-4 w-4 text-blue-600" />
                    {st.label}
                  </dt>
                  <dd className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">{st.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* 3. LOCATIONS */}
        {content.aboutLocations.length > 0 && (
          <section className="w-full bg-white border-y border-slate-200">
            <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-20 py-14 sm:py-20">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="max-w-2xl">
                  <p className="text-sm font-semibold text-blue-600">Global reach</p>
                  <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Server locations</h2>
                  <p className="mt-2 text-sm sm:text-base text-slate-500">Connect through our best-performing regions.</p>
                </div>
                <span className="inline-flex items-center gap-2 self-start rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-700 sm:self-auto">
                  <Globe2 className="h-4 w-4 text-slate-500" />
                  {content.aboutLocations.length} regions
                </span>
              </div>

              <ul className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
                {content.aboutLocations.map((loc, idx) => (
                  <li key={idx} className="flex items-center gap-3 rounded-lg border border-slate-200 p-4">
                    <CountryCode value={loc.flag} className="h-9 min-w-11 text-sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{loc.country}</p>
                      {loc.ping && (
                        <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium tabular-nums text-emerald-700">
                          <Signal className="h-3.5 w-3.5" />
                          {loc.ping} avg. ping
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* 4. RULES */}
        <section className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-20 py-14 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-blue-600">Warranty & safety</p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Account usage best practices</h2>
            <p className="mt-2 text-sm sm:text-base text-slate-500">
              Simple rules that keep your account working and your {warranty} replacement warranty valid.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <CircleCheck className="h-5 w-5 text-emerald-600" />
                Do this
              </h3>
              <ul className="mt-4 space-y-3">
                {content.aboutDos.map((text, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm leading-relaxed text-slate-600">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" strokeWidth={2.5} />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <CircleX className="h-5 w-5 text-rose-600" />
                Don&apos;t do this
              </h3>
              <ul className="mt-4 space-y-3">
                {content.aboutDonts.map((text, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm leading-relaxed text-slate-600">
                    <CircleX className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 5. CTA */}
        <section className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-20 pb-16 sm:pb-20">
          <div className="flex flex-col gap-6 rounded-lg bg-slate-900 p-8 sm:p-10 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Ready to secure your connection?</h2>
              <p className="mt-2 text-sm sm:text-base text-slate-300">
                Browse verified NordVPN, ExpressVPN and private proxy stock — delivered instantly.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/products"
                className="inline-flex h-11 items-center gap-2 rounded-md bg-white px-5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100"
              >
                Go to store
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex h-11 items-center rounded-md border border-white/20 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Talk to support
              </Link>
            </div>
          </div>
        </section>
      </div>

      <Footer />
    </div>
  );
}
