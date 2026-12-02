"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  LayoutTemplate,
  Save,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  HelpCircle,
  LayoutGrid,
  ListOrdered,
  Info,
} from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useSite } from "@/context/site-context";
import { api, errorMessage } from "@/lib/api-client";
import { ICON_KEYS } from "@/lib/defaults";
import { SITE_ICONS } from "@/components/site-icons";
import type { SiteContent } from "@/lib/types";

type FieldType = "text" | "textarea" | "icon";
interface FieldDef {
  key: string;
  label: string;
  type?: FieldType;
  placeholder?: string;
  className?: string;
}

const inputCls =
  "w-full px-3.5 py-2 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none transition-all";

/** Generic editor for a list of small objects (add / remove / reorder / edit). */
function ListEditor<T extends Record<string, string>>({
  items,
  fields,
  onChange,
  newItem,
  max = 20,
  addLabel = "Add Item",
  itemLabel = "Item",
}: {
  items: T[];
  fields: FieldDef[];
  onChange: (next: T[]) => void;
  newItem: () => T;
  max?: number;
  addLabel?: string;
  itemLabel?: string;
}) {
  const update = (idx: number, key: string, value: string) =>
    onChange(items.map((it, i) => (i === idx ? ({ ...it, [key]: value } as T) : it)));
  const move = (idx: number, dir: -1 | 1) => {
    const t = idx + dir;
    if (t < 0 || t >= items.length) return;
    const next = [...items];
    [next[idx], next[t]] = [next[t], next[idx]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {items.map((it, idx) => (
        <div key={idx} className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {itemLabel} #{idx + 1}
            </span>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => move(idx, -1)} disabled={idx === 0} className="p-1.5 rounded-lg hover:bg-white text-slate-500 disabled:opacity-30" title="Move up">
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => move(idx, 1)} disabled={idx === items.length - 1} className="p-1.5 rounded-lg hover:bg-white text-slate-500 disabled:opacity-30" title="Move down">
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChange(items.filter((_, i) => i !== idx))}
                className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-500 hover:text-rose-600"
                title="Remove"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-6 gap-2.5">
            {fields.map((f) => (
              <div key={f.key} className={f.className ?? "sm:col-span-6"}>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">{f.label}</label>
                {f.type === "textarea" ? (
                  <textarea
                    rows={2}
                    required
                    value={it[f.key] ?? ""}
                    onChange={(e) => update(idx, f.key, e.target.value)}
                    placeholder={f.placeholder}
                    className={`${inputCls} leading-relaxed`}
                  />
                ) : f.type === "icon" ? (
                  <select value={it[f.key] ?? "check"} onChange={(e) => update(idx, f.key, e.target.value)} className={`${inputCls} font-bold`}>
                    {ICON_KEYS.map((k) => (
                      <option key={k} value={k}>
                        {SITE_ICONS[k].label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    required={!/flag|ping|load/i.test(f.key)}
                    value={it[f.key] ?? ""}
                    onChange={(e) => update(idx, f.key, e.target.value)}
                    placeholder={f.placeholder}
                    className={inputCls}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
      {items.length < max && (
        <button
          type="button"
          onClick={() => onChange([...items, newItem()])}
          className="w-full py-2.5 rounded-xl border-2 border-dashed border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 text-slate-500 hover:text-blue-600 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>{addLabel}</span>
        </button>
      )}
    </div>
  );
}

function Section({
  title,
  desc,
  badge,
  icon: Icon,
  children,
}: {
  title: string;
  desc: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3 gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">{title}</h2>
            <p className="text-xs text-slate-500">{desc}</p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-bold text-xs shrink-0">{badge}</span>
      </div>
      {children}
    </div>
  );
}

export default function AdminContentPage() {
  const { refreshSite } = useSite();
  const { data, loading, error } = useApi<{ content: SiteContent }>("/api/admin/content");
  const [draft, setDraft] = useState<SiteContent | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const content = draft ?? data?.content ?? null;
  const set = <K extends keyof SiteContent>(key: K, value: SiteContent[K]) => {
    if (content) setDraft({ ...content, [key]: value });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await api<{ content: SiteContent }>("/api/admin/content", { method: "PUT", body: content });
      setDraft(res.content);
      await refreshSite();
      setFeedback({ kind: "ok", text: "Page content saved! Changes are live on the website." });
    } catch (err) {
      setFeedback({ kind: "error", text: errorMessage(err) });
    } finally {
      setSaving(false);
      setTimeout(() => setFeedback(null), 4000);
    }
  };

  if (!content) {
    return (
      <div className="p-10 bg-white rounded-2xl border border-slate-200 text-center text-sm text-slate-400">
        {loading ? "Loading page content..." : error || "Could not load content."}
      </div>
    );
  }

  const asText = (list: string[]) => list.map((text) => ({ text }));
  const fromText = (list: { text: string }[]) => list.map((i) => i.text);

  return (
    <div className="space-y-6 w-full pb-10">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-blue-600 uppercase tracking-wider">
            <LayoutTemplate className="w-4 h-4" />
            <span>Pages & Content CMS</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-0.5">Website Pages & Content</h1>
          <p className="text-sm text-slate-500">
            Edit the homepage feature cards, How-It-Works steps, FAQs, the About page and the footer text.
          </p>
        </div>
        <Link
          href="/"
          target="_blank"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm shadow-xs transition-colors self-start sm:self-auto"
        >
          <ExternalLink className="w-4 h-4" />
          <span>View Live Site</span>
        </Link>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border flex items-center gap-2.5 text-xs sm:text-sm font-bold animate-in fade-in duration-150 ${
            feedback.kind === "ok" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {feedback.kind === "ok" ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <AlertCircle className="w-5 h-5 text-rose-600" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-8">
        <Section title="Homepage Feature Cards" desc="The highlight cards shown right below the hero banner." badge="Home" icon={LayoutGrid}>
          <ListEditor
            items={content.homeFeatures as unknown as Record<string, string>[]}
            onChange={(v) => set("homeFeatures", v as unknown as SiteContent["homeFeatures"])}
            newItem={() => ({ title: "New Feature", desc: "Short description", icon: "check" })}
            max={8}
            itemLabel="Card"
            addLabel="Add Feature Card"
            fields={[
              { key: "title", label: "Title", className: "sm:col-span-2" },
              { key: "desc", label: "Description", className: "sm:col-span-3" },
              { key: "icon", label: "Icon", type: "icon", className: "sm:col-span-1" },
            ]}
          />
        </Section>

        <Section title="How It Works Steps" desc="The step-by-step buying guide on the homepage." badge="Home" icon={ListOrdered}>
          <ListEditor
            items={content.howItWorks as unknown as Record<string, string>[]}
            onChange={(v) => set("howItWorks", v as unknown as SiteContent["howItWorks"])}
            newItem={() => ({ title: "New Step", desc: "Describe this step." })}
            max={6}
            itemLabel="Step"
            addLabel="Add Step"
            fields={[
              { key: "title", label: "Step Title" },
              { key: "desc", label: "Step Description", type: "textarea" },
            ]}
          />
        </Section>

        <Section title="Frequently Asked Questions" desc="The FAQ accordion on the homepage." badge="FAQ" icon={HelpCircle}>
          <ListEditor
            items={content.faqs as unknown as Record<string, string>[]}
            onChange={(v) => set("faqs", v as unknown as SiteContent["faqs"])}
            newItem={() => ({ question: "New question?", answer: "Answer goes here." })}
            max={40}
            itemLabel="FAQ"
            addLabel="Add Question"
            fields={[
              { key: "question", label: "Question" },
              { key: "answer", label: "Answer", type: "textarea" },
            ]}
          />
        </Section>

        <Section title="About Page" desc="Intro text, stats, live node monitor, server locations and safety rules." badge="About" icon={Info}>
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Intro Paragraph</label>
            <textarea
              rows={3}
              value={content.aboutIntro}
              onChange={(e) => set("aboutIntro", e.target.value)}
              className={`${inputCls} leading-relaxed`}
            />
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900">Stats Bar</h3>
            <ListEditor
              items={content.aboutStats as unknown as Record<string, string>[]}
              onChange={(v) => set("aboutStats", v as unknown as SiteContent["aboutStats"])}
              newItem={() => ({ value: "100+", label: "New Stat", icon: "check" })}
              max={8}
              itemLabel="Stat"
              addLabel="Add Stat"
              fields={[
                { key: "value", label: "Value", className: "sm:col-span-2" },
                { key: "label", label: "Label", className: "sm:col-span-3" },
                { key: "icon", label: "Icon", type: "icon", className: "sm:col-span-1" },
              ]}
            />
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900">Live Node Monitor (hero card)</h3>
            <ListEditor
              items={content.aboutServers as unknown as Record<string, string>[]}
              onChange={(v) => set("aboutServers", v as unknown as SiteContent["aboutServers"])}
              newItem={() => ({ flag: "US", city: "New City", ping: "20ms", load: "10%" })}
              max={10}
              itemLabel="Node"
              addLabel="Add Node"
              fields={[
                { key: "flag", label: "Country Code", className: "sm:col-span-1", placeholder: "US" },
                { key: "city", label: "City", className: "sm:col-span-3" },
                { key: "ping", label: "Ping", className: "sm:col-span-1" },
                { key: "load", label: "Load", className: "sm:col-span-1" },
              ]}
            />
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900">Global Server Locations</h3>
            <ListEditor
              items={content.aboutLocations as unknown as Record<string, string>[]}
              onChange={(v) => set("aboutLocations", v as unknown as SiteContent["aboutLocations"])}
              newItem={() => ({ flag: "US", country: "New Country", ping: "25ms" })}
              max={24}
              itemLabel="Location"
              addLabel="Add Location"
              fields={[
                { key: "flag", label: "Country Code", className: "sm:col-span-1", placeholder: "US" },
                { key: "country", label: "Country", className: "sm:col-span-4" },
                { key: "ping", label: "Ping", className: "sm:col-span-1" },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-emerald-700">Recommended Steps (Do This)</h3>
              <ListEditor
                items={asText(content.aboutDos)}
                onChange={(v) => set("aboutDos", fromText(v))}
                newItem={() => ({ text: "New recommendation" })}
                max={12}
                itemLabel="Do"
                addLabel="Add Rule"
                fields={[{ key: "text", label: "Text" }]}
              />
            </div>
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-rose-700">Prohibited Actions (Do Not)</h3>
              <ListEditor
                items={asText(content.aboutDonts)}
                onChange={(v) => set("aboutDonts", fromText(v))}
                newItem={() => ({ text: "Do NOT ..." })}
                max={12}
                itemLabel="Don't"
                addLabel="Add Rule"
                fields={[{ key: "text", label: "Text" }]}
              />
            </div>
          </div>
        </Section>

        <Section title="Footer" desc="The short description under the logo in the site footer." badge="Footer" icon={LayoutTemplate}>
          <textarea
            rows={3}
            value={content.footerAbout}
            onChange={(e) => set("footerAbout", e.target.value)}
            className={`${inputCls} leading-relaxed`}
          />
        </Section>

        {/* SAVE */}
        <div className="flex items-center justify-between pt-2 sticky bottom-4">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-500/25 active:scale-95 transition-all disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "Saving..." : "Save All Page Content"}</span>
          </button>
          <span className="text-xs text-slate-500 hidden sm:inline bg-white/95 border border-slate-200 px-3 py-1.5 rounded-xl shadow-xs">
            Changes reflect immediately across the live storefront.
          </span>
        </div>
      </form>
    </div>
  );
}
