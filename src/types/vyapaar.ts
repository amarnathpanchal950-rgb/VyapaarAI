export type AvatarState =
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "happy"
  | "explaining"
  | "warning"
  | "greeting";

export type DetectedLanguage =
  | "en"
  | "hi"
  | "kn"
  | "ta"
  | "te"
  | "mr"
  | "bn"
  | "gu"
  | "ml"
  | "pa";

export type SupportedLanguage = "auto" | DetectedLanguage;

export const LANGUAGE_OPTIONS: Array<{
  code: SupportedLanguage;
  label: string;
  speechLocale: string;
}> = [
  { code: "auto", label: "Auto Detect", speechLocale: "en-IN" },
  { code: "en", label: "English", speechLocale: "en-IN" },
  { code: "hi", label: "हिन्दी (Hindi)", speechLocale: "hi-IN" },
  { code: "kn", label: "ಕನ್ನಡ (Kannada)", speechLocale: "kn-IN" },
  { code: "ta", label: "தமிழ் (Tamil)", speechLocale: "ta-IN" },
  { code: "te", label: "తెలుగు (Telugu)", speechLocale: "te-IN" },
  { code: "mr", label: "मराठी (Marathi)", speechLocale: "mr-IN" },
  { code: "bn", label: "বাংলা (Bengali)", speechLocale: "bn-IN" },
  { code: "gu", label: "ગુજરાતી (Gujarati)", speechLocale: "gu-IN" },
  { code: "ml", label: "മലയാളം (Malayalam)", speechLocale: "ml-IN" },
  { code: "pa", label: "ਪੰਜਾਬੀ (Punjabi)", speechLocale: "pa-IN" },
];

export interface InvoicePreviewItem {
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface InvoicePreview {
  id: string;
  customerName: string;
  items: InvoicePreviewItem[];
  subtotal: number;
  gstRate: number;
  gstAmount: number;
  totalAmount: number;
  status: "pending_approval" | "approved" | "cancelled";
}

export interface RestockSuggestionItem {
  sku: string;
  name: string;
  currentStock: number;
  suggestedAddQty: number;
  estimatedCost: number;
}

export interface RestockSuggestion {
  id: string;
  items: RestockSuggestionItem[];
  totalEstimatedCost: number;
  status: "pending_approval" | "approved" | "cancelled";
}

export interface PaymentReminderDraft {
  id: string;
  customerName: string;
  phone: string;
  amountDue: number;
  language: DetectedLanguage;
  messageText: string;
  status: "draft" | "sent" | "cancelled";
}

export interface ActivityLogEntry {
  id: string;
  agent: string;
  action: string;
  summary: string;
  timestamp: string;
  approved: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  language: DetectedLanguage;
  avatarState?: AvatarState;
  timestamp: string;
  suggestedFollowUps?: string[];
  invoicePreview?: InvoicePreview;
  restockSuggestion?: RestockSuggestion;
  paymentReminder?: PaymentReminderDraft;
}

export type AvatarGender = "male" | "female";

export interface AvatarAppearance {
  gender: AvatarGender;
  skinTone: string;
  suitColor: string;
  tieColor: string;
  hairColor: string;
  glbUrl: string;
}

export interface DemoInvoice {
  id: string;
  customer: string;
  amount: number;
  status: "paid" | "pending";
  items: string;
  date: string;
}

export interface DemoProduct {
  sku: string;
  name: string;
  stock: number;
  reorderLevel: number;
  unitPrice: number;
}

export interface DemoCustomer {
  id: string;
  name: string;
  phone: string;
  totalSpent: number;
  outstandingBalance: number;
}

export interface BusinessSnapshot {
  isDemoData: true;
  businessName: string;
  currency: string;
  todaySales: number;
  weeklySales: number;
  monthlyRevenue: number;
  todayExpenses: number;
  topSellingProduct: string;
  totalInventoryUnits: number;
  products: DemoProduct[];
  lowStockProducts: DemoProduct[];
  customers: DemoCustomer[];
  recentInvoices: DemoInvoice[];
  pendingReceivables: number;
}
