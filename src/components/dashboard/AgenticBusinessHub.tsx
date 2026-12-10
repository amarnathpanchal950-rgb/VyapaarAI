"use client";

import React, { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Award,
  Bot,
  CheckCircle2,
  CreditCard,
  Download,
  FilePlus2,
  Lightbulb,
  Mail,
  MapPin,
  Phone,
  Play,
  Plus,
  ShieldCheck,
  Store,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { DashboardPayload } from "@/components/dashboard/AiDashboardView";
import { ProfitTimeMachine } from "@/components/dashboard/ProfitTimeMachine";
import { downloadInvoicePdf } from "@/lib/invoicePdf";

interface AgenticBusinessHubProps {
  data: DashboardPayload | null;
  activeBusinessId: string;
  onSelectBusiness: (id: string) => void;
  onRefreshDashboard: () => Promise<void>;
  onAskAiWithPrompt: (prompt: string) => void;
  isDark: boolean;
}

interface AgentStepLog {
  agent: string;
  status: string;
  finding: string;
}

const PAYMENT_COLORS: Record<string, string> = {
  UPI: "#06b6d4",
  Cash: "#10b981",
  Card: "#3b82f6",
  Udhaar: "#f59e0b",
};

const SHOP_CATEGORIES = [
  "Grocery Shop",
  "Electronics Store",
  "Clothing Store",
  "Boutique",
  "Pharmacy",
  "Restaurant / Cafe",
  "General Retail",
];

export function AgenticBusinessHub({
  data,
  activeBusinessId,
  onSelectBusiness,
  onRefreshDashboard,
  onAskAiWithPrompt,
  isDark,
}: AgenticBusinessHubProps) {
  const [auditSteps, setAuditSteps] = useState<AgentStepLog[]>([]);
  const [runningAudit, setRunningAudit] = useState(false);

  // Inline + Create Shop state (always visible first at top)
  const [shopName, setShopName] = useState("");
  const [shopCategory, setShopCategory] = useState("Grocery Shop");
  const [ownerName, setOwnerName] = useState("");
  const [shopEmail, setShopEmail] = useState("");
  const [shopPhone, setShopPhone] = useState("");
  const [shopAddress, setShopAddress] = useState("");
  const [selectedPayments, setSelectedPayments] = useState<
    Array<"UPI" | "Cash" | "Card" | "Udhaar">
  >(["UPI", "Cash"]);
  const [creatingShop, setCreatingShop] = useState(false);
  const [shopStatus, setShopStatus] = useState<string | null>(null);
  const [shopError, setShopError] = useState<string | null>(null);

  // Inline Live GST Bill Creator state
  const [billCustomer, setBillCustomer] = useState("Rahul Sharma");
  const [billItemName, setBillItemName] = useState("Grocery / Store Item");
  const [billUnitPrice, setBillUnitPrice] = useState(500);
  const [billQty, setBillQty] = useState(2);
  const [billGstRate, setBillGstRate] = useState<0 | 5 | 12 | 18>(18);
  const [billPaymentMethod, setBillPaymentMethod] = useState<
    "UPI" | "Cash" | "Card" | "Udhaar"
  >("UPI");
  const [creatingBill, setCreatingBill] = useState(false);
  const [createdBill, setCreatedBill] = useState<{
    id: string;
    customer: string;
    amount: number;
    items: string;
    status: "paid" | "pending";
    date: string;
  } | null>(null);
  const [billError, setBillError] = useState<string | null>(null);

  const mutedText = isDark ? "text-slate-400" : "text-slate-500";
  const cardBg = isDark
    ? "bg-slate-950/65 border-slate-800"
    : "bg-slate-50 border-slate-200";
  const inputCls = isDark
    ? "w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-100 text-xs outline-none focus:border-cyan-500"
    : "w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs outline-none focus:border-cyan-500";

  if (!data) {
    return (
      <div className="p-6 flex items-center justify-center flex-1 text-xs text-cyan-400">
        Loading Agentic AI Business Hub...
      </div>
    );
  }

  const togglePaymentMethod = (method: "UPI" | "Cash" | "Card" | "Udhaar") => {
    setSelectedPayments((prev) =>
      prev.includes(method)
        ? prev.filter((m) => m !== method)
        : [...prev, method]
    );
  };

  const handleCreateShop = async (e: React.FormEvent) => {
    e.preventDefault();
    setShopError(null);
    setShopStatus(null);
    if (selectedPayments.length === 0) {
      setShopError("Select at least UPI or Cash.");
      return;
    }
    setCreatingShop(true);
    try {
      const res = await fetch("/api/business/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: shopName,
          category: shopCategory,
          ownerName,
          email: shopEmail,
          phone: shopPhone,
          address: shopAddress,
          paymentMethods: selectedPayments,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        business?: { id: string; name: string };
      };
      if (!res.ok || !json.business) {
        setShopError(json.error || "Could not create shop.");
        return;
      }
      setShopStatus(`Created "${json.business.name}" and switched to it!`);
      setShopName("");
      setOwnerName("");
      setShopEmail("");
      setShopPhone("");
      setShopAddress("");
      onSelectBusiness(json.business.id);
    } catch (err) {
      setShopError(err instanceof Error ? err.message : "Network error.");
    } finally {
      setCreatingShop(false);
    }
  };

  const billSubtotal = Math.max(0, billUnitPrice) * Math.max(1, billQty);
  const billGstAmount = Math.round((billSubtotal * billGstRate) / 100);
  const billTotal = billSubtotal + billGstAmount;

  const handleCreateGstBill = async (e: React.FormEvent) => {
    e.preventDefault();
    setBillError(null);
    setCreatingBill(true);
    try {
      const res = await fetch("/api/business/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId: data.business.id,
          customerName: billCustomer || "Walk-in Customer",
          items: [
            {
              name: billItemName || "Store Item",
              unitPrice: Number(billUnitPrice),
              quantity: Number(billQty),
            },
          ],
          gstRate: billGstRate,
          paymentMethod: billPaymentMethod,
          status: billPaymentMethod === "Udhaar" ? "unpaid" : "paid",
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        invoice?: {
          invoiceNumber: string;
          customerName: string;
          totalAmount: number;
          status: string;
        };
      };
      if (!res.ok || !json.invoice) {
        setBillError(json.error || "Failed to create GST bill.");
        return;
      }
      setCreatedBill({
        id: json.invoice.invoiceNumber,
        customer: json.invoice.customerName,
        amount: json.invoice.totalAmount,
        items: `${billItemName} x${billQty} (GST ${billGstRate}% · ${billPaymentMethod})`,
        status: json.invoice.status === "paid" ? "paid" : "pending",
        date: "Just now",
      });
      await onRefreshDashboard();
    } catch (err) {
      setBillError(err instanceof Error ? err.message : "Network error.");
    } finally {
      setCreatingBill(false);
    }
  };

  const runAutonomousAudit = async () => {
    setRunningAudit(true);
    setAuditSteps([]);

    const steps: AgentStepLog[] = [
      {
        agent: "1. Business Manager Agent",
        status: "Orchestrating",
        finding: `Selected ${data.business.name} (${data.business.category}) at ${data.business.address}.`,
      },
      {
        agent: "2. P&L & Loss Analyst Agent",
        status: "Analyzed Today P&L",
        finding: `Today Income: ₹${data.kpis.todayIncome.toLocaleString("en-IN")} | Today Losses/Expenses: ₹${data.kpis.todayLosses.toLocaleString("en-IN")} | Net Benefit: ₹${data.kpis.todayNetBenefit.toLocaleString("en-IN")}.`,
      },
      {
        agent: "3. Inventory & Supply Agent",
        status: "Checked Stock",
        finding:
          data.kpis.lowStockCount > 0
            ? `Flagged ${data.kpis.lowStockCount} low-stock SKU(s) requiring restock approval.`
            : "All SKUs are above reorder thresholds.",
      },
      {
        agent: "4. Billing & Udhaar Agent",
        status: "Verified Payments",
        finding: `Pending Udhaar: ₹${data.kpis.pendingPayments.toLocaleString("en-IN")}. Accepted modes: ${data.business.paymentMethods.join(", ")}.`,
      },
    ];

    for (const st of steps) {
      await new Promise((r) => setTimeout(r, 220));
      setAuditSteps((prev) => [...prev, st]);
    }
    setRunningAudit(false);
  };

  const marginPct =
    data.kpis.todayIncome > 0
      ? Math.round((data.kpis.todayNetBenefit / data.kpis.todayIncome) * 100)
      : 0;

  return (
    <div className="p-5 flex-1 overflow-y-auto space-y-5">
      {/* 1. FRONT & VISIBLY FIRST: + Create Shop Form */}
      <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-950/15 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold flex items-center gap-2 text-emerald-300">
            <Plus className="h-4 w-4" />
            + Create Shop (New Business Setup)
          </h2>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
            AGENTIC AI BUSINESS
          </span>
        </div>

        {shopError && (
          <div className="p-2 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300">
            {shopError}
          </div>
        )}
        {shopStatus && (
          <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300">
            {shopStatus}
          </div>
        )}

        <form onSubmit={handleCreateShop} className="space-y-2.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className={`block mb-1 ${mutedText}`}>Shop Name</label>
              <input
                required
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="e.g. Sri Lakshmi Supermart"
                className={inputCls}
              />
            </div>
            <div>
              <label className={`block mb-1 ${mutedText}`}>Which Shop (Category)</label>
              <select
                value={shopCategory}
                onChange={(e) => setShopCategory(e.target.value)}
                className={inputCls}
              >
                {SHOP_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} className="text-slate-900">
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              required
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="Owner Name"
              className={inputCls}
            />
            <input
              required
              type="email"
              value={shopEmail}
              onChange={(e) => setShopEmail(e.target.value)}
              placeholder="Email Address"
              className={inputCls}
            />
            <input
              required
              type="text"
              value={shopPhone}
              onChange={(e) => setShopPhone(e.target.value)}
              placeholder="Contact Number (+91 ...)"
              className={inputCls}
            />
          </div>

          <input
            required
            type="text"
            value={shopAddress}
            onChange={(e) => setShopAddress(e.target.value)}
            placeholder="Full Shop Address (Street, City, State, PIN)"
            className={inputCls}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`text-[11px] mr-1 ${mutedText}`}>Payment:</span>
              {(["UPI", "Cash", "Card", "Udhaar"] as const).map((pm) => {
                const active = selectedPayments.includes(pm);
                return (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => togglePaymentMethod(pm)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition ${
                      active
                        ? "bg-cyan-500/20 border-cyan-500 text-cyan-300"
                        : "border-slate-700 bg-slate-950 text-slate-400"
                    }`}
                  >
                    {pm}
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={creatingShop}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-600 text-white font-semibold text-xs hover:brightness-110 transition disabled:opacity-50"
            >
              {creatingShop ? "Creating..." : "Create Shop & Show on Screen"}
            </button>
          </div>
        </form>
      </div>

      {/* 2. Active Shop Card & Example/Created Shop Switcher */}
      <div className={`p-4 rounded-xl border ${cardBg} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Store className="h-4 w-4 text-cyan-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
              Active Shop on Screen
            </span>
          </div>
          <select
            value={activeBusinessId}
            onChange={(e) => onSelectBusiness(e.target.value)}
            aria-label="Select Active Shop"
            className="px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-950 text-slate-100 text-xs"
          >
            {data.businesses.map((shop) => (
              <option key={shop.id} value={shop.id}>
                {shop.name} ({shop.category})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold">
              {data.business.name}{" "}
              <span className="text-[11px] font-normal text-cyan-400">
                · {data.business.category}
              </span>
            </h3>
            <p className={`text-[11px] flex items-center gap-1.5 mt-0.5 ${mutedText}`}>
              <MapPin className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
              {data.business.address}
            </p>
            <p className={`text-[11px] flex flex-wrap items-center gap-3 mt-1 ${mutedText}`}>
              <span>
                Owner: <strong className="text-current">{data.business.ownerName}</strong>
              </span>
              {data.business.email && (
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3 w-3" /> {data.business.email}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Phone className="h-3 w-3" /> {data.business.phone}
              </span>
              <span>GSTIN: {data.business.gstin}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <CreditCard className="h-3.5 w-3.5 text-emerald-400" />
            {data.business.paymentMethods.map((pm) => (
              <span
                key={pm}
                className="text-[10px] font-semibold px-2 py-0.5 rounded-full border border-slate-700 bg-slate-900/70 text-slate-200"
              >
                {pm}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Live GST Bill Creator (Demo Process for Teacher) */}
      <div className={`p-4 rounded-xl border ${cardBg} space-y-3`}>
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-2">
            <FilePlus2 className="h-4 w-4" />
            Create Bill + Add GST (Live Demo)
          </h3>
          <span className="text-[11px] font-semibold text-emerald-400">
            Total: ₹{billTotal.toLocaleString("en-IN")} (incl. {billGstRate}% GST)
          </span>
        </div>

        {billError && (
          <p className="text-xs text-rose-400">{billError}</p>
        )}

        <form onSubmit={handleCreateGstBill} className="space-y-2.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              required
              type="text"
              value={billCustomer}
              onChange={(e) => setBillCustomer(e.target.value)}
              placeholder="Customer Name"
              className={inputCls}
            />
            <input
              required
              type="text"
              value={billItemName}
              onChange={(e) => setBillItemName(e.target.value)}
              placeholder="Item / Product Name"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <label className={`block mb-1 ${mutedText}`}>Price (₹)</label>
              <input
                required
                type="number"
                min={1}
                value={billUnitPrice}
                onChange={(e) => setBillUnitPrice(Number(e.target.value))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={`block mb-1 ${mutedText}`}>Qty</label>
              <input
                required
                type="number"
                min={1}
                value={billQty}
                onChange={(e) => setBillQty(Number(e.target.value))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={`block mb-1 ${mutedText}`}>GST %</label>
              <select
                value={billGstRate}
                onChange={(e) =>
                  setBillGstRate(Number(e.target.value) as 0 | 5 | 12 | 18)
                }
                className={inputCls}
              >
                <option value={0}>0% GST</option>
                <option value={5}>5% GST</option>
                <option value={12}>12% GST</option>
                <option value={18}>18% GST</option>
              </select>
            </div>
            <div>
              <label className={`block mb-1 ${mutedText}`}>Payment</label>
              <select
                value={billPaymentMethod}
                onChange={(e) =>
                  setBillPaymentMethod(
                    e.target.value as "UPI" | "Cash" | "Card" | "Udhaar"
                  )
                }
                className={inputCls}
              >
                {data.business.paymentMethods.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className={`text-[11px] ${mutedText}`}>
              Subtotal: ₹{billSubtotal.toLocaleString("en-IN")} + GST (
              {billGstRate}%): ₹{billGstAmount.toLocaleString("en-IN")} ={" "}
              <strong className="text-emerald-400">
                ₹{billTotal.toLocaleString("en-IN")}
              </strong>
            </span>

            <button
              type="submit"
              disabled={creatingBill}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold hover:brightness-110 transition disabled:opacity-50"
            >
              {creatingBill ? "Creating Bill..." : "Create GST Bill"}
            </button>
          </div>
        </form>

        {createdBill && (
          <div className="p-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <p className="font-bold text-emerald-300">
                Bill Created: {createdBill.id} · ₹
                {createdBill.amount.toLocaleString("en-IN")}
              </p>
              <p className={`text-[11px] ${mutedText}`}>
                {createdBill.customer} · {createdBill.items}
              </p>
            </div>
            <button
              onClick={() => downloadInvoicePdf(createdBill, data.business.name)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-emerald-500/40 text-emerald-300 font-semibold flex items-center gap-1.5 hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF + UPI QR
            </button>
          </div>
        )}
      </div>

      {/* 4. Today Income, Losses & Net Benefit Detail Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className={`p-3 rounded-xl border ${cardBg}`}>
          <p className={`text-[10px] ${mutedText}`}>Today Income</p>
          <p className="text-base font-bold text-emerald-400 flex items-center gap-1 mt-1">
            <TrendingUp className="h-4 w-4" />₹
            {data.kpis.todayIncome.toLocaleString("en-IN")}
          </p>
        </div>
        <div className={`p-3 rounded-xl border ${cardBg}`}>
          <p className={`text-[10px] ${mutedText}`}>Today Loss / Expenses</p>
          <p className="text-base font-bold text-rose-400 flex items-center gap-1 mt-1">
            <TrendingDown className="h-4 w-4" />₹
            {data.kpis.todayLosses.toLocaleString("en-IN")}
          </p>
        </div>
        <div className={`p-3 rounded-xl border ${cardBg}`}>
          <p className={`text-[10px] ${mutedText}`}>Today Net Benefit</p>
          <p
            className={`text-base font-bold mt-1 ${
              data.kpis.todayNetBenefit >= 0 ? "text-cyan-400" : "text-rose-400"
            }`}
          >
            ₹{data.kpis.todayNetBenefit.toLocaleString("en-IN")}
          </p>
        </div>
        <div className={`p-3 rounded-xl border ${cardBg}`}>
          <p className={`text-[10px] ${mutedText}`}>Today Profit Margin</p>
          <p className="text-base font-bold text-amber-400 mt-1">
            {marginPct}%
          </p>
        </div>
      </div>

      {/* 5. Detailed Income vs Losses/Benefits & Payment Method Graphs */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className={`p-4 rounded-xl border ${cardBg}`}>
          <p className="text-xs font-semibold mb-3">
            7-Day Income, Losses & Net Benefit (₹)
          </p>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.revenueVsExpenses}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: "#94a3b8" }} />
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
                <Bar dataKey="revenue" fill="#10b981" name="Income" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" fill="#f43f5e" name="Losses" radius={[4, 4, 0, 0]} />
                <Bar dataKey="profit" fill="#06b6d4" name="Benefit" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={`p-4 rounded-xl border ${cardBg}`}>
          <p className="text-xs font-semibold mb-3">
            Payment Methods (UPI · Cash · Card · Udhaar)
          </p>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.paymentBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="method" tick={{ fontSize: 10, fill: "#94a3b8" }} />
                <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    fontSize: "11px",
                    borderRadius: "8px",
                  }}
                />
                <Bar dataKey="amount" name="Amount (₹)" radius={[6, 6, 0, 0]}>
                  {data.charts.paymentBreakdown.map((entry) => (
                    <Cell
                      key={entry.method}
                      fill={PAYMENT_COLORS[entry.method] || "#3b82f6"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 6. UNIQUE FEATURE: AI Profit Time-Machine (30-Day What-If Simulator) */}
      <ProfitTimeMachine
        data={data}
        onExplainStrategy={(prompt) => onAskAiWithPrompt(prompt)}
        isDark={isDark}
      />

      {/* 7. AGENTIC AI BUSINESS Live Multi-Agent Audit */}
      <div className="p-4 rounded-xl border border-cyan-500/35 bg-cyan-950/20 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-cyan-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
              Agentic AI Business — Multi-Agent Collaborator
            </h3>
          </div>
          <div className="flex gap-2">
            <button
              onClick={runAutonomousAudit}
              disabled={runningAudit}
              className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-xs font-semibold flex items-center gap-1.5 hover:brightness-110 transition disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              {runningAudit ? "Agents Running..." : "Run Autonomous Audit"}
            </button>
            <button
              onClick={() =>
                onAskAiWithPrompt(
                  `Analyze ${data.business.name} today income, losses, and suggest how to increase profit.`
                )
              }
              className="px-3 py-1.5 rounded-lg border border-cyan-500/40 text-cyan-300 text-xs font-semibold hover:bg-cyan-500/15"
            >
              Explain with AI
            </button>
          </div>
        </div>

        {auditSteps.length > 0 && (
          <div className="space-y-2">
            {auditSteps.map((s, idx) => (
              <div
                key={idx}
                className="p-2.5 rounded-lg border border-slate-800 bg-slate-950/75 text-xs flex items-start gap-2"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-cyan-300">{s.agent}</span>{" "}
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                    {s.status}
                  </span>
                  <p className={`text-[11px] mt-0.5 ${mutedText}`}>{s.finding}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 7. Unique Problem Statement & Evaluator Showcase */}
      <div className="p-4 rounded-xl border border-amber-500/35 bg-amber-950/15 space-y-2.5">
        <div className="flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wider">
          <Award className="h-4 w-4" />
          <span>Problem Statement & What Makes This Project Unique</span>
        </div>

        <p className="text-xs leading-relaxed">
          <strong className="text-amber-300">Problem Statement:</strong> Small
          retailers (Grocery, Electronics, Clothing, Boutiques) lose 10–18% of
          monthly profit due to manual billing mistakes, forgotten{" "}
          <em>Udhaar</em> (credit), hidden wastage/spoilage losses, and
          stockouts—and traditional ERP software is too complex and English-only.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
          <div className="p-2.5 rounded-lg border border-slate-800 bg-slate-950/60 flex items-start gap-2">
            <Lightbulb className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-cyan-300">
                1. 100% Agentic Multi-Agent Architecture
              </p>
              <p className={mutedText}>
                Not a simple chatbot: Business Manager delegates to Billing,
                Inventory, P&amp;L Analyst, and Communication agents with real tool
                execution.
              </p>
            </div>
          </div>
          <div className="p-2.5 rounded-lg border border-slate-800 bg-slate-950/60 flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-emerald-300">
                2. Approval-First Financial Guardrails
              </p>
              <p className={mutedText}>
                AI prepares GST invoices, UPI QR codes, restock POs, and
                reminders—requiring owner approval before atomic DB updates.
              </p>
            </div>
          </div>
          <div className="p-2.5 rounded-lg border border-slate-800 bg-slate-950/60 flex items-start gap-2">
            <Bot className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-blue-300">
                3. Multilingual Voice + 3D Character Partner
              </p>
              <p className={mutedText}>
                Talks in English, हिन्दी, &amp; ಕನ್ನಡ with Hinglish POS search
                (cheeni, atta, kalam, copy) and a dedicated JARVIS voice HUD.
              </p>
            </div>
          </div>
          <div className="p-2.5 rounded-lg border border-slate-800 bg-slate-950/60 flex items-start gap-2">
            <Store className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-300">
                4. Multi-Shop Live P&amp;L &amp; Payment Intelligence
              </p>
              <p className={mutedText}>
                Tracks Today Income, Wastage/Operating Losses, Net Benefit, and
                UPI/Cash/Card/Udhaar splits for any custom shop you create.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
