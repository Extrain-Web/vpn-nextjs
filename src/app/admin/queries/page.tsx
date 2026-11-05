"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  MessageSquare,
  Search,
  CheckCircle2,
  Clock,
  Trash2,
  MessageCircle,
  ExternalLink,
  Eye,
  X,
  Mail,
  Send,
  AlertCircle,
} from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { api, errorMessage } from "@/lib/api-client";
import { useSite } from "@/context/site-context";
import { formatDateTime, timeAgo } from "@/lib/format";
import type { Inquiry } from "@/lib/types";

export default function AdminContactQueriesPage() {
  const { settings } = useSite();
  const { data, setData, loading, error } = useApi<{ inquiries: Inquiry[] }>("/api/admin/inquiries");
  const tickets = data?.inquiries ?? [];
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "Unread" | "Resolved">("ALL");
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [modalMsg, setModalMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) ?? null;

  const applyUpdate = (updated: Inquiry) => setData({ inquiries: tickets.map((t) => (t.id === updated.id ? updated : t)) });

  const patch = async (id: string, body: Record<string, unknown>) => {
    const res = await api<{ inquiry: Inquiry }>(`/api/admin/inquiries/${id}`, { method: "PATCH", body });
    applyUpdate(res.inquiry);
    return res.inquiry;
  };

  const openTicket = async (t: Inquiry) => {
    setSelectedTicketId(t.id);
    setReply(t.adminReply || "");
    setModalMsg(null);
    // Opening an unread message marks it as "In Review"
    if (t.status === "Unread") {
      try {
        await patch(t.id, { status: "In Review" });
      } catch {
        /* non-critical */
      }
    }
  };

  const handleToggleStatus = async (id: string) => {
    const t = tickets.find((x) => x.id === id);
    if (!t) return;
    try {
      await patch(id, { status: t.status === "Resolved" ? "Unread" : "Resolved" });
    } catch (err) {
      alert(errorMessage(err));
    }
  };

  const handleSendReply = async () => {
    if (!selectedTicket) return;
    setBusy(true);
    setModalMsg(null);
    try {
      await patch(selectedTicket.id, { reply });
      setModalMsg({
        kind: "ok",
        text: selectedTicket.userId
          ? "Reply saved. The customer can read it in their dashboard Support page."
          : "Reply saved. This sender is a guest, so also reply via email or WhatsApp.",
      });
    } catch (err) {
      setModalMsg({ kind: "error", text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this customer inquiry?")) return;
    try {
      await api(`/api/admin/inquiries/${id}`, { method: "DELETE" });
      setData({ inquiries: tickets.filter((t) => t.id !== id) });
      if (selectedTicketId === id) setSelectedTicketId(null);
    } catch (err) {
      alert(errorMessage(err));
    }
  };

  const filteredTickets = tickets.filter((t) => {
    const matchesSearch =
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.orderId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.message.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "Unread" ? t.status !== "Resolved" : t.status === statusFilter);
    return matchesSearch && matchesStatus;
  });

  const unreadCount = tickets.filter((t) => t.status === "Unread").length;
  const openCount = tickets.filter((t) => t.status !== "Resolved").length;

  return (
    <div className="space-y-6 w-full pb-10">
      
      {/* 1. HEADER (TIGHT SPACING & CLEAR FONT) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-blue-600 uppercase tracking-wider">
            <MessageSquare className="w-4 h-4" />
            <span>Support Desk Inquiries</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-0.5">
            Customer Contact Messages
          </h1>
          <p className="text-sm text-slate-500">
            Messages from the website Contact Page and warranty tickets from the customer dashboard.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/contact"
            target="_blank"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm shadow-xs transition-all"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Open Contact Form</span>
          </Link>
        </div>
      </div>

      {/* 2. STATS ROW */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-bold uppercase">Total Inquiries</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{tickets.length}</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-bold uppercase">Pending / Unread</div>
          <div className="text-2xl font-black text-amber-600 mt-1">{unreadCount}</div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-bold uppercase">Warranty Claims</div>
          <div className="text-2xl font-black text-purple-600 mt-1">
            {tickets.filter((t) => t.source === "support" || /warranty|replacement/i.test(t.subject)).length}
          </div>
        </div>
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs text-slate-500 font-bold uppercase">Resolved Tickets</div>
          <div className="text-2xl font-black text-emerald-600 mt-1">
            {tickets.filter((t) => t.status === "Resolved").length}
          </div>
        </div>
      </div>

      {/* 3. SEARCH & STATUS FILTER */}
      <div className="p-3.5 sm:p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by customer name, email, order ID, or keyword..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl text-sm text-slate-900 focus:outline-none transition-all font-medium"
          />
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl overflow-x-auto">
          {(["ALL", "Unread", "Resolved"] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
                statusFilter === st
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {st === "Unread" ? "Open" : st} {st === "Unread" && openCount > 0 && `(${openCount})`}
            </button>
          ))}
        </div>
      </div>

      {/* 4. INQUIRIES DATA TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[700px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-xs tracking-wider">
              <tr>
                <th className="py-3 px-4 sm:px-5">Customer Info</th>
                <th className="py-3 px-4">Subject & Message</th>
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-4">Time</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 sm:px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading && !data && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-slate-400">Loading inquiries...</td>
                </tr>
              )}
              {error && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-rose-600 font-bold">{error}</td>
                </tr>
              )}
              {data && filteredTickets.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-slate-500">No inquiries found.</td>
                </tr>
              )}
              {filteredTickets.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                  {/* CUSTOMER INFO */}
                  <td className="py-3.5 px-4 sm:px-5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-900 text-sm sm:text-base">{t.name}</span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          t.source === "support" ? "bg-purple-100 text-purple-700" : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {t.source === "support" ? "Ticket" : "Contact"}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <Mail className="w-3 h-3 text-slate-400" />
                      <span>{t.email}</span>
                    </div>
                    {t.handle && (
                      <div className="text-xs text-emerald-600 font-mono mt-0.5 flex items-center gap-1 font-semibold">
                        <MessageCircle className="w-3 h-3 text-emerald-500" />
                        <span>{t.handle}</span>
                      </div>
                    )}
                  </td>

                  {/* SUBJECT & TRUNCATED MESSAGE */}
                  <td className="py-3.5 px-4 max-w-xs sm:max-w-md">
                    <div className="font-bold text-slate-900 text-sm truncate">{t.subject}</div>
                    <p className="text-xs text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
                      {t.message}
                    </p>
                  </td>

                  {/* ORDER ID */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    {t.orderId ? (
                      <span className="font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded text-xs">
                        {t.orderId}
                      </span>
                    ) : (
                      <span className="text-slate-400 text-xs">No Order ID</span>
                    )}
                  </td>

                  {/* TIME */}
                  <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                    <div className="flex items-center gap-1 font-medium">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{timeAgo(t.createdAt)}</span>
                    </div>
                  </td>

                  {/* STATUS BADGE */}
                  <td className="py-3.5 px-4 text-center whitespace-nowrap">
                    {t.status === "Unread" ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                        <span className="w-2 h-2 rounded-full bg-amber-600 animate-pulse" />
                        Unread
                      </span>
                    ) : t.status === "In Review" ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-bold">
                        <span className="w-2 h-2 rounded-full bg-blue-600" />
                        {t.adminReply ? "Replied" : "In Review"}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Resolved
                      </span>
                    )}
                  </td>

                  {/* ACTION BUTTONS */}
                  <td className="py-3.5 px-4 sm:px-5 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => openTicket(t)}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-600 transition-colors"
                        title="Read Full Inquiry"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleToggleStatus(t.id)}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                          t.status === "Resolved"
                            ? "bg-slate-100 text-slate-600 hover:bg-amber-50 hover:text-amber-700"
                            : "bg-emerald-600 hover:bg-emerald-700 text-white"
                        }`}
                        title="Toggle Status"
                      >
                        {t.status === "Resolved" ? "Re-open" : "Resolve"}
                      </button>

                      <button
                        onClick={() => handleDelete(t.id)}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 transition-colors"
                        title="Delete Ticket"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. TICKET DETAILS MODAL */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden flex flex-col">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-black text-slate-900">
                    Inquiry Details: {selectedTicket.id}
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      selectedTicket.status === "Unread"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {selectedTicket.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Submitted {formatDateTime(selectedTicket.createdAt)} • {selectedTicket.source === "support" ? "Dashboard ticket" : "Contact page"}
                </p>
              </div>
              <button
                onClick={() => setSelectedTicketId(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 text-sm overflow-y-auto max-h-[65vh]">
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-xs">
                <div>
                  <span className="text-slate-400 block font-semibold">Sender Name:</span>
                  <span className="font-bold text-slate-900 text-sm">{selectedTicket.name}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-semibold">Email:</span>
                  <span className="font-bold text-slate-900">{selectedTicket.email}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-semibold">Contact / Handle:</span>
                  <span className="font-bold text-emerald-600 font-mono">{selectedTicket.handle || "N/A"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-semibold">Related Order ID:</span>
                  <span className="font-bold text-blue-600 font-mono">{selectedTicket.orderId || "N/A"}</span>
                </div>
              </div>

              <div>
                <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1">
                  Subject
                </span>
                <div className="font-bold text-slate-900 text-base">
                  {selectedTicket.subject}
                </div>
              </div>

              <div>
                <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block mb-1">
                  Full Customer Message
                </span>
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm leading-relaxed whitespace-pre-wrap">
                  {selectedTicket.message}
                </div>
              </div>

              {/* IN-APP REPLY (visible to signed-in customers in their dashboard) */}
              <div className="space-y-2 pt-1">
                <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">
                  Admin Reply {selectedTicket.repliedAt && <span className="normal-case font-semibold">• sent {timeAgo(selectedTicket.repliedAt)}</span>}
                </span>
                <textarea
                  rows={3}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Type your answer to the customer..."
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 focus:border-blue-500 rounded-xl text-sm text-slate-900 focus:outline-none leading-relaxed"
                />
                {modalMsg && (
                  <div
                    className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                      modalMsg.kind === "ok"
                        ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                        : "bg-rose-50 border-rose-200 text-rose-700"
                    }`}
                  >
                    {modalMsg.kind === "ok" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                    <span>{modalMsg.text}</span>
                  </div>
                )}
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    onClick={handleSendReply}
                    disabled={busy || !reply.trim()}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-xs transition-colors disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>{busy ? "Saving..." : "Save Reply"}</span>
                  </button>
                  <a
                    href={`mailto:${selectedTicket.email}?subject=${encodeURIComponent(`Re: ${selectedTicket.subject} (${selectedTicket.id})`)}&body=${encodeURIComponent(reply)}`}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm shadow-xs transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Reply by Email</span>
                  </a>
                </div>
              </div>

              {/* Direct Reply on WhatsApp if handle is phone number */}
              {selectedTicket.handle && /\d{6,}/.test(selectedTicket.handle.replace(/[^0-9]/g, "")) && (
                <div>
                  <a
                    href={`https://wa.me/${selectedTicket.handle.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                      `Hello ${selectedTicket.name}, regarding your inquiry (${selectedTicket.id}) on ${settings.siteName}:\n\n${reply}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-xs transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Reply to Customer via WhatsApp</span>
                  </a>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              <button
                onClick={() => handleToggleStatus(selectedTicket.id)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs"
              >
                Mark as {selectedTicket.status === "Resolved" ? "Unread" : "Resolved"}
              </button>

              <button
                onClick={() => setSelectedTicketId(null)}
                className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
