"use client";

import React, { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  DollarSign,
  FilePlus2,
  PackagePlus,
  Receipt,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";

export interface DashboardPayload {
  business: {
    id: string;
    name: string;
    category: string;
    ownerName: string;
    email?: string;
    address: string;
    phone: string;
    gstin: string;
    paymentMethods: Array<"UPI" | "Cash" | "Card" | "Udhaar">;
    currency: string;
    taxRate: number;
  };
  businesses: Array<{
    id: string;
    name: string;
    category: string;
    ownerName?: string;
    address?: string;
    paymentMethods?: Array<"UPI" | "Cash" | "Card" | "Udhaar">;
  }>;
  kpis: {
    totalRevenue: number;
    totalSales: number;
    totalExpenses: number;
    estimatedGrossProfit: number;
    todayIncome: number;
    todayLosses: number;
    todayNetBenefit: number;
    totalOrders: number;
    totalCustomers: number;
    pendingPayments: number;
    lowStockCount: number;
  };
  charts: {
    revenueVsExpenses: Array<{
      day: string;
      revenue: number;
      expenses: number;
      profit: number;
      orders: number;
    }>;
    productPerformance: Array<{
      name: string;
      revenue: number;
      units: number;
    }>;
    paymentBreakdown: Array<{
      method: string;
      amount: number;
      count: number;
    }>;
  };
  alerts: Array<{
    id: string;
    severity: "warning" | "info" | "danger";
    title: string;
    detail: string;
  }>;
  aiInsights: {
    summary: string;
    problems: string;
    opportunities: string;
    inventoryRecommendation: string;
    paymentReminder: string;
  };
  products: Array<{
    id: string;
    sku: string;
    name: string;
    category: string;
    purchasePrice: number;
    unitPrice: number;
    stock: number;
    reorderLevel: number;
  }>;
  customers: Array<{
    id: string;
    name: string;
    phone: string;
    segment: string;
    totalSpent: number;
    outstandingBalance: number;
  }>;
  suppliers: Array<{
    id: string;
    name: string;
    contact: string;
    category: string;
    outstandingPayable: number;
  }>;
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    customerName: string;
    totalAmount: number;
    status: "paid" | "unpaid" | "partial";
    createdAt: string;
    items: Array<{ name: string; quantity: number }>;
  }>;
  expenses: Array<{
    id: string;
    category: string;
    lossType?: string;
    description: string;
    amount: number;
    date: string;
  }>;
  stockMovements: Array<{
    id: string;
    productName: string;
    change: number;
    reason: string;
    createdAt: string;
  }>;
  auditLogs: Array<{
    id: string;
    actor: string;
    action: string;
    summary: string;
    createdAt: string;
  }>;
}

interface AiDashboardViewProps {
  data: DashboardPayload | null;
  loading: boolean;
  error: string | null;
  range: "today" | "7d" | "30d";
  onRangeChange: (r: "today" | "7d" | "30d") => void;
  onRefresh: () => Promise<void>;
  onAskAi: () => void;
  onOpenReports: () => void;
  isDark: boolean;
}

type ModalType = "invoice" | "product" | "customer" | "expense" | null;

