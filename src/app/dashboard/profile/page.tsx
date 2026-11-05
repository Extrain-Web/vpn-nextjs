"use client";

import React, { useState } from "react";
import { User, Mail, MessageCircle, Lock, Save, CheckCircle2, AlertCircle, ShieldCheck, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { api, errorMessage } from "@/lib/api-client";
import { formatDate } from "@/lib/format";
import type { SessionUser } from "@/lib/types";

function Notice({ kind, text }: { kind: "ok" | "error"; text: string }) {
  return kind === "ok" ? (
    <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs sm:text-sm font-bold flex items-center gap-2.5 animate-in fade-in duration-200">
      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
      <span>{text}</span>
    </div>
  ) : (
    <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs sm:text-sm font-bold flex items-center gap-2.5 animate-in fade-in duration-200">
      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
      <span>{text}</span>
    </div>
  );
}

export default function CustomerProfilePage() {
  const { user, setUser } = useAuth();
  const [profile, setProfile] = useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
  });
  const [profileMsg, setProfileMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [showPw, setShowPw] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      const res = await api<{ user: SessionUser }>("/api/account/profile", { method: "PATCH", body: profile });
      setUser(res.user);
      setProfileMsg({ kind: "ok", text: "Profile updated successfully." });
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
      setPwMsg({ kind: "error", text: "New passwords do not match." });
      return;
    }
    setSavingPw(true);
    try {
      await api("/api/account/password", { body: pw });
      setPw({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPwMsg({ kind: "ok", text: "Password changed. Other devices have been signed out." });
    } catch (err) {
      setPwMsg({ kind: "error", text: errorMessage(err) });
    } finally {
      setSavingPw(false);
    }
  };

  const inputCls =
    "w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600";

  return (
    <div className="space-y-6 w-full pb-8">
      {/* 1. HEADER */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold mb-1">
            <User className="w-3.5 h-3.5" />
            <span>Account Settings</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">My Profile & Security</h1>
          <p className="text-sm text-slate-500 max-w-xl mt-1">
            Update your contact details and keep your account secure with a strong password.
          </p>
        </div>
        <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-sm">
            {(user?.name || "U").charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900">{user?.name}</div>
            <div className="text-[11px] text-slate-500">Member since {formatDate(user?.createdAt)}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 items-start">
        {/* 2. PROFILE DETAILS */}
        <form onSubmit={saveProfile} className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-7 shadow-xs space-y-4">
          <div>
            <h3 className="text-base sm:text-lg font-black text-slate-900">Profile Details</h3>
            <p className="text-xs text-slate-500 mt-0.5">Used for order receipts and support replies.</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                minLength={2}
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Telegram / WhatsApp</label>
            <div className="relative">
              <MessageCircle className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                placeholder="@username or phone"
                className={inputCls}
              />
            </div>
          </div>

          {profileMsg && <Notice kind={profileMsg.kind} text={profileMsg.text} />}

          <button
            type="submit"
            disabled={savingProfile}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md shadow-blue-500/20 flex items-center gap-2 transition-all active:scale-95 cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{savingProfile ? "Saving..." : "Save Profile"}</span>
          </button>
        </form>

        {/* 3. CHANGE PASSWORD */}
        <form onSubmit={savePassword} className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-7 shadow-xs space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900">Change Password</h3>
              <p className="text-xs text-slate-500 mt-0.5">Minimum 6 characters. Other sessions will be signed out.</p>
            </div>
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
          </div>

          {(["currentPassword", "newPassword", "confirmPassword"] as const).map((field) => (
            <div key={field}>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {field === "currentPassword" ? "Current Password" : field === "newPassword" ? "New Password" : "Confirm New Password"}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPw ? "text" : "password"}
                  required
                  minLength={field === "currentPassword" ? 1 : 6}
                  value={pw[field]}
                  onChange={(e) => setPw({ ...pw, [field]: e.target.value })}
                  placeholder="••••••••"
                  className={inputCls}
                />
              </div>
            </div>
          ))}

          <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-600 select-none">
            <input
              type="checkbox"
              checked={showPw}
              onChange={(e) => setShowPw(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 accent-blue-600"
            />
            {showPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>Show passwords</span>
          </label>

          {pwMsg && <Notice kind={pwMsg.kind} text={pwMsg.text} />}

          <button
            type="submit"
            disabled={savingPw}
            className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md flex items-center gap-2 transition-all active:scale-95 cursor-pointer disabled:opacity-60"
          >
            <Lock className="w-4 h-4" />
            <span>{savingPw ? "Updating..." : "Update Password"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
