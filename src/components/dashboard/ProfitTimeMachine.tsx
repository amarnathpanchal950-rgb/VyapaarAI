"use client";

import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Bot, Sparkles, TrendingUp, Zap } from "lucide-react";
import { DashboardPayload } from "@/components/dashboard/AiDashboardView";

interface ProfitTimeMachineProps {
  data: DashboardPayload;
  onExplainStrategy: (prompt: string) => void;
  isDark: boolean;
}

export function ProfitTimeMachine({
  data,
  onExplainStrategy,
  isDark,
}: ProfitTimeMachineProps) {
  const [udhaarRecoveryPct, setUdhaarRecoveryPct] = useState(60);
  const [lossCutPct, setLossCutPct] = useState(40);
  const [bundleBoostPct, setBundleBoostPct] = useState(12);

  const mutedText = isDark ? "text-slate-400" : "text-slate-500";

  const baseDailyIncome = Math.max(1500, data.kpis.todayIncome || 2500);
  const baseDailyLoss = Math.max(300, data.kpis.todayLosses || 600);
  const baseDailyProfit = baseDailyIncome - baseDailyLoss;
  const pendingUdhaar = data.kpis.pendingPayments || 0;

  const { projectionSeries, extraMonthlyProfit, projectedMonthlyProfit } =
    useMemo(() => {
      const dailyUdhaarRecovered =
        (pendingUdhaar * (udhaarRecoveryPct / 100)) / 30;
      const aiDailyIncome =
        baseDailyIncome * (1 + bundleBoostPct / 100) + dailyUdhaarRecovered;
      const aiDailyLoss = baseDailyLoss * (1 - lossCutPct / 100);
      const aiDailyProfit = aiDailyIncome - aiDailyLoss;

      const series = [
        { week: "Week 1", current: baseDailyProfit * 7, withAi: aiDailyProfit * 7 },
        { week: "Week 2", current: baseDailyProfit * 14, withAi: aiDailyProfit * 14 },
        { week: "Week 3", current: baseDailyProfit * 21, withAi: aiDailyProfit * 21 },
        { week: "Week 4", current: baseDailyProfit * 30, withAi: aiDailyProfit * 30 },
      ].map((pt) => ({
        week: pt.week,
        current: Math.round(pt.current),
        withAi: Math.round(pt.withAi),
      }));

      const curr30 = Math.round(baseDailyProfit * 30);
      const ai30 = Math.round(aiDailyProfit * 30);

      return {
        projectionSeries: series,
        projectedMonthlyProfit: ai30,
        extraMonthlyProfit: Math.max(0, ai30 - curr30),
      };
    }, [
      baseDailyIncome,
      baseDailyLoss,
      baseDailyProfit,
      bundleBoostPct,
      lossCutPct,
      pendingUdhaar,
      udhaarRecoveryPct,
    ]);

  return (
    <div className="p-4 rounded-xl border border-fuchsia-500/40 bg-gradient-to-br from-fuchsia-950/20 via-slate-950/70 to-cyan-950/20 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-fuchsia-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-fuchsia-300">
              AI Profit Time-Machine (30-Day What-If Simulator)
            </h3>
          </div>
          <p className={`text-[11px] mt-0.5 ${mutedText}`}>
            Simulate how Agentic AI decisions impact {data.business.name}&apos;s next 30 days.
          </p>
        </div>

        <div className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-right">
          <p className="text-[10px] text-emerald-300 font-semibold">
            Extra Monthly Profit
          </p>
          <p className="text-sm font-extrabold text-emerald-400 flex items-center gap-1 justify-end">
            <TrendingUp className="h-3.5 w-3.5" />+₹
            {extraMonthlyProfit.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {/* 3 Interactive What-If Sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div
          className={`p-3 rounded-xl border ${
            isDark
              ? "bg-slate-950/70 border-slate-800"
              : "bg-white/80 border-slate-200"
          }`}
        >
          <div className="flex justify-between mb-1">
            <span className={mutedText}>Udhaar → UPI Recovery</span>
            <strong className="text-cyan-400">{udhaarRecoveryPct}%</strong>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={udhaarRecoveryPct}
            onChange={(e) => setUdhaarRecoveryPct(Number(e.target.value))}
            className="w-full accent-cyan-400 cursor-pointer"
          />
        </div>

        <div
          className={`p-3 rounded-xl border ${
            isDark
              ? "bg-slate-950/70 border-slate-800"
              : "bg-white/80 border-slate-200"
          }`}
        >
          <div className="flex justify-between mb-1">
            <span className={mutedText}>Loss / Wastage Cut</span>
            <strong className="text-emerald-400">{lossCutPct}%</strong>
          </div>
          <input
            type="range"
            min={0}
            max={80}
            step={5}
            value={lossCutPct}
            onChange={(e) => setLossCutPct(Number(e.target.value))}
            className="w-full accent-emerald-400 cursor-pointer"
          />
        </div>

        <div
          className={`p-3 rounded-xl border ${
            isDark
              ? "bg-slate-950/70 border-slate-800"
              : "bg-white/80 border-slate-200"
          }`}
        >
          <div className="flex justify-between mb-1">
            <span className={mutedText}>AI Combo Upsell Boost</span>
            <strong className="text-fuchsia-400">+{bundleBoostPct}%</strong>
          </div>
          <input
            type="range"
            min={0}
            max={35}
            step={2}
            value={bundleBoostPct}
            onChange={(e) => setBundleBoostPct(Number(e.target.value))}
            className="w-full accent-fuchsia-400 cursor-pointer"
          />
        </div>
      </div>

      {/* 30-Day Cumulative Profit Comparison Chart */}
      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={projectionSeries}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="week" tick={{ fontSize: 10, fill: "#94a3b8" }} />
            <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0f172a",
                borderColor: "#334155",
                fontSize: "11px",
                borderRadius: "8px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "10px" }} />
            <Area
              type="monotone"
              dataKey="current"
              stroke="#64748b"
              fill="#64748b"
              fillOpacity={0.18}
              name="Current Path (₹)"
            />
            <Area
              type="monotone"
              dataKey="withAi"
              stroke="#d946ef"
              fill="#d946ef"
              fillOpacity={0.22}
              name="With Agentic AI (₹)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className={mutedText}>
          Projected 30-Day Profit:{" "}
          <strong className="text-fuchsia-300">
            ₹{projectedMonthlyProfit.toLocaleString("en-IN")}
          </strong>
        </span>

        <button
          onClick={() =>
            onExplainStrategy(
              `For ${data.business.name}, if we recover ${udhaarRecoveryPct}% of Udhaar via UPI, cut wastage losses by ${lossCutPct}%, and boost combo sales by ${bundleBoostPct}%, we gain +₹${extraMonthlyProfit.toLocaleString("en-IN")} extra profit in 30 days. Give me a crisp 3-step action plan.`
            )
          }
          className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-cyan-600 text-white font-semibold flex items-center gap-1.5 hover:brightness-110 transition"
        >
          <Bot className="h-3.5 w-3.5" />
          <span>Ask 3D AI to Execute Plan</span>
          <Zap className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
