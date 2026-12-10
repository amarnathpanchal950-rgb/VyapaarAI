"use client";

import React, { useState } from "react";
import { MessageSquare, Send, ShieldCheck, Smartphone } from "lucide-react";
import { classifyWhatsAppReply, WhatsAppIntent } from "@/lib/businessIntelligence";

interface WhatsAppMessage {
  id: string;
  sender: "business" | "customer";
  text: string;
  time: string;
  intent?: WhatsAppIntent;
  suggestedAction?: string;
}

const TEMPLATES = [
  {
    label: "Payment Reminder",
    text: "Namaste Priya ji, gentle reminder for your pending invoice INV-2026-042 of ₹5,100. You can pay via UPI anytime. Thank you!",
  },
  {
    label: "Invoice Ready",
    text: "Hello Rahul ji! Your GST invoice with UPI QR code is ready. Thank you for shopping with Bharat Traders!",
  },
  {
    label: "Restock Arrival",
    text: "Good news! Fresh stock of A4 Printer Paper & Blue Gel Pens has arrived. Reply to place an order.",
  },
];

export function WhatsAppSimulatorView({ isDark }: { isDark: boolean }) {
  const [customerName, setCustomerName] = useState("Priya Nair");
  const [draft, setDraft] = useState(TEMPLATES[0].text);
  const [inboundSim, setInboundSim] = useState(
    "I will pay via UPI tomorrow morning, please send bill pdf"
  );
  const [chat, setChat] = useState<WhatsAppMessage[]>([
    {
      id: "wa-1",
      sender: "business",
      text: "Namaste Priya ji, your invoice INV-2026-042 (₹5,100) is due.",
      time: "10:15 AM",
    },
  ]);

  const mutedText = isDark ? "text-slate-400" : "text-slate-500";

  const sendOutbound = () => {
    if (!draft.trim()) return;
    setChat((prev) => [
      ...prev,
      {
        id: `wa-out-${Date.now()}`,
        sender: "business",
        text: draft.trim(),
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      },
    ]);
    setDraft("");
  };

  const simulateInbound = () => {
    if (!inboundSim.trim()) return;
    const classified = classifyWhatsAppReply(inboundSim);
    setChat((prev) => [
      ...prev,
      {
        id: `wa-in-${Date.now()}`,
        sender: "customer",
        text: inboundSim.trim(),
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        intent: classified.intent,
        suggestedAction: classified.suggestedAction,
      },
    ]);
  };

  return (
    <div className="p-5 flex-1 overflow-y-auto grid grid-cols-1 xl:grid-cols-2 gap-4">
      {/* Left: Templates & Inbound Simulator */}
      <div className="space-y-4">
        <div>
          <h2 className="text-base font-bold flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-emerald-400" />
            WhatsApp Business Simulator
          </h2>
          <p className={`text-xs ${mutedText}`}>
            Test templates, Approval Gate, and AI inbound intent classification.
          </p>
        </div>

        <div className="space-y-2 text-xs">
          <label className={`block ${mutedText}`}>Customer</label>
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-950/60"
          />
        </div>

        <div className="space-y-1.5">
          <p className={`text-[11px] font-semibold ${mutedText}`}>
            Message Templates
          </p>
          <div className="flex flex-wrap gap-1.5">
            {TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                onClick={() => setDraft(tpl.text)}
                className="text-[11px] px-2.5 py-1 rounded-lg border border-slate-700 hover:border-emerald-500/50 transition"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <textarea
            rows={3}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="w-full p-3 rounded-xl border border-slate-800 bg-slate-950/60 outline-none"
          />
          <button
            onClick={sendOutbound}
            className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center justify-center gap-1.5"
          >
            <Send className="h-3.5 w-3.5" />
            Send Approved Template
          </button>
        </div>

        <div className="pt-3 border-t border-slate-800/70 space-y-2 text-xs">
          <p className="font-semibold text-cyan-400">
            Simulate Customer Inbound Reply
          </p>
          <input
            type="text"
            value={inboundSim}
            onChange={(e) => setInboundSim(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-800 bg-slate-950/60"
          />
          <button
            onClick={simulateInbound}
            className="w-full py-2 rounded-xl border border-cyan-500/40 bg-cyan-500/15 text-cyan-300 font-semibold"
          >
            Simulate Reply & Classify Intent
          </button>
        </div>
      </div>

      {/* Right: Phone-Style Chat Preview */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950/80 flex flex-col overflow-hidden min-h-[380px]">
        <div className="px-4 py-3 bg-emerald-950/60 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-emerald-400" />
            <span className="text-xs font-bold">{customerName}</span>
          </div>
          <span className="text-[10px] text-emerald-400 flex items-center gap-1">
            <ShieldCheck className="h-3 w-3" /> Approval Gate
          </span>
        </div>

        <div className="flex-1 p-3 space-y-2.5 overflow-y-auto">
          {chat.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${
                m.sender === "business" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-3 py-2 text-xs ${
                  m.sender === "business"
                    ? "bg-emerald-700/80 text-white"
                    : "bg-slate-800 text-slate-100"
                }`}
              >
                {m.text}
              </div>
              {m.intent && (
                <div className="mt-1 px-2 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-[10px] text-cyan-300">
                  <strong>Intent:</strong> {m.intent} · {m.suggestedAction}
                </div>
              )}
              <span className="text-[9px] text-slate-500 mt-0.5">{m.time}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
