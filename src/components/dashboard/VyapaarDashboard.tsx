"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  Bell,
  Bot,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Database,
  Download,
  FileText,
  Globe,
  History,
  LayoutDashboard,
  MessageSquare,
  Mic,
  MicOff,
  Moon,
  Package,
  Palette,
  Search,
  Send,
  Settings,
  ShieldAlert,
  Sparkles,
  Square,
  Store,
  Sun,
  TrendingUp,
  Truck,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  XCircle,
  Zap,
} from "lucide-react";
import { AvatarScene } from "@/components/avatar/AvatarScene";
import {
  AiDashboardView,
  DashboardPayload,
} from "@/components/dashboard/AiDashboardView";
import { AgenticBusinessHub } from "@/components/dashboard/AgenticBusinessHub";
import { WhatsAppSimulatorView } from "@/components/dashboard/WhatsAppSimulatorView";
import {
  ApprovalsInboxView,
  AutonomyLevel,
  PendingApprovalItem,
} from "@/components/dashboard/ApprovalsInboxView";
import {
  analyzeInventoryItem,
  matchesProductQuery,
} from "@/lib/businessIntelligence";
import { DEMO_BUSINESS_SNAPSHOT } from "@/data/demoBusinessData";
import { useVoiceAssistant } from "@/hooks/useVoiceAssistant";
import { downloadInvoicePdf } from "@/lib/invoicePdf";
import { isSupabaseConfigured } from "@/lib/supabaseClient";
import {
  ActivityLogEntry,
  AvatarAppearance,
  AvatarState,
  BusinessSnapshot,
  ChatMessage,
  DetectedLanguage,
  InvoicePreview,
  LANGUAGE_OPTIONS,
  PaymentReminderDraft,
  RestockSuggestion,
  SupportedLanguage,
} from "@/types/vyapaar";

type ActiveTab =
  | "room"
  | "agentic"
  | "dashboard"
  | "billing"
  | "inventory"
  | "customers"
  | "suppliers"
  | "expenses"
  | "whatsapp"
  | "approvals"
  | "analytics"
  | "automation"
  | "activity"
  | "settings";

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  hiLabel: string;
  icon: typeof Bot;
  badge: string;
}> = [
  { id: "room", label: "3D AI Manager", hiLabel: "3D AI मैनेजर", icon: Bot, badge: "Live" },
  { id: "agentic", label: "Agentic Business", hiLabel: "एजेंटिक AI बिजनेस", icon: Store, badge: "Unique" },
  { id: "dashboard", label: "AI Dashboard", hiLabel: "AI डैशबोर्ड", icon: LayoutDashboard, badge: "KPIs" },
  { id: "billing", label: "Billing & POS", hiLabel: "बिलिंग और POS", icon: FileText, badge: "QR" },
  { id: "inventory", label: "Inventory", hiLabel: "इन्वेंटरी", icon: Package, badge: "AI" },
  { id: "customers", label: "Customers & Udhaar", hiLabel: "ग्राहक और उधार", icon: Users, badge: "DB" },
  { id: "suppliers", label: "Suppliers", hiLabel: "सप्लायर", icon: Truck, badge: "DB" },
  { id: "expenses", label: "Expenses", hiLabel: "खर्च", icon: Wallet, badge: "DB" },
  { id: "whatsapp", label: "WhatsApp Sim", hiLabel: "व्हाट्सएप", icon: MessageSquare, badge: "Sim" },
  { id: "approvals", label: "Approval Inbox", hiLabel: "अप्रूवल इनबॉक्स", icon: ShieldAlert, badge: "Gate" },
  { id: "analytics", label: "Sales & Reports", hiLabel: "बिक्री रिपोर्ट", icon: TrendingUp, badge: "CSV" },
  { id: "automation", label: "Automation", hiLabel: "ऑटोमेशन", icon: Zap, badge: "Rules" },
  { id: "activity", label: "AI Activity", hiLabel: "AI गतिविधि", icon: History, badge: "Logs" },
  { id: "settings", label: "Settings", hiLabel: "सेटिंग्स", icon: Settings, badge: "Prefs" },
];

const QUICK_PROMPTS: Array<{ label: string; lang: string; text: string }> = [
  { label: "Today's Sales", lang: "EN", text: "How much did I sell today?" },
  {
    label: "Invoice for Rahul",
    lang: "EN",
    text: "Create an invoice for Rahul for 10 Notebooks",
  },
  {
    label: "Restock Check",
    lang: "EN",
    text: "Check low stock and prepare a restock suggestion",
  },
  {
    label: "Remind Priya (HI)",
    lang: "HI",
    text: "प्रिया नायर के लिए पेमेंट रिमाइंडर ड्राफ्ट करें",
  },
  { label: "ಇವತ್ತಿನ ಮಾರಾಟ", lang: "KN", text: "ಇವತ್ತಿನ ಮಾರಾಟ ಎಷ್ಟು?" },
];

const WEEKLY_SERIES = [
  { day: "Mon", sales: 9200 },
  { day: "Tue", sales: 11400 },
  { day: "Wed", sales: 10800 },
  { day: "Thu", sales: 13900 },
  { day: "Fri", sales: 12100 },
  { day: "Sat", sales: 8500 },
  { day: "Today", sales: 12500 },
];

const STATE_BADGES: Record<
  AvatarState,
  { label: string; colorClass: string }
> = {
  idle: {
    label: "Idle · Ready",
    colorClass: "bg-slate-500/20 text-slate-300 border-slate-500/30",
  },
  greeting: {
    label: "Greeting",
    colorClass: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  },
  listening: {
    label: "Listening...",
    colorClass: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
  },
  thinking: {
    label: "Analyzing...",
    colorClass: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  },
  speaking: {
    label: "Speaking",
    colorClass: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  },
  explaining: {
    label: "Explaining",
    colorClass: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
  },
  happy: {
    label: "Celebrating",
    colorClass: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  },
  warning: {
    label: "Attention",
    colorClass: "bg-rose-500/20 text-rose-300 border-rose-500/30",
  },
};

const INITIAL_GREETING =
  "Hello! Welcome back. How is your business going today? I'm here to help you manage everything.";