export function AiDashboardView({
  data,
  loading,
  error,
  range,
  onRangeChange,
  onRefresh,
  onAskAi,
  onOpenReports,
  isDark,
}: AiDashboardViewProps) {
  const [modal, setModal] = useState<ModalType>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Quick action form states
  const [invCustomer, setInvCustomer] = useState("");
  const [invProductId, setInvProductId] = useState("");
  const [invQty, setInvQty] = useState(1);

  const [prodName, setProdName] = useState("");
  const [prodSku, setProdSku] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [prodStock, setProdStock] = useState("20");

  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");

  const [expCategory, setExpCategory] = useState("Operations");
  const [expDesc, setExpDesc] = useState("");
  const [expAmount, setExpAmount] = useState("");

  const mutedText = isDark ? "text-slate-400" : "text-slate-500";
  const cardBg = isDark
    ? "bg-slate-950/65 border-slate-800"
    : "bg-slate-50 border-slate-200";

  if (loading && !data) {
    return (
      <div className="p-6 flex items-center justify-center flex-1 text-xs text-cyan-400">
        Loading live business analytics from backend...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="p-6 flex flex-col items-center justify-center flex-1 text-xs text-rose-400 gap-2">
        <p>{error}</p>
        <button
          onClick={() => onRefresh()}
          className="px-3 py-1.5 rounded-lg bg-cyan-500/20 text-cyan-300"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const businessId = data.business.id;

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      let res: Response;
      if (modal === "invoice") {
        const chosenProd = invProductId || data.products[0]?.id;
        res = await fetch("/api/business/invoices", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            businessId,
            customerName: invCustomer || data.customers[0]?.name || "Walk-in",
            items: [{ productId: chosenProd, quantity: invQty }],
            status: "paid",
          }),
        });
      } else if (modal === "product") {
        res = await fetch("/api/business/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            businessId,
            name: prodName,
            sku: prodSku,
            unitPrice: Number(prodPrice),
            stock: Number(prodStock),
          }),
        });
      } else if (modal === "customer") {
        res = await fetch("/api/business/customers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            businessId,
            name: custName,
            phone: custPhone,
          }),
        });
      } else {
        res = await fetch("/api/business/expenses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            businessId,
            category: expCategory,
            description: expDesc,
            amount: Number(expAmount),
          }),
        });
      }

      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(json.error || "Action failed.");
        return;
      }

      setModal(null);
      setProdName("");
      setProdSku("");
      setProdPrice("");
      setCustName("");
      setCustPhone("");
      setExpDesc("");
      setExpAmount("");
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const kpiCards = [
    {
      label: "Total Revenue",
      value: `₹${data.kpis.totalRevenue.toLocaleString("en-IN")}`,
      icon: DollarSign,
      color: "text-cyan-400",
    },
    {
      label: "Paid Sales",
      value: `₹${data.kpis.totalSales.toLocaleString("en-IN")}`,
      icon: TrendingUp,
      color: "text-emerald-400",
    },
    {
      label: "Total Expenses",
      value: `₹${data.kpis.totalExpenses.toLocaleString("en-IN")}`,
      icon: Wallet,
      color: "text-rose-400",
    },
    {
      label: "Est. Gross Profit",
      value: `₹${data.kpis.estimatedGrossProfit.toLocaleString("en-IN")}`,
      icon: ArrowUpRight,
      color: "text-emerald-400",
    },
    {
      label: "Total Orders",
      value: String(data.kpis.totalOrders),
      icon: ShoppingBag,
      color: "text-blue-400",
    },
    {
      label: "Total Customers",
      value: String(data.kpis.totalCustomers),
      icon: Users,
      color: "text-indigo-400",
    },
    {
      label: "Pending Payments",
      value: `₹${data.kpis.pendingPayments.toLocaleString("en-IN")}`,
      icon: Receipt,
      color: "text-amber-400",
    },
    {
      label: "Low-Stock Items",
      value: String(data.kpis.lowStockCount),
      icon: AlertTriangle,
      color: data.kpis.lowStockCount > 0 ? "text-amber-400" : "text-emerald-400",
    },
  ];

  return (
    <div className="p-5 flex-1 overflow-y-auto space-y-5 relative">
      {/* Header + Date Range Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold">
            BizPilot AI Control Panel · {data.business.name}
          </h2>
          <p className={`text-xs ${mutedText}`}>
            {data.business.category} · Live backend database metrics
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl border border-slate-800 bg-slate-950/60 text-xs">
          {(
            [
              { id: "today", label: "Today" },
              { id: "7d", label: "7 Days" },
              { id: "30d", label: "30 Days" },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              onClick={() => onRangeChange(r.id)}
              className={`px-2.5 py-1 rounded-lg font-medium transition ${
                range === r.id
                  ? "bg-cyan-500/20 text-cyan-400"
                  : `${mutedText} hover:text-slate-200`
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* 8 Dynamic KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className={`p-3 rounded-xl border ${cardBg}`}>
              <div className="flex items-center justify-between">
                <span className={`text-[10px] ${mutedText}`}>{kpi.label}</span>
                <Icon className={`h-3.5 w-3.5 ${kpi.color}`} />
              </div>
              <p className={`text-sm sm:text-base font-bold mt-1 ${kpi.color}`}>
                {kpi.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Functional Quick Actions */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setModal("invoice")}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 text-xs font-semibold hover:bg-cyan-500/25 transition"
        >
          <FilePlus2 className="h-3.5 w-3.5" />
          Create Invoice
        </button>
        <button
          onClick={() => setModal("product")}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-700 hover:border-cyan-500/40 text-xs font-medium transition"
        >
          <PackagePlus className="h-3.5 w-3.5 text-emerald-400" />
          Add Product
        </button>
        <button
          onClick={() => setModal("customer")}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-700 hover:border-cyan-500/40 text-xs font-medium transition"
        >
          <UserPlus className="h-3.5 w-3.5 text-blue-400" />
          Add Customer
        </button>
        <button
          onClick={() => setModal("expense")}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-700 hover:border-cyan-500/40 text-xs font-medium transition"
        >
          <Wallet className="h-3.5 w-3.5 text-rose-400" />
          Record Expense
        </button>
        <button
          onClick={onOpenReports}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-700 hover:border-cyan-500/40 text-xs font-medium transition"
        >
          <TrendingUp className="h-3.5 w-3.5 text-amber-400" />
          View Reports
        </button>
        <button
          onClick={onAskAi}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white text-xs font-semibold hover:brightness-110 transition"
        >
          <Bot className="h-3.5 w-3.5" />
          Ask 3D AI
        </button>
      </div>

      {/* Recharts Analytics */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className={`p-4 rounded-xl border ${cardBg}`}>
          <p className="text-xs font-semibold mb-3">
            Revenue vs. Expenses (7 Days)
          </p>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.charts.revenueVsExpenses}>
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
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#06b6d4"
                  fill="#06b6d4"
                  fillOpacity={0.2}
                  name="Revenue (₹)"
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  stroke="#f43f5e"
                  fill="#f43f5e"
                  fillOpacity={0.18}
                  name="Expenses (₹)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={`p-4 rounded-xl border ${cardBg}`}>
          <p className="text-xs font-semibold mb-3">
            Top Product Performance (₹)
          </p>
          <div className="h-44 w-full">
            {data.charts.productPerformance.length === 0 ? (
              <div className={`h-full flex items-center justify-center text-xs ${mutedText}`}>
                No product sales in this period yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.charts.productPerformance.slice(0, 5)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#94a3b8" }} />
                  <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      fontSize: "11px",
                      borderRadius: "8px",
                    }}
                  />
                  <Bar dataKey="revenue" fill="#3b82f6" radius={[6, 6, 0, 0]} name="Revenue (₹)" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Your AI Business Insights & Smart Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className={`p-4 rounded-xl border ${cardBg} space-y-2`}>
          <div className="flex items-center gap-2 text-cyan-400 font-semibold text-xs">
            <Sparkles className="h-4 w-4" />
            <span>Your AI Business Insights</span>
          </div>
          <p className="text-xs leading-relaxed">{data.aiInsights.summary}</p>
          <ul className={`text-[11px] space-y-1.5 ${mutedText}`}>
            <li>
              <strong className="text-amber-400">Attention:</strong>{" "}
              {data.aiInsights.problems}
            </li>
            <li>
              <strong className="text-emerald-400">Opportunity:</strong>{" "}
              {data.aiInsights.opportunities}
            </li>
            <li>
              <strong className="text-cyan-400">Inventory:</strong>{" "}
              {data.aiInsights.inventoryRecommendation}
            </li>
            <li>
              <strong className="text-indigo-400">Payments:</strong>{" "}
              {data.aiInsights.paymentReminder}
            </li>
          </ul>
        </div>

        <div className={`p-4 rounded-xl border ${cardBg} space-y-2`}>
          <p className="text-xs font-semibold">Smart Alerts & Activity</p>
          <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
            {data.alerts.length === 0 ? (
              <p className={`text-xs ${mutedText}`}>All systems healthy.</p>
            ) : (
              data.alerts.map((al) => (
                <div
                  key={al.id}
                  className="p-2 rounded-lg border border-slate-800/80 bg-slate-900/50 text-[11px]"
                >
                  <p
                    className={`font-semibold ${
                      al.severity === "danger"
                        ? "text-rose-400"
                        : al.severity === "warning"
                        ? "text-amber-400"
                        : "text-cyan-400"
                    }`}
                  >
                    {al.title}
                  </p>
                  <p className={mutedText}>{al.detail}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick Action Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl ${
              isDark
                ? "bg-slate-900 border-slate-700 text-slate-100"
                : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold capitalize">
                {modal === "invoice"
                  ? "Create New Invoice"
                  : modal === "product"
                  ? "Add Inventory Product"
                  : modal === "customer"
                  ? "Register Customer"
                  : "Record Business Expense"}
              </h3>
              <button onClick={() => setModal(null)} className={mutedText}>
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-3 p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300">
                {formError}
              </div>
            )}

            <form onSubmit={handleQuickSubmit} className="space-y-3 text-xs">
              {modal === "invoice" && (
                <>
                  <div>
                    <label className={`block mb-1 ${mutedText}`}>Customer Name</label>
                    <input
                      type="text"
                      value={invCustomer}
                      onChange={(e) => setInvCustomer(e.target.value)}
                      placeholder={data.customers[0]?.name || "Rahul Sharma"}
                      className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-100"
                    />
                  </div>
                  <div>
                    <label className={`block mb-1 ${mutedText}`}>Product</label>
                    <select
                      value={invProductId || data.products[0]?.id || ""}
                      onChange={(e) => setInvProductId(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-100"
                    >
                      {data.products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (₹{p.unitPrice} · Stock: {p.stock})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={`block mb-1 ${mutedText}`}>Quantity</label>
                    <input
                      type="number"
                      min={1}
                      value={invQty}
                      onChange={(e) => setInvQty(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-100"
                    />
                  </div>
                </>
              )}

              {modal === "product" && (
                <>
                  <input
                    required
                    type="text"
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="Product Name (e.g. Sticky Notes Pack)"
                    className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-100"
                  />
                  <input
                    type="text"
                    value={prodSku}
                    onChange={(e) => setProdSku(e.target.value)}
                    placeholder="SKU (optional, e.g. ST-505)"
                    className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-100"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      type="number"
                      min={1}
                      value={prodPrice}
                      onChange={(e) => setProdPrice(e.target.value)}
                      placeholder="Selling Price (₹)"
                      className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-100"
                    />
                    <input
                      required
                      type="number"
                      min={0}
                      value={prodStock}
                      onChange={(e) => setProdStock(e.target.value)}
                      placeholder="Initial Stock"
                      className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-100"
                    />
                  </div>
                </>
              )}

              {modal === "customer" && (
                <>
                  <input
                    required
                    type="text"
                    value={custName}
                    onChange={(e) => setCustName(e.target.value)}
                    placeholder="Customer Full Name"
                    className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-100"
                  />
                  <input
                    required
                    type="text"
                    value={custPhone}
                    onChange={(e) => setCustPhone(e.target.value)}
                    placeholder="Phone (+91 ...)"
                    className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-100"
                  />
                </>
              )}

              {modal === "expense" && (
                <>
                  <input
                    required
                    type="text"
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value)}
                    placeholder="Category (e.g. Rent, Delivery, Electricity)"
                    className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-100"
                  />
                  <input
                    type="text"
                    value={expDesc}
                    onChange={(e) => setExpDesc(e.target.value)}
                    placeholder="Description"
                    className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-100"
                  />
                  <input
                    required
                    type="number"
                    min={1}
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    placeholder="Amount (₹)"
                    className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-100"
                  />
                </>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold hover:brightness-110 transition disabled:opacity-50"
              >
                {submitting ? "Saving to database..." : "Save & Update Dashboard"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
