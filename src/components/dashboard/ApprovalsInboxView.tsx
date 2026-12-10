"use client";

import React from "react";
import { CheckCircle2, ShieldAlert, Sparkles, XCircle } from "lucide-react";

export type AutonomyLevel = "Cautious" | "Balanced" | "Autopilot";

export interface PendingApprovalItem {
  id: string;
  agent: string;
  title: string;
  detail: string;
  amountLabel: string;
  status: "pending" | "approved" | "rejected";
}

interface ApprovalsInboxViewProps {
  autonomy: AutonomyLevel;
  onAutonomyChange: (level: AutonomyLevel) => void;
  items: PendingApprovalItem[];
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onBulkApprove: () => void;
  isDark: boolean;
}

export function ApprovalsInboxView({
  autonomy,
  onAutonomyChange,
  items,
  onApprove,
  onReject,
  onBulkApprove,
  isDark,
}: ApprovalsInboxViewProps) {
  const mutedText = isDark ? "text-slate-400" : "text-slate-500";
  const pendingCount = items.filter((i) => i.status === "pending").length;

  return (
    <div className="p-5 flex-1 overflow-y-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-400" />
            Approval Inbox & Autonomy
          </h2>
          <p className={`text-xs ${mutedText}`}>
            Control how much autonomy BizPilot AI / VyapaarAI has for operations.
          </p>
        </div>

        {pendingCount > 0 && (
          <button
            onClick={onBulkApprove}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
          >
            Bulk Approve All ({pendingCount})
          </button>
        )}
      </div>

      {/* Autonomy Level Selector */}
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            {
              level: "Cautious" as const,
              desc: "Approve every invoice, message & restock.",
            },
            {
              level: "Balanced" as const,
              desc: "Auto-draft routine tasks; confirm payments.",
            },
            {
              level: "Autopilot" as const,
              desc: "Execute low-risk tasks; guard high amounts.",
            },
          ] as const
        ).map((opt) => (
          <button
            key={opt.level}
            onClick={() => onAutonomyChange(opt.level)}
            className={`p-3 rounded-xl border text-left transition ${
              autonomy === opt.level
                ? "bg-cyan-500/15 border-cyan-500/50 text-cyan-300"
                : "border-slate-800 bg-slate-950/50 text-slate-400 hover:border-slate-700"
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <Sparkles className="h-3.5 w-3.5" />
              {opt.level}
            </div>
            <p className="text-[10px] mt-1 opacity-85">{opt.desc}</p>
          </button>
        ))}
      </div>

      {/* Pending Approvals List */}
      <div className="space-y-2.5">
        {items.map((item) => (
          <div
            key={item.id}
            className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
              isDark
                ? "bg-slate-950/60 border-slate-800"
                : "bg-slate-50 border-slate-200"
            }`}
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400">
                  {item.agent}
                </span>
                <span className="text-xs font-bold">{item.title}</span>
              </div>
              <p className={`text-[11px] mt-1 ${mutedText}`}>{item.detail}</p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-amber-400 mr-2">
                {item.amountLabel}
              </span>
              {item.status === "pending" ? (
                <>
                  <button
                    onClick={() => onApprove(item.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold flex items-center gap-1"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve
                  </button>
                  <button
                    onClick={() => onReject(item.id)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-300 text-[11px] flex items-center gap-1"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                </>
              ) : (
                <span
                  className={`text-[10px] uppercase font-bold px-2.5 py-1 rounded-full ${
                    item.status === "approved"
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "bg-rose-500/20 text-rose-400"
                  }`}
                >
                  {item.status}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