export function VyapaarDashboard() {
  const [isDark, setIsDark] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>("room");
  const [avatarState, setAvatarState] = useState<AvatarState>("greeting");
  const [preferredLanguage, setPreferredLanguage] =
    useState<SupportedLanguage>("auto");
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [apiKeyMissing, setApiKeyMissing] = useState(false);
  const [showStudio, setShowStudio] = useState(false);
  const [showDemoGuide, setShowDemoGuide] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [automations, setAutomations] = useState({
    dailyBriefing: true,
    lowStockAlerts: true,
    autoDraftReminders: false,
  });

  const [businessData, setBusinessData] = useState<BusinessSnapshot>(
    DEMO_BUSINESS_SNAPSHOT
  );

  const [activeBusinessId, setActiveBusinessId] = useState("biz-1");
  const [dashboardRange, setDashboardRange] = useState<"today" | "7d" | "30d">(
    "30d"
  );
  const [dashboardData, setDashboardData] = useState<DashboardPayload | null>(
    null
  );
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentDateLabel, setCurrentDateLabel] = useState("");
  const [uiLang, setUiLang] = useState<"en" | "hi">("en");
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [autonomy, setAutonomy] = useState<AutonomyLevel>("Balanced");
  const [pendingApprovals, setPendingApprovals] = useState<
    PendingApprovalItem[]
  >([
    {
      id: "apr-1",
      agent: "Inventory Agent",
      title: "Restock PO: Blue Gel Pens & A4 Paper",
      detail: "Auto-generated reorder draft for 2 low-stock SKUs.",
      amountLabel: "₹8,640",
      status: "pending",
    },
    {
      id: "apr-2",
      agent: "Communication Agent",
      title: "WhatsApp Reminder: Priya Nair",
      detail: "Polite UPI reminder for overdue invoice INV-2026-042.",
      amountLabel: "₹5,100",
      status: "pending",
    },
  ]);

  useEffect(() => {
    setCurrentDateLabel(
      new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    );
  }, []);

  const fetchDashboard = useCallback(async () => {
    setDashboardLoading(true);
    setDashboardError(null);
    try {
      const res = await fetch(
        `/api/business/dashboard?businessId=${encodeURIComponent(
          activeBusinessId
        )}&range=${dashboardRange}`
      );
      if (!res.ok) throw new Error("Failed to load dashboard metrics");
      const json = (await res.json()) as DashboardPayload;
      setDashboardData(json);

      // Sync AI Business Manager context with live DB metrics
      setBusinessData((prev) => ({
        ...prev,
        businessName: json.business.name,
        todaySales: json.kpis.totalSales,
        weeklySales: json.kpis.totalRevenue,
        monthlyRevenue: json.kpis.totalRevenue,
        todayExpenses: json.kpis.totalExpenses,
        pendingReceivables: json.kpis.pendingPayments,
        totalInventoryUnits: json.products.reduce((s, p) => s + p.stock, 0),
        products: json.products.map((p) => ({
          sku: p.sku,
          name: p.name,
          stock: p.stock,
          reorderLevel: p.reorderLevel,
          unitPrice: p.unitPrice,
        })),
        lowStockProducts: json.products
          .filter((p) => p.stock <= p.reorderLevel)
          .map((p) => ({
            sku: p.sku,
            name: p.name,
            stock: p.stock,
            reorderLevel: p.reorderLevel,
            unitPrice: p.unitPrice,
          })),
        customers: json.customers.map((c) => ({
          id: c.id,
          name: c.name,
          phone: c.phone,
          totalSpent: c.totalSpent,
          outstandingBalance: c.outstandingBalance,
        })),
        recentInvoices: json.invoices.slice(0, 6).map((inv) => ({
          id: inv.invoiceNumber,
          customer: inv.customerName,
          amount: inv.totalAmount,
          status: inv.status === "paid" ? "paid" : "pending",
          items: inv.items.map((i) => `${i.name} x${i.quantity}`).join(", "),
          date: new Date(inv.createdAt).toLocaleDateString("en-IN"),
        })),
      }));
    } catch (err) {
      setDashboardError(
        err instanceof Error ? err.message : "Unable to fetch dashboard."
      );
    } finally {
      setDashboardLoading(false);
    }
  }, [activeBusinessId, dashboardRange]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>([
    {
      id: "log-init",
      agent: "Business Manager Agent",
      action: "SESSION_STARTED",
      summary: "Loaded Bharat Traders & Stationery demonstration snapshot.",
      timestamp: "Just now",
      approved: true,
    },
  ]);

  const [appearance, setAppearance] = useState<AvatarAppearance>({
    gender: "male",
    skinTone: "#f1be9e",
    suitColor: "#c95c2b",
    tieColor: "#5ea4cf",
    hairColor: "#6b3822",
    glbUrl: "",
  });

  const activeVoice = appearance.gender === "female" ? "nova" : "ash";

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      role: "assistant",
      content: INITIAL_GREETING,
      language: "en",
      avatarState: "greeting",
      timestamp: "Just now",
      suggestedFollowUps: [
        "Show me today's sales",
        "Create an invoice for Rahul for 10 Notebooks",
        "Check low stock and prepare a restock suggestion",
      ],
    },
  ]);

  const supabaseReady = isSupabaseConfigured();
  const chatEndRef = useRef<HTMLDivElement>(null);
  const handleSendRef = useRef<(text: string) => void>(() => {});

  const {
    isListening,
    isSpeaking,
    interimTranscript,
    speechEnergy,
    voiceError,
    speechSupported,
    voiceEngine,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  } = useVoiceAssistant({
    onFinalTranscript: (transcript) => {
      handleSendRef.current(transcript);
    },
  });

  const appendActivityLog = useCallback(
    (agent: string, action: string, summary: string, approved: boolean) => {
      setActivityLogs((prev) => [
        {
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          agent,
          action,
          summary,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          approved,
        },
        ...prev,
      ]);
    },
    []
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAvatarState((prev) => (prev === "greeting" ? "idle" : prev));
    }, 3200);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  useEffect(() => {
    if (isListening) {
      setAvatarState("listening");
    } else if (!isSending && !isSpeaking) {
      setAvatarState("idle");
    }
  }, [isListening, isSending, isSpeaking]);

  const handleApproveInvoice = useCallback(
    (messageId: string, preview: InvoicePreview) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId && m.invoicePreview
            ? {
                ...m,
                invoicePreview: { ...m.invoicePreview, status: "approved" },
              }
            : m
        )
      );

      setBusinessData((prev) => {
        const updatedProducts = prev.products.map((prod) => {
          const soldItem = preview.items.find((i) => i.sku === prod.sku);
          if (!soldItem) return prod;
          return { ...prod, stock: Math.max(0, prod.stock - soldItem.quantity) };
        });

        const totalUnits = updatedProducts.reduce((s, p) => s + p.stock, 0);
        const lowStock = updatedProducts.filter((p) => p.stock <= p.reorderLevel);

        return {
          ...prev,
          todaySales: prev.todaySales + preview.totalAmount,
          weeklySales: prev.weeklySales + preview.totalAmount,
          monthlyRevenue: prev.monthlyRevenue + preview.totalAmount,
          products: updatedProducts,
          totalInventoryUnits: totalUnits,
          lowStockProducts: lowStock,
          recentInvoices: [
            {
              id: preview.id,
              customer: preview.customerName,
              amount: preview.totalAmount,
              status: "paid",
              items: preview.items
                .map((i) => `${i.name} x${i.quantity}`)
                .join(", "),
              date: "Just now",
            },
            ...prev.recentInvoices,
          ],
        };
      });

      appendActivityLog(
        "Billing Agent",
        "INVOICE_CREATED",
        `Created ${preview.id} for ${preview.customerName} (₹${preview.totalAmount.toLocaleString("en-IN")}) and updated inventory.`,
        true
      );

      const confirmText = `Invoice ${preview.id} for ${preview.customerName} (₹${preview.totalAmount.toLocaleString("en-IN")}) has been created and inventory has been updated.`;
      setAvatarState("happy");
      setMessages((prev) => [
        ...prev,
        {
          id: `confirm-${Date.now()}`,
          role: "assistant",
          content: confirmText,
          language: "en",
          avatarState: "happy",
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);

      if (voiceEnabled) {
        speak(confirmText, "en", () => setAvatarState("idle"), activeVoice);
      } else {
        window.setTimeout(() => setAvatarState("idle"), 2600);
      }
    },
    [activeVoice, appendActivityLog, speak, voiceEnabled]
  );

  const handleCancelInvoice = useCallback(
    (messageId: string) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId && m.invoicePreview
            ? {
                ...m,
                invoicePreview: { ...m.invoicePreview, status: "cancelled" },
              }
            : m
        )
      );
      appendActivityLog(
        "Billing Agent",
        "INVOICE_CANCELLED",
        "User cancelled invoice preview before creation.",
        false
      );
    },
    [appendActivityLog]
  );

  const handleApproveRestock = useCallback(
    (messageId: string, suggestion: RestockSuggestion) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId && m.restockSuggestion
            ? {
                ...m,
                restockSuggestion: { ...m.restockSuggestion, status: "approved" },
              }
            : m
        )
      );

      setBusinessData((prev) => {
        const updatedProducts = prev.products.map((prod) => {
          const item = suggestion.items.find((i) => i.sku === prod.sku);
          if (!item) return prod;
          return { ...prod, stock: prod.stock + item.suggestedAddQty };
        });

        return {
          ...prev,
          todayExpenses: prev.todayExpenses + suggestion.totalEstimatedCost,
          products: updatedProducts,
          totalInventoryUnits: updatedProducts.reduce((s, p) => s + p.stock, 0),
          lowStockProducts: updatedProducts.filter(
            (p) => p.stock <= p.reorderLevel
          ),
        };
      });

      appendActivityLog(
        "Inventory Agent",
        "RESTOCK_APPROVED",
        `Restocked ${suggestion.items.length} low-stock items (Est. ₹${suggestion.totalEstimatedCost.toLocaleString("en-IN")}).`,
        true
      );

      const confirmText = `Restock order ${suggestion.id} approved! Your inventory levels are now replenished.`;
      setAvatarState("happy");
      setMessages((prev) => [
        ...prev,
        {
          id: `rst-${Date.now()}`,
          role: "assistant",
          content: confirmText,
          language: "en",
          avatarState: "happy",
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);

      if (voiceEnabled) {
        speak(confirmText, "en", () => setAvatarState("idle"), activeVoice);
      }
    },
    [activeVoice, appendActivityLog, speak, voiceEnabled]
  );

  const handleCancelRestock = useCallback((messageId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId && m.restockSuggestion
          ? {
              ...m,
              restockSuggestion: { ...m.restockSuggestion, status: "cancelled" },
            }
          : m
      )
    );
  }, []);

  const handleApproveReminder = useCallback(
    (messageId: string, reminder: PaymentReminderDraft) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId && m.paymentReminder
            ? {
                ...m,
                paymentReminder: { ...m.paymentReminder, status: "sent" },
              }
            : m
        )
      );
      appendActivityLog(
        "Communication Agent",
        "PAYMENT_REMINDER_APPROVED",
        `Approved ${reminder.language.toUpperCase()} payment reminder for ${reminder.customerName} (₹${reminder.amountDue.toLocaleString("en-IN")}).`,
        true
      );
    },
    [appendActivityLog]
  );

  const handleCopyReminder = useCallback((id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  }, []);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || isSending) return;

      stopSpeaking();
      setInputText("");
      setApiKeyMissing(false);

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content: trimmed,
        language:
          preferredLanguage === "hi" || preferredLanguage === "kn"
            ? preferredLanguage
            : "en",
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsSending(true);
      setAvatarState("thinking");

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: trimmed,
            preferredLanguage,
            businessSnapshot: businessData,
            history: messages.slice(-6).map((m) => ({
              role: m.role,
              content: m.content,
            })),
          }),
        });

        const data = (await res.json()) as {
          error?: string;
          message?: string;
          reply?: string;
          language?: DetectedLanguage;
          avatarState?: AvatarState;
          suggestedFollowUps?: string[];
          invoicePreview?: InvoicePreview;
          restockSuggestion?: RestockSuggestion;
          paymentReminder?: PaymentReminderDraft;
        };

        if (!res.ok) {
          if (data.error === "OPENAI_API_KEY_MISSING") {
            setApiKeyMissing(true);
          }
          setAvatarState("warning");
          setMessages((prev) => [
            ...prev,
            {
              id: `err-${Date.now()}`,
              role: "assistant",
              content:
                data.message ||
                "Unable to reach the AI service right now. Please check your configuration.",
              language: "en",
              avatarState: "warning",
              timestamp: new Date().toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              }),
            },
          ]);
          return;
        }

        const replyText = data.reply ?? "";
        const detectedLang: DetectedLanguage = data.language ?? "en";
        const nextState: AvatarState = data.avatarState ?? "speaking";

        setMessages((prev) => [
          ...prev,
          {
            id: `ai-${Date.now()}`,
            role: "assistant",
            content: replyText,
            language: detectedLang,
            avatarState: nextState,
            timestamp: new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
            suggestedFollowUps: data.suggestedFollowUps,
            invoicePreview: data.invoicePreview,
            restockSuggestion: data.restockSuggestion,
            paymentReminder: data.paymentReminder,
          },
        ]);

        setAvatarState(nextState);
        if (voiceEnabled && replyText) {
          speak(
            replyText,
            detectedLang,
            () => {
              setAvatarState("idle");
            },
            activeVoice
          );
        } else {
          window.setTimeout(() => setAvatarState("idle"), 2600);
        }
      } catch (error) {
        setAvatarState("warning");
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: "assistant",
            content:
              error instanceof Error
                ? `Network error: ${error.message}`
                : "Network error while contacting VyapaarAI.",
            language: "en",
            avatarState: "warning",
            timestamp: new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
          },
        ]);
      } finally {
        setIsSending(false);
      }
    },
    [
      businessData,
      isSending,
      messages,
      preferredLanguage,
      speak,
      stopSpeaking,
      voiceEnabled,
      activeVoice,
    ]
  );

  useEffect(() => {
    handleSendRef.current = sendMessage;
  }, [sendMessage]);

  const themeBg = isDark
    ? "bg-slate-950 text-slate-100"
    : "bg-slate-50 text-slate-900";
  const panelBg = isDark
    ? "bg-slate-900/70 border-slate-800/80 backdrop-blur-xl"
    : "bg-white/85 border-slate-200 backdrop-blur-xl shadow-sm";
  const mutedText = isDark ? "text-slate-400" : "text-slate-500";

  const estimatedProfit = Math.max(
    0,
    businessData.todaySales - businessData.todayExpenses
  );

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-300 ${themeBg}`}>
      {/* Top Header */}
      <header
        className={`h-14 px-4 lg:px-6 border-b flex items-center justify-between ${
          isDark
            ? "border-slate-800/80 bg-slate-950/80"
            : "border-slate-200 bg-white/80"
        } backdrop-blur-md sticky top-0 z-30`}
      >
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-cyan-500/20">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold tracking-tight text-base">
                BizPilot AI
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                VyapaarAI 3D
              </span>
            </div>
            <p className={`text-[11px] ${mutedText}`}>
              {dashboardData?.business.category || "General Retail"}
              {currentDateLabel ? ` · ${currentDateLabel}` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Business Switcher */}
          {dashboardData && dashboardData.businesses.length > 0 && (
            <div
              className={`hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs ${
                isDark
                  ? "border-slate-800 bg-slate-900 text-slate-200"
                  : "border-slate-200 bg-white text-slate-800"
              }`}
            >
              <Building2 className="h-3.5 w-3.5 text-cyan-400" />
              <select
                value={activeBusinessId}
                onChange={(e) => setActiveBusinessId(e.target.value)}
                aria-label="Switch Business"
                className="bg-transparent outline-none text-xs font-medium cursor-pointer"
              >
                {dashboardData.businesses.map((b) => (
                  <option key={b.id} value={b.id} className="text-slate-900">
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Global Search */}
          <div
            className={`hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs ${
              isDark
                ? "border-slate-800 bg-slate-900 text-slate-200"
                : "border-slate-200 bg-white text-slate-800"
            }`}
          >
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search invoices, SKUs..."
              className="bg-transparent outline-none w-36 text-xs"
            />
          </div>

          {/* Meta AI-style Glowing Ring Button */}
          <button
            onClick={() => setShowRightPanel((p) => !p)}
            title="Toggle Docked AI Assistant Panel"
            className="relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-cyan-500/40 bg-slate-900/90 text-xs font-semibold text-cyan-300 hover:brightness-110 transition"
          >
            <span className="h-3.5 w-3.5 rounded-full bg-gradient-to-tr from-cyan-400 via-blue-500 to-fuchsia-500 animate-spin" style={{ animationDuration: "5s" }} />
            <span className="hidden sm:inline">AI Panel</span>
          </button>

          <Link
            href="/jarvis"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-blue-500/40 bg-blue-500/15 text-xs font-semibold text-blue-300 hover:bg-blue-500/25 transition"
          >
            <Mic className="h-3.5 w-3.5" />
            <span>JARVIS</span>
          </Link>

          <button
            onClick={() => setShowDemoGuide((g) => !g)}
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition ${
              showDemoGuide
                ? "bg-fuchsia-500/20 border-fuchsia-500/50 text-fuchsia-300"
                : "border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-300 hover:bg-fuchsia-500/20"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Demo Guide</span>
          </button>

          <button
            onClick={() =>
              setActiveTab((t) => (t === "agentic" ? "room" : "agentic"))
            }
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition ${
              activeTab === "agentic"
                ? "bg-amber-500/20 border-amber-500/50 text-amber-300"
                : "border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
            }`}
          >
            <Store className="h-3.5 w-3.5" />
            <span>Agentic Business</span>
          </button>

          {/* English / Hindi UI Language Switcher */}
          <button
            onClick={() => setUiLang((l) => (l === "en" ? "hi" : "en"))}
            title="Switch UI Language (English / हिन्दी)"
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition ${
              isDark
                ? "border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-200"
                : "border-slate-200 bg-white hover:bg-slate-100 text-slate-800"
            }`}
          >
            {uiLang === "en" ? "EN" : "हिन्दी"}
          </button>

          {/* Alerts Bell */}
          <button
            onClick={() => setActiveTab("dashboard")}
            title="View Smart Alerts in AI Dashboard"
            className={`relative p-2 rounded-lg border transition ${
              isDark
                ? "border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300"
                : "border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
            }`}
          >
            <Bell className="h-4 w-4" />
            {(dashboardData?.alerts.length ?? 0) > 0 && (
              <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-amber-500 text-[9px] font-bold text-slate-950 flex items-center justify-center">
                {dashboardData!.alerts.length}
              </span>
            )}
          </button>

          <span
            className={`hidden lg:inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg border ${
              isDark
                ? "border-slate-800 bg-slate-900 text-slate-300"
                : "border-slate-200 bg-white text-slate-600"
            }`}
          >
            Voice:{" "}
            <strong className="text-cyan-400">
              {voiceEngine === "openai" ? "OpenAI HD" : "Browser TTS"}
            </strong>
          </span>

          <button
            onClick={() => setShowStudio((s) => !s)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
              showStudio
                ? "bg-cyan-500/20 border-cyan-500/40 text-cyan-400"
                : isDark
                ? "border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300"
                : "border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
            }`}
          >
            <Palette className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Customize Avatar</span>
          </button>

          <button
            onClick={() => setIsDark((d) => !d)}
            aria-label="Toggle theme"
            className={`p-2 rounded-lg border transition ${
              isDark
                ? "border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300"
                : "border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
            }`}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main 3-Column Desktop Layout */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 max-w-[1600px] w-full mx-auto">
        {/* LEFT: Navigation & Business Modules */}
        <aside
          className={`flex lg:col-span-2 flex-row lg:flex-col gap-2 lg:gap-1 rounded-2xl border p-3 overflow-x-auto ${panelBg}`}
        >
          <p
            className={`hidden lg:block text-[11px] font-semibold uppercase tracking-wider px-2 mb-2 ${mutedText}`}
          >
            Workspace
          </p>
          <nav className="flex lg:flex-col gap-1 flex-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isSelected = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium whitespace-nowrap transition ${
                    isSelected
                      ? "bg-gradient-to-r from-cyan-500/20 to-blue-600/20 text-cyan-400 border border-cyan-500/30"
                      : `${mutedText} hover:bg-slate-800/40`
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {uiLang === "hi" ? item.hiLabel : item.label}
                  </span>
                  <span
                    className={`hidden lg:inline text-[9px] px-1.5 py-0.5 rounded-md ${
                      item.badge === "Live"
                        ? "bg-cyan-500/20 text-cyan-300"
                        : isDark
                        ? "bg-slate-800 text-slate-400"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {item.badge}
                  </span>
                </button>
              );
            })}
          </nav>

          <div
            className={`hidden lg:block mt-3 p-3 rounded-xl border text-xs ${
              isDark
                ? "bg-slate-950/60 border-slate-800 text-slate-300"
                : "bg-slate-50 border-slate-200 text-slate-700"
            }`}
          >
            <div className="flex items-center gap-1.5 font-semibold text-cyan-400 mb-1">
              <Database className="h-3.5 w-3.5" />
              <span>{supabaseReady ? "Supabase Ready" : "Demo Storage"}</span>
            </div>
            <p className={`text-[11px] leading-relaxed ${mutedText}`}>
              {supabaseReady
                ? "Connected to Supabase PostgreSQL."
                : "Schema ready in supabase/schema.sql. Running local demo data."}
            </p>
          </div>

          <div
            className={`hidden lg:block mt-2 p-3 rounded-xl border text-xs ${
              isDark
                ? "bg-slate-950/60 border-slate-800 text-slate-300"
                : "bg-slate-50 border-slate-200 text-slate-700"
            }`}
          >
            <div className="flex items-center gap-1.5 font-semibold text-cyan-400 mb-1">
              <UserCheck className="h-3.5 w-3.5" />
              <span>Approval Guard</span>
            </div>
            <p className={`text-[11px] leading-relaxed ${mutedText}`}>
              Invoices, restocks & customer reminders always require your approval.
            </p>
          </div>
        </aside>

        {/* CENTER: 3D Human AI Business Manager OR Module View */}
        <section
          className={`${
            showRightPanel ? "lg:col-span-6" : "lg:col-span-10"
          } relative rounded-2xl border overflow-hidden flex flex-col min-h-[430px] lg:min-h-[600px] ${panelBg}`}
        >
          {activeTab === "agentic" && (
            <AgenticBusinessHub
              data={dashboardData}
              activeBusinessId={activeBusinessId}
              onSelectBusiness={(id) => setActiveBusinessId(id)}
              onRefreshDashboard={fetchDashboard}
              onAskAiWithPrompt={(prompt) => {
                setActiveTab("room");
                void sendMessage(prompt);
              }}
              isDark={isDark}
            />
          )}

          {activeTab === "dashboard" && (
            <AiDashboardView
              data={dashboardData}
              loading={dashboardLoading}
              error={dashboardError}
              range={dashboardRange}
              onRangeChange={setDashboardRange}
              onRefresh={fetchDashboard}
              onAskAi={() => setActiveTab("room")}
              onOpenReports={() => setActiveTab("analytics")}
              isDark={isDark}
            />
          )}

          {activeTab === "suppliers" && (
            <div className="p-5 flex-1 overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold">Supplier Management</h2>
                  <p className={`text-xs ${mutedText}`}>
                    Vendors, product sourcing, and payable balances.
                  </p>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                  LIVE DB
                </span>
              </div>
              <div className="space-y-2.5">
                {(dashboardData?.suppliers ?? []).map((sup) => (
                  <div
                    key={sup.id}
                    className={`p-3.5 rounded-xl border flex items-center justify-between ${
                      isDark
                        ? "bg-slate-950/60 border-slate-800"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold">{sup.name}</p>
                      <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                        {sup.category} · {sup.contact}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-slate-400">Payable</p>
                      <p
                        className={`text-sm font-bold ${
                          sup.outstandingPayable > 0
                            ? "text-amber-400"
                            : "text-emerald-400"
                        }`}
                      >
                        ₹{sup.outstandingPayable.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "expenses" && (
            <div className="p-5 flex-1 overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold">Expense Management</h2>
                  <p className={`text-xs ${mutedText}`}>
                    Track operating expenses and net profit impact.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab("dashboard")}
                  className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-cyan-500/15 text-cyan-400 border border-cyan-500/30"
                >
                  + Record in Dashboard
                </button>
              </div>
              <div className="space-y-2.5">
                {(dashboardData?.expenses ?? []).map((exp) => (
                  <div
                    key={exp.id}
                    className={`p-3.5 rounded-xl border flex items-center justify-between ${
                      isDark
                        ? "bg-slate-950/60 border-slate-800"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold">{exp.category}</p>
                      <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                        {exp.description} ·{" "}
                        {new Date(exp.date).toLocaleDateString("en-IN")}
                      </p>
                    </div>
                    <p className="text-sm font-bold text-rose-400">
                      -₹{exp.amount.toLocaleString("en-IN")}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "whatsapp" && (
            <WhatsAppSimulatorView isDark={isDark} />
          )}

          {activeTab === "approvals" && (
            <ApprovalsInboxView
              autonomy={autonomy}
              onAutonomyChange={setAutonomy}
              items={pendingApprovals}
              onApprove={(id) => {
                setPendingApprovals((prev) =>
                  prev.map((a) => (a.id === id ? { ...a, status: "approved" } : a))
                );
                appendActivityLog("Approval Inbox", "APPROVED", `Approved ${id}`, true);
              }}
              onReject={(id) => {
                setPendingApprovals((prev) =>
                  prev.map((a) => (a.id === id ? { ...a, status: "rejected" } : a))
                );
                appendActivityLog("Approval Inbox", "REJECTED", `Rejected ${id}`, false);
              }}
              onBulkApprove={() => {
                setPendingApprovals((prev) =>
                  prev.map((a) =>
                    a.status === "pending" ? { ...a, status: "approved" } : a
                  )
                );
                appendActivityLog(
                  "Approval Inbox",
                  "BULK_APPROVED",
                  "Bulk approved all pending items.",
                  true
                );
              }}
              isDark={isDark}
            />
          )}

          {activeTab === "room" && (
            <>
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(14,165,233,0.16),transparent_65%)]" />

              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 pt-3">
                <div
                  className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border ${STATE_BADGES[avatarState].colorClass}`}
                >
                  <span className="h-2 w-2 rounded-full bg-current animate-pulse" />
                  <span>{STATE_BADGES[avatarState].label}</span>
                </div>

                {/* 1-Click Male / Female Character Switcher */}
                <div
                  className={`inline-flex items-center p-0.5 rounded-full border text-[11px] font-medium ${
                    isDark
                      ? "border-slate-800 bg-slate-950/70"
                      : "border-slate-200 bg-white/80"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setAppearance((a) => ({
                        ...a,
                        gender: "male",
                        skinTone: "#f1be9e",
                        suitColor: "#c95c2b",
                        hairColor: "#6b3822",
                      }))
                    }
                    className={`px-2.5 py-1 rounded-full transition ${
                      appearance.gender === "male"
                        ? "bg-cyan-500 text-white shadow-sm"
                        : `${mutedText} hover:text-cyan-400`
                    }`}
                  >
                    Male
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setAppearance((a) => ({
                        ...a,
                        gender: "female",
                        skinTone: "#d9a27c",
                        suitColor: "#1e293b",
                        hairColor: "#1c1917",
                      }))
                    }
                    className={`px-2.5 py-1 rounded-full transition ${
                      appearance.gender === "female"
                        ? "bg-cyan-500 text-white shadow-sm"
                        : `${mutedText} hover:text-cyan-400`
                    }`}
                  >
                    Female
                  </button>
                </div>

                <div
                  className={`hidden sm:block text-[11px] px-2.5 py-1 rounded-full border ${
                    isDark
                      ? "border-slate-800 bg-slate-950/60 text-slate-300"
                      : "border-slate-200 bg-white/80 text-slate-600"
                  }`}
                >
                  Drag to rotate · EN / HI / KN
                </div>
              </div>

              <div className="flex-1 relative">
                <AvatarScene
                  state={avatarState}
                  speechEnergy={speechEnergy}
                  appearance={appearance}
                  isDark={isDark}
                />

                {/* Live Voice Waveform Bars */}
                {(isSpeaking || isListening) && (
                  <div className="pointer-events-none absolute bottom-3 inset-x-0 flex items-center justify-center gap-1">
                    {[0.4, 0.8, 1, 0.7, 0.5, 0.9, 0.6, 0.85, 0.45].map(
                      (mult, idx) => {
                        const h = isListening
                          ? 10 + ((idx % 3) + 1) * 5
                          : Math.max(6, Math.round(6 + speechEnergy * 28 * mult));
                        return (
                          <span
                            key={idx}
                            className={`w-1.5 rounded-full transition-all duration-75 ${
                              isListening ? "bg-cyan-400" : "bg-emerald-400"
                            }`}
                            style={{ height: `${h}px` }}
                          />
                        );
                      }
                    )}
                  </div>
                )}
              </div>

              {dashboardData && (
                <div className="relative z-10 mx-4 mb-2 px-3 py-2 rounded-xl border border-slate-800/80 bg-slate-950/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="min-w-0">
                    <span className="font-semibold text-cyan-300">
                      {dashboardData.business.category}:
                    </span>{" "}
                    <span className="text-slate-300 truncate">
                      {dashboardData.business.address}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-emerald-400 font-semibold">
                      Income: ₹{dashboardData.kpis.todayIncome.toLocaleString("en-IN")}
                    </span>
                    <span className="text-rose-400 font-semibold">
                      Loss: ₹{dashboardData.kpis.todayLosses.toLocaleString("en-IN")}
                    </span>
                    <button
                      onClick={() => setActiveTab("agentic")}
                      className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold hover:bg-emerald-500/25"
                    >
                      + Create Shop
                    </button>
                    <button
                      onClick={() => setActiveTab("dashboard")}
                      className="px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-semibold hover:bg-cyan-500/25"
                    >
                      Sell / Invoice
                    </button>
                  </div>
                </div>
              )}

              <div className="relative z-10 px-4 pb-3 flex flex-wrap items-center justify-center gap-1.5">
                {(
                  [
                    "idle",
                    "greeting",
                    "listening",
                    "thinking",
                    "speaking",
                    "explaining",
                    "happy",
                    "warning",
                  ] as AvatarState[]
                ).map((st) => (
                  <button
                    key={st}
                    onClick={() => setAvatarState(st)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] capitalize font-medium border transition ${
                      avatarState === st
                        ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-400"
                        : isDark
                        ? "border-slate-800 bg-slate-950/50 text-slate-400 hover:text-slate-200"
                        : "border-slate-200 bg-white/70 text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </>
          )}

          {activeTab === "billing" && (
            <div className="p-5 flex-1 overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold">Billing & Invoices</h2>
                  <p className={`text-xs ${mutedText}`}>
                    Ask VyapaarAI in chat to prepare a new invoice with approval.
                  </p>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
                  DEMO DATA
                </span>
              </div>
              <div className="space-y-2.5">
                {businessData.recentInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    className={`p-3.5 rounded-xl border flex items-center justify-between ${
                      isDark
                        ? "bg-slate-950/60 border-slate-800"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-cyan-400">
                          {inv.id}
                        </span>
                        <span className="text-xs font-semibold">
                          {inv.customer}
                        </span>
                      </div>
                      <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                        {inv.items} · {inv.date}
                      </p>
                    </div>
                    <div className="text-right flex items-center gap-3">
                      <div>
                        <p className="text-sm font-bold">
                          ₹{inv.amount.toLocaleString("en-IN")}
                        </p>
                        <span
                          className={`text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full ${
                            inv.status === "paid"
                              ? "bg-emerald-500/20 text-emerald-400"
                              : "bg-amber-500/20 text-amber-400"
                          }`}
                        >
                          {inv.status}
                        </span>
                      </div>
                      <button
                        onClick={() =>
                          downloadInvoicePdf(inv, businessData.businessName)
                        }
                        title="Download / Print PDF Invoice"
                        className="p-2 rounded-lg border border-slate-700 hover:border-cyan-500/50 hover:text-cyan-400 transition"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "inventory" && (
            <div className="p-5 flex-1 overflow-y-auto">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-base font-bold">Inventory Intelligence</h2>
                  <p className={`text-xs ${mutedText}`}>
                    Supports Hinglish search (kalam, copy, kagaz, tel, cheeni) & velocity flags.
                  </p>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                  LIVE DB
                </span>
              </div>
              <div className="space-y-2.5">
                {businessData.products
                  .filter((prod) =>
                    matchesProductQuery(prod.name, prod.sku, searchQuery)
                  )
                  .map((prod) => {
                    const intel = analyzeInventoryItem(
                      prod.stock,
                      prod.reorderLevel,
                      prod.stock < 20 ? 24 : 18
                    );
                    return (
                      <div
                        key={prod.sku}
                        className={`p-3.5 rounded-xl border flex items-center justify-between ${
                          isDark
                            ? "bg-slate-950/60 border-slate-800"
                            : "bg-slate-50 border-slate-200"
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-mono text-cyan-400">
                              {prod.sku}
                            </span>
                            <span className="text-xs font-semibold">
                              {prod.name}
                            </span>
                            <span
                              className={`text-[9px] px-2 py-0.5 rounded-full font-semibold ${
                                intel.flag === "Low Stock" ||
                                intel.flag === "Out of Stock"
                                  ? "bg-amber-500/20 text-amber-400"
                                  : intel.flag === "Fast Mover"
                                  ? "bg-emerald-500/20 text-emerald-400"
                                  : "bg-slate-700 text-slate-300"
                              }`}
                            >
                              {intel.flag}
                            </span>
                          </div>
                          <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                            ₹{prod.unitPrice} · Reorder at {prod.reorderLevel}
                            {intel.daysLeft !== null
                              ? ` · ~${intel.daysLeft}d stock left`
                              : ""}
                          </p>
                        </div>
                        <div className="text-right">
                          <p
                            className={`text-sm font-bold ${
                              intel.flag === "Low Stock" ||
                              intel.flag === "Out of Stock"
                                ? "text-amber-400"
                                : "text-emerald-400"
                            }`}
                          >
                            {prod.stock} units
                          </p>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {activeTab === "customers" && (
            <div className="p-5 flex-1 overflow-y-auto space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold">
                    Customer Hub & Udhaar Ledger
                  </h2>
                  <p className={`text-xs ${mutedText}`}>
                    Overdue aging buckets, customer balances & reminders.
                  </p>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                  UDHAAR LEDGER
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
                {[
                  { label: "0–7d", val: "₹5,100", color: "text-emerald-400" },
                  { label: "8–15d", val: "₹3,350", color: "text-amber-400" },
                  { label: "16–30d", val: "₹0", color: "text-slate-400" },
                  { label: "30+d", val: "₹0", color: "text-slate-400" },
                ].map((b) => (
                  <div
                    key={b.label}
                    className="p-2 rounded-xl border border-slate-800 bg-slate-950/60"
                  >
                    <p className={mutedText}>{b.label}</p>
                    <p className={`font-bold ${b.color}`}>{b.val}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5">
                {businessData.customers.map((cust) => (
                  <div
                    key={cust.id}
                    className={`p-3.5 rounded-xl border flex items-center justify-between ${
                      isDark
                        ? "bg-slate-950/60 border-slate-800"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold">{cust.name}</p>
                      <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                        {cust.phone}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold">
                        Spent: ₹{cust.totalSpent.toLocaleString("en-IN")}
                      </p>
                      <p
                        className={`text-[11px] ${
                          cust.outstandingBalance > 0
                            ? "text-amber-400"
                            : "text-emerald-400"
                        }`}
                      >
                        Udhaar: ₹{cust.outstandingBalance.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "analytics" && (
            <div className="p-5 flex-1 overflow-y-auto space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold">
                    Sales Analytics & Profit
                  </h2>
                  <p className={`text-xs ${mutedText}`}>
                    Real-time revenue, expenses, and weekly performance.
                  </p>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
                  DEMO DATA
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div
                  className={`p-3 rounded-xl border ${
                    isDark
                      ? "bg-slate-950/60 border-slate-800"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <p className={`text-[10px] ${mutedText}`}>Today&apos;s Sales</p>
                  <p className="text-base font-bold text-emerald-400">
                    ₹{businessData.todaySales.toLocaleString("en-IN")}
                  </p>
                </div>
                <div
                  className={`p-3 rounded-xl border ${
                    isDark
                      ? "bg-slate-950/60 border-slate-800"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <p className={`text-[10px] ${mutedText}`}>Today&apos;s Expenses</p>
                  <p className="text-base font-bold text-rose-400">
                    ₹{businessData.todayExpenses.toLocaleString("en-IN")}
                  </p>
                </div>
                <div
                  className={`p-3 rounded-xl border ${
                    isDark
                      ? "bg-slate-950/60 border-slate-800"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <p className={`text-[10px] ${mutedText}`}>Est. Net Profit</p>
                  <p className="text-base font-bold text-cyan-400">
                    ₹{estimatedProfit.toLocaleString("en-IN")}
                  </p>
                </div>
                <div
                  className={`p-3 rounded-xl border ${
                    isDark
                      ? "bg-slate-950/60 border-slate-800"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <p className={`text-[10px] ${mutedText}`}>Monthly Revenue</p>
                  <p className="text-base font-bold">
                    ₹{businessData.monthlyRevenue.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              {/* Weekly Sales Bar Chart */}
              <div
                className={`p-4 rounded-xl border ${
                  isDark
                    ? "bg-slate-950/60 border-slate-800"
                    : "bg-slate-50 border-slate-200"
                }`}
              >
                <p className="text-xs font-semibold mb-4">
                  7-Day Sales Trend (₹)
                </p>
                <div className="flex items-end justify-between gap-2 h-40">
                  {WEEKLY_SERIES.map((bar) => {
                    const value =
                      bar.day === "Today" ? businessData.todaySales : bar.sales;
                    const maxVal = Math.max(
                      15000,
                      businessData.todaySales
                    );
                    const pct = Math.min(100, Math.round((value / maxVal) * 100));
                    return (
                      <div
                        key={bar.day}
                        className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                      >
                        <span className={`text-[10px] ${mutedText}`}>
                          ₹{(value / 1000).toFixed(1)}k
                        </span>
                        <div
                          className="w-full max-w-[36px] rounded-t-lg bg-gradient-to-t from-cyan-600 to-blue-400 transition-all duration-500"
                          style={{ height: `${pct}%` }}
                        />
                        <span className="text-[11px] font-medium">{bar.day}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === "activity" && (
            <div className="p-5 flex-1 overflow-y-auto">
              <div className="mb-4">
                <h2 className="text-base font-bold">AI Activity History</h2>
                <p className={`text-xs ${mutedText}`}>
                  Audited log of all Agentic actions and user approvals.
                </p>
              </div>
              <div className="space-y-2.5">
                {activityLogs.map((log) => (
                  <div
                    key={log.id}
                    className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 ${
                      isDark
                        ? "bg-slate-950/60 border-slate-800"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold text-cyan-400">
                          {log.agent}
                        </span>
                        <span className={`text-[10px] font-mono ${mutedText}`}>
                          {log.action}
                        </span>
                      </div>
                      <p className="text-xs mt-1">{log.summary}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                          log.approved
                            ? "bg-emerald-500/20 text-emerald-400"
                            : "bg-slate-500/20 text-slate-400"
                        }`}
                      >
                        {log.approved ? "Approved" : "Cancelled"}
                      </span>
                      <p className={`text-[10px] mt-1 ${mutedText}`}>
                        {log.timestamp}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "automation" && (
            <div className="p-5 flex-1 overflow-y-auto space-y-4">
              <div>
                <h2 className="text-base font-bold">Automation Center</h2>
                <p className={`text-xs ${mutedText}`}>
                  Configure proactive AI workflows. Financial actions still require your approval.
                </p>
              </div>
              <div className="space-y-3">
                {[
                  {
                    key: "dailyBriefing" as const,
                    title: "Daily Morning Sales Briefing",
                    desc: "Greet you with yesterday's revenue, top product, and pending receivables.",
                  },
                  {
                    key: "lowStockAlerts" as const,
                    title: "Proactive Low-Stock Alerts",
                    desc: "Automatically highlight SKUs below reorder level and prepare restock drafts.",
                  },
                  {
                    key: "autoDraftReminders" as const,
                    title: "Auto-Draft Payment Reminders",
                    desc: "Prepare multilingual customer payment reminders for your review.",
                  },
                ].map((rule) => {
                  const enabled = automations[rule.key];
                  return (
                    <div
                      key={rule.key}
                      className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${
                        isDark
                          ? "bg-slate-950/60 border-slate-800"
                          : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <div>
                        <p className="text-xs font-semibold">{rule.title}</p>
                        <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                          {rule.desc}
                        </p>
                      </div>
                      <button
                        onClick={() =>
                          setAutomations((prev) => ({
                            ...prev,
                            [rule.key]: !prev[rule.key],
                          }))
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                          enabled
                            ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-400"
                            : "bg-slate-800 border-slate-700 text-slate-400"
                        }`}
                      >
                        {enabled ? "Active" : "Paused"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "settings" && (
            <div className="p-5 flex-1 overflow-y-auto space-y-5">
              <div>
                <h2 className="text-base font-bold">
                  Settings & Language Preferences
                </h2>
                <p className={`text-xs ${mutedText}`}>
                  Manage your business profile, default language, and account.
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className={`block mb-1 ${mutedText}`}>
                    Business Name
                  </label>
                  <input
                    type="text"
                    value={businessData.businessName}
                    onChange={(e) =>
                      setBusinessData((prev) => ({
                        ...prev,
                        businessName: e.target.value,
                      }))
                    }
                    className={`w-full px-3 py-2 rounded-xl border outline-none ${
                      isDark
                        ? "bg-slate-950 border-slate-800 text-slate-100"
                        : "bg-white border-slate-300 text-slate-900"
                    }`}
                  />
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <Link
                    href="/welcome"
                    className="px-3.5 py-2 rounded-xl border border-slate-700 hover:border-cyan-500/50 text-xs font-medium"
                  >
                    View Landing Page (/welcome)
                  </Link>
                  <Link
                    href="/auth"
                    className="px-3.5 py-2 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-400 text-xs font-semibold"
                  >
                    Sign In / Business Registration (/auth)
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* 4-Step Teacher Presentation Demo Guide Popover */}
          <AnimatePresence>
            {showDemoGuide && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                className={`absolute top-14 left-4 z-20 w-80 rounded-2xl border p-4 shadow-2xl ${
                  isDark
                    ? "bg-slate-900/95 border-fuchsia-500/40 text-slate-100"
                    : "bg-white/95 border-fuchsia-500/40 text-slate-900"
                } backdrop-blur-xl`}
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-fuchsia-300">
                    4-Step Live Demo Guide
                  </h3>
                  <button
                    onClick={() => setShowDemoGuide(false)}
                    className={`text-xs ${mutedText} hover:underline`}
                  >
                    Close
                  </button>
                </div>
                <div className="space-y-2 text-[11px]">
                  <button
                    onClick={() => {
                      setActiveTab("room");
                      setAvatarState("greeting");
                      setShowDemoGuide(false);
                    }}
                    className="w-full text-left p-2 rounded-xl border border-slate-800 hover:border-cyan-500/50 transition"
                  >
                    <p className="font-semibold text-cyan-300">
                      1. 3D Male &amp; Female AI Manager
                    </p>
                    <p className={mutedText}>
                      Switch Male ↔ Female &amp; ask sales in EN / हिन्दी / ಕನ್ನಡ.
                    </p>
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab("agentic");
                      setShowDemoGuide(false);
                    }}
                    className="w-full text-left p-2 rounded-xl border border-slate-800 hover:border-emerald-500/50 transition"
                  >
                    <p className="font-semibold text-emerald-300">
                      2. Create Shop + Live GST Bill + UPI QR
                    </p>
                    <p className={mutedText}>
                      Create a new shop live, add a GST bill &amp; download PDF.
                    </p>
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab("agentic");
                      setShowDemoGuide(false);
                    }}
                    className="w-full text-left p-2 rounded-xl border border-slate-800 hover:border-fuchsia-500/50 transition"
                  >
                    <p className="font-semibold text-fuchsia-300">
                      3. AI Profit Time-Machine &amp; 4-Agent Audit
                    </p>
                    <p className={mutedText}>
                      Simulate 30-day profit &amp; run the 4-Agent Autonomous Audit.
                    </p>
                  </button>
                  <Link
                    href="/jarvis"
                    className="block p-2 rounded-xl border border-slate-800 hover:border-blue-500/50 transition"
                  >
                    <p className="font-semibold text-blue-300">
                      4. Open JARVIS Voice HUD (/jarvis)
                    </p>
                    <p className={mutedText}>
                      Iron Man-style voice assistant with Calculator, Weather &amp; Search.
                    </p>
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Avatar Customization Studio Drawer */}
          <AnimatePresence>
            {showStudio && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                className={`absolute top-14 right-4 z-20 w-72 rounded-2xl border p-4 shadow-2xl ${
                  isDark
                    ? "bg-slate-900/95 border-slate-700 text-slate-100"
                    : "bg-white/95 border-slate-200 text-slate-900"
                } backdrop-blur-xl`}
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider">
                    Avatar Appearance
                  </h3>
                  <button
                    onClick={() => setShowStudio(false)}
                    className={`text-xs ${mutedText} hover:underline`}
                  >
                    Close
                  </button>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className={`block mb-1 ${mutedText}`}>Character</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(["male", "female"] as const).map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() =>
                            setAppearance((a) => ({ ...a, gender: g }))
                          }
                          className={`py-1.5 rounded-lg border text-xs capitalize font-semibold transition ${
                            appearance.gender === g
                              ? "bg-cyan-500/20 border-cyan-500/50 text-cyan-400"
                              : isDark
                              ? "border-slate-800 bg-slate-950 text-slate-400"
                              : "border-slate-200 bg-slate-50 text-slate-600"
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className={`block mb-1 ${mutedText}`}>Skin Tone</label>
                    <div className="flex gap-2">
                      {["#f1d2b6", "#f1c29b", "#d9a27c", "#b87b56", "#8d5524"].map((c) => (
                        <button
                          key={c}
                          onClick={() =>
                            setAppearance((a) => ({ ...a, skinTone: c }))
                          }
                          className={`h-6 w-6 rounded-full border-2 ${
                            appearance.skinTone === c
                              ? "border-cyan-400 scale-110"
                              : "border-transparent"
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className={`block mb-1 ${mutedText}`}>
                      Business Suit
                    </label>
                    <div className="flex gap-2">
                      {["#c95c2b", "#1e293b", "#0f172a", "#1e3a5f", "#334155"].map((c) => (
                        <button
                          key={c}
                          onClick={() =>
                            setAppearance((a) => ({ ...a, suitColor: c }))
                          }
                          className={`h-6 w-6 rounded-full border-2 ${
                            appearance.suitColor === c
                              ? "border-cyan-400 scale-110"
                              : "border-transparent"
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className={`block mb-1 ${mutedText}`}>
                      Ready Player Me / GLB URL (Optional)
                    </label>
                    <input
                      type="url"
                      value={appearance.glbUrl}
                      onChange={(e) =>
                        setAppearance((a) => ({ ...a, glbUrl: e.target.value }))
                      }
                      placeholder="https://models.readyplayer.me/....glb"
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none ${
                        isDark
                          ? "bg-slate-950 border-slate-700 text-slate-100"
                          : "bg-slate-50 border-slate-300 text-slate-900"
                      }`}
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* RIGHT: Conversation & Demonstration Business Insights */}
        {showRightPanel && (
        <section className="lg:col-span-4 flex flex-col gap-4">
          <div className={`rounded-2xl border p-4 ${panelBg}`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-cyan-400" />
                <h2 className="text-xs font-semibold uppercase tracking-wider">
                  Business Snapshot
                </h2>
              </div>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
                DEMO DATA
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div
                className={`p-2.5 rounded-xl border ${
                  isDark
                    ? "bg-slate-950/60 border-slate-800"
                    : "bg-slate-50 border-slate-200"
                }`}
              >
                <p className={`text-[10px] ${mutedText}`}>Today&apos;s Sales</p>
                <p className="text-sm font-bold text-emerald-400">
                  ₹{businessData.todaySales.toLocaleString("en-IN")}
                </p>
              </div>
              <div
                className={`p-2.5 rounded-xl border ${
                  isDark
                    ? "bg-slate-950/60 border-slate-800"
                    : "bg-slate-50 border-slate-200"
                }`}
              >
                <p className={`text-[10px] ${mutedText}`}>Inventory</p>
                <p className="text-sm font-bold text-cyan-400">
                  {businessData.totalInventoryUnits} units
                </p>
              </div>
              <div
                className={`p-2.5 rounded-xl border ${
                  isDark
                    ? "bg-slate-950/60 border-slate-800"
                    : "bg-slate-50 border-slate-200"
                }`}
              >
                <p className={`text-[10px] ${mutedText}`}>Low Stock</p>
                <p className="text-sm font-bold text-amber-400">
                  {businessData.lowStockProducts.length} items
                </p>
              </div>
            </div>
          </div>

          {/* Conversation History */}
          <div
            className={`flex-1 rounded-2xl border p-4 flex flex-col min-h-[320px] max-h-[460px] ${panelBg}`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider">
                  Conversation
                </h2>
                {(isListening || isSending || isSpeaking) && (
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                      isListening
                        ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/40 animate-pulse"
                        : isSending
                        ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                        : "bg-blue-500/20 text-blue-300 border-blue-500/40"
                    }`}
                  >
                    {isListening
                      ? "Listening..."
                      : isSending
                      ? "Thinking..."
                      : "Speaking..."}
                  </span>
                )}
              </div>
              <span className={`text-[11px] ${mutedText}`}>
                English · हिन्दी · ಕನ್ನಡ
              </span>
            </div>

            {apiKeyMissing && (
              <div className="mb-3 p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs text-amber-300 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">OpenAI API Key Required</p>
                  <p className="text-[11px] opacity-90 mt-0.5">
                    Add <code>OPENAI_API_KEY</code> to{" "}
                    <code>vyapaarai/.env.local</code> and restart the server for
                    live AI responses.
                  </p>
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white"
                        : isDark
                        ? "bg-slate-800/90 text-slate-100 border border-slate-700/70"
                        : "bg-slate-100 text-slate-900 border border-slate-200"
                    }`}
                  >
                    {msg.content}
                  </div>

                  {/* Invoice Approval Card */}
                  {msg.invoicePreview && (
                    <div
                      className={`mt-2 w-full rounded-xl border p-3 text-xs ${
                        isDark
                          ? "bg-slate-950/90 border-cyan-500/40"
                          : "bg-white border-cyan-500/40 shadow-sm"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-cyan-400">
                          Invoice Preview · {msg.invoicePreview.id}
                        </span>
                        <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400">
                          {msg.invoicePreview.status.replace("_", " ")}
                        </span>
                      </div>
                      <p className={`mb-2 ${mutedText}`}>
                        Customer:{" "}
                        <strong className="text-current">
                          {msg.invoicePreview.customerName}
                        </strong>
                      </p>
                      <div className="space-y-1 border-y border-slate-800/60 py-2 my-2">
                        {msg.invoicePreview.items.map((item) => (
                          <div
                            key={item.sku}
                            className="flex justify-between text-[11px]"
                          >
                            <span>
                              {item.name} × {item.quantity}
                            </span>
                            <span>
                              ₹{item.lineTotal.toLocaleString("en-IN")}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="space-y-0.5 text-[11px]">
                        <div className="flex justify-between">
                          <span className={mutedText}>Subtotal</span>
                          <span>
                            ₹{msg.invoicePreview.subtotal.toLocaleString("en-IN")}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className={mutedText}>
                            GST ({msg.invoicePreview.gstRate}%)
                          </span>
                          <span>
                            ₹{msg.invoicePreview.gstAmount.toLocaleString("en-IN")}
                          </span>
                        </div>
                        <div className="flex justify-between font-bold text-sm pt-1">
                          <span>Total</span>
                          <span className="text-emerald-400">
                            ₹
                            {msg.invoicePreview.totalAmount.toLocaleString(
                              "en-IN"
                            )}
                          </span>
                        </div>
                      </div>

                      {msg.invoicePreview.status === "pending_approval" && (
                        <div className="flex gap-2 mt-3">
                          <button
                            onClick={() =>
                              handleApproveInvoice(msg.id, msg.invoicePreview!)
                            }
                            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve & Create
                          </button>
                          <button
                            onClick={() => handleCancelInvoice(msg.id)}
                            className="px-3 py-2 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-300 flex items-center gap-1 transition"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Restock Approval Card */}
                  {msg.restockSuggestion && (
                    <div
                      className={`mt-2 w-full rounded-xl border p-3 text-xs ${
                        isDark
                          ? "bg-slate-950/90 border-amber-500/40"
                          : "bg-white border-amber-500/40 shadow-sm"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-amber-400">
                          Restock Plan · {msg.restockSuggestion.id}
                        </span>
                        <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400">
                          {msg.restockSuggestion.status.replace("_", " ")}
                        </span>
                      </div>
                      <div className="space-y-1 border-y border-slate-800/60 py-2 my-2">
                        {msg.restockSuggestion.items.map((item) => (
                          <div
                            key={item.sku}
                            className="flex justify-between text-[11px]"
                          >
                            <span>
                              {item.name} (+{item.suggestedAddQty} units)
                            </span>
                            <span>
                              ₹{item.estimatedCost.toLocaleString("en-IN")}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="flex justify-between font-bold text-sm">
                        <span>Estimated Cost</span>
                        <span className="text-amber-400">
                          ₹
                          {msg.restockSuggestion.totalEstimatedCost.toLocaleString(
                            "en-IN"
                          )}
                        </span>
                      </div>

                      {msg.restockSuggestion.status === "pending_approval" && (
                        <div className="flex gap-2 mt-3">
                          <button
                            onClick={() =>
                              handleApproveRestock(
                                msg.id,
                                msg.restockSuggestion!
                              )
                            }
                            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold transition"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve Restock
                          </button>
                          <button
                            onClick={() => handleCancelRestock(msg.id)}
                            className="px-3 py-2 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-300 flex items-center gap-1 transition"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Payment Reminder Card */}
                  {msg.paymentReminder && (
                    <div
                      className={`mt-2 w-full rounded-xl border p-3 text-xs ${
                        isDark
                          ? "bg-slate-950/90 border-indigo-500/40"
                          : "bg-white border-indigo-500/40 shadow-sm"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-indigo-400">
                          Reminder · {msg.paymentReminder.customerName}
                        </span>
                        <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400">
                          {msg.paymentReminder.status}
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed p-2 rounded-lg bg-slate-900/60 border border-slate-800 mb-2">
                        {msg.paymentReminder.messageText}
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={() =>
                            handleCopyReminder(
                              msg.paymentReminder!.id,
                              msg.paymentReminder!.messageText
                            )
                          }
                          className="px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 flex items-center gap-1.5 text-[11px]"
                        >
                          {copiedId === msg.paymentReminder.id ? (
                            <>
                              <ClipboardCheck className="h-3.5 w-3.5 text-emerald-400" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                        {msg.paymentReminder.status === "draft" && (
                          <button
                            onClick={() =>
                              handleApproveReminder(
                                msg.id,
                                msg.paymentReminder!
                              )
                            }
                            className="flex-1 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[11px]"
                          >
                            Approve & Log Reminder
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <span className={`text-[10px] mt-1 px-1 flex items-center gap-2 ${mutedText}`}>
                    <span>
                      {msg.role === "assistant" ? "VyapaarAI" : "You"} ·{" "}
                      {msg.language.toUpperCase()} · {msg.timestamp}
                    </span>
                    {msg.role === "assistant" && (
                      <button
                        type="button"
                        onClick={() =>
                          speak(
                            msg.content,
                            msg.language,
                            () => setAvatarState("idle"),
                            activeVoice
                          )
                        }
                        title="Speak response aloud"
                        className="hover:text-cyan-400 transition inline-flex items-center gap-0.5"
                      >
                        <Volume2 className="h-3 w-3" />
                      </button>
                    )}
                  </span>

                  {msg.role === "assistant" &&
                    msg.suggestedFollowUps &&
                    msg.suggestedFollowUps.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {msg.suggestedFollowUps.map((fup, idx) => (
                          <button
                            key={idx}
                            onClick={() => sendMessage(fup)}
                            className={`text-[11px] px-2.5 py-1 rounded-full border transition ${
                              isDark
                                ? "border-slate-700 bg-slate-900/70 hover:border-cyan-500/50 text-slate-300"
                                : "border-slate-300 bg-white hover:border-cyan-500 text-slate-700"
                            }`}
                          >
                            {fup}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              ))}

              {isSending && (
                <div className="flex items-center gap-2 text-xs text-cyan-400">
                  <span className="h-2 w-2 rounded-full bg-cyan-400 animate-bounce" />
                  <span>VyapaarAI is thinking...</span>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Quick Multilingual Prompts */}
            <div className="pt-3 mt-2 border-t border-slate-800/60 flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp.text}
                  onClick={() => sendMessage(qp.text)}
                  className={`text-[11px] px-2.5 py-1 rounded-lg border transition ${
                    isDark
                      ? "border-slate-800 bg-slate-950/60 hover:border-cyan-500/40 text-slate-300"
                      : "border-slate-200 bg-slate-50 hover:border-cyan-500 text-slate-700"
                  }`}
                >
                  <span className="text-cyan-400 font-semibold mr-1">
                    {qp.lang}
                  </span>
                  {qp.label}
                </button>
              ))}
            </div>
          </div>
        </section>
        )}
      </main>

      {/* BOTTOM: Voice, Language & Text Input Bar */}
      <footer
        className={`sticky bottom-0 z-30 border-t px-4 py-3 ${
          isDark
            ? "border-slate-800/80 bg-slate-950/90"
            : "border-slate-200 bg-white/90"
        } backdrop-blur-xl`}
      >
        <div className="max-w-[1600px] mx-auto flex flex-col gap-2">
          {(interimTranscript || voiceError) && (
            <div className="flex items-center justify-between text-xs px-2">
              {interimTranscript ? (
                <span className="text-cyan-400">
                  Hearing: &ldquo;{interimTranscript}&rdquo;
                </span>
              ) : (
                <span className="text-rose-400">{voiceError}</span>
              )}
            </div>
          )}

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            {/* Language Selector */}
            <div
              className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs ${
                isDark
                  ? "bg-slate-900 border-slate-800 text-slate-200"
                  : "bg-slate-100 border-slate-200 text-slate-800"
              }`}
            >
              <Globe className="h-4 w-4 text-cyan-400" />
              <select
                value={preferredLanguage}
                onChange={(e) =>
                  setPreferredLanguage(e.target.value as SupportedLanguage)
                }
                aria-label="Select Language"
                className="bg-transparent outline-none cursor-pointer text-xs font-medium"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option
                    key={opt.code}
                    value={opt.code}
                    className="text-slate-900"
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Microphone Button */}
            <button
              onClick={() =>
                isListening
                  ? stopListening()
                  : startListening(preferredLanguage)
              }
              title={
                speechSupported
                  ? "Talk to VyapaarAI"
                  : "Speech recognition requires Chrome or Edge"
              }
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition ${
                isListening
                  ? "bg-rose-500 text-white shadow-lg shadow-rose-500/30 animate-pulse"
                  : "bg-cyan-500/15 text-cyan-400 border border-cyan-500/40 hover:bg-cyan-500/25"
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="h-4 w-4" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" />
                  <span>Speak</span>
                </>
              )}
            </button>

            {/* Text Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(inputText);
              }}
              className="flex-1 flex items-center gap-2"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Ask VyapaarAI in English, हिन्दी, or ಕನ್ನಡ..."
                className={`w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition ${
                  isDark
                    ? "bg-slate-900 border-slate-800 text-slate-100 placeholder:text-slate-500 focus:border-cyan-500"
                    : "bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-cyan-500"
                }`}
              />
              <button
                type="submit"
                disabled={isSending || !inputText.trim()}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-45 hover:brightness-110 transition"
              >
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>

            {/* Voice Output Controls */}
            <div className="flex items-center gap-1.5">
              {isSpeaking && (
                <button
                  onClick={stopSpeaking}
                  title="Stop speaking"
                  className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 hover:bg-rose-500/30 transition"
                >
                  <Square className="h-4 w-4" />
                </button>
              )}
              <button
                onClick={() => {
                  if (voiceEnabled) stopSpeaking();
                  setVoiceEnabled((v) => !v);
                }}
                title={voiceEnabled ? "Mute AI voice" : "Unmute AI voice"}
                className={`p-2.5 rounded-xl border transition ${
                  voiceEnabled
                    ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-400"
                    : isDark
                    ? "border-slate-800 bg-slate-900 text-slate-500"
                    : "border-slate-200 bg-slate-100 text-slate-400"
                }`}
              >
                {voiceEnabled ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
