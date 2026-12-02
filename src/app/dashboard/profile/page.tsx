"use client";

import React, { useState } from "react";
import { Eye, EyeOff, Lock, Save } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { api, errorMessage } from "@/lib/api-client";
import { formatDate } from "@/lib/format";
import { Card, Field, Notice, PageHeader, btnPrimary, btnSecondary, inputCls } from "@/components/ui";
import type { SessionUser } from "@/lib/types";

type Msg = { kind: "ok" | "error"; text: string } | null;

export default function CustomerProfilePage() {
  const { user, setUser } = useAuth();
  const [profile, setProfile] = useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
  });
  const [profileMsg, setProfileMsg] = useState<Msg>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [showPw, setShowPw] = useState(false);
  const [pwMsg, setPwMsg] = useState<Msg>(null);
  const [savingPw, setSavingPw] = useState(false);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      const res = await api<{ user: SessionUser }>("/api/account/profile", { method: "PATCH", body: profile });
      setUser(res.user);
      setProfileMsg({ kind: "ok", text: "Profile saved." });
    } catch (err) {
      setProfileMsg({ kind: "error", text: errorMessage(err) });
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (pw.newPassword !== pw.confirmPassword) {
      setPwMsg({ kind: "error", text: "The new passwords don't match." });
      return;
    }
    setSavingPw(true);
    try {
      await api("/api/account/password", { body: pw });
      setPw({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPwMsg({ kind: "ok", text: "Password changed. Your other devices were signed out." });
    } catch (err) {
      setPwMsg({ kind: "error", text: errorMessage(err) });
    } finally {
      setSavingPw(false);
    }
  };

  const pwFields = [
    { key: "currentPassword", label: "Current password", min: 1 },
    { key: "newPassword", label: "New password", min: 6 },
    { key: "confirmPassword", label: "Confirm new password", min: 6 },
  ] as const;

  return (
    <div className="w-full space-y-6 pb-10">
      <PageHeader title="Account" description={`Member since ${formatDate(user?.createdAt)}`} />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Card title="Profile" description="Used on receipts and when support contacts you.">
          <form onSubmit={saveProfile} className="space-y-4">
            <Field label="Full name" required>
              <input
                type="text"
                required
                minLength={2}
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Email" required>
              <input
                type="email"
                required
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="WhatsApp / Telegram" hint="So we can reach you quickly about an order.">
              <input
                type="text"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                placeholder="+234... or @username"
                className={inputCls}
              />
            </Field>

            {profileMsg && <Notice kind={profileMsg.kind}>{profileMsg.text}</Notice>}

            <div className="flex justify-end border-t border-slate-100 pt-5">
              <button type="submit" disabled={savingProfile} className={btnPrimary}>
                <Save className="h-4 w-4" />
                {savingProfile ? "Saving..." : "Save profile"}
              </button>
            </div>
          </form>
        </Card>

        <Card
          title="Password"
          description="At least 6 characters. Changing it signs out your other devices."
          actions={
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
            >
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {showPw ? "Hide" : "Show"}
            </button>
          }
        >
          <form onSubmit={savePassword} className="space-y-4">
            {pwFields.map((f) => (
              <Field key={f.key} label={f.label} required>
                <input
                  type={showPw ? "text" : "password"}
                  required
                  minLength={f.min}
                  autoComplete={f.key === "currentPassword" ? "current-password" : "new-password"}
                  value={pw[f.key]}
                  onChange={(e) => setPw({ ...pw, [f.key]: e.target.value })}
                  className={inputCls}
                />
              </Field>
            ))}

            {pwMsg && <Notice kind={pwMsg.kind}>{pwMsg.text}</Notice>}

            <div className="flex justify-end border-t border-slate-100 pt-5">
              <button type="submit" disabled={savingPw} className={btnSecondary}>
                <Lock className="h-4 w-4" />
                {savingPw ? "Updating..." : "Update password"}
              </button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
