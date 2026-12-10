/**
 * Core domain intelligence for BizPilot AI / VyapaarAI:
 * - Hinglish product aliases (cheeni, atta, namak, kalam, copy, kagaz, tel)
 * - Auto GST (0/5/12/18%) & discount calculation
 * - Inventory velocity (days-of-stock-left, Fast Mover / Low Stock / Out of Stock / Dead Stock)
 * - Udhaar overdue aging buckets (0-7, 8-15, 16-30, 30+ days)
 * - WhatsApp inbound reply intent classification
 */

export const HINGLISH_ALIASES: Record<string, string[]> = {
  cheeni: ["sugar", "चीनी"],
  atta: ["flour", "wheat", "आटा"],
  namak: ["salt", "नमक"],
  tel: ["oil", "sunflower", "cooking oil", "तेल"],
  chawal: ["rice", "basmati", "चावल"],
  kalam: ["pen", "gel pen", "pens", "कलम"],
  copy: ["notebook", "notebooks", "कॉपी"],
  kagaz: ["paper", "a4", "ream", "कागज"],
  file: ["folder", "folders", "फाइल"],
};

export function matchesProductQuery(
  productName: string,
  sku: string,
  query: string
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (productName.toLowerCase().includes(q) || sku.toLowerCase().includes(q)) {
    return true;
  }
  for (const [alias, targets] of Object.entries(HINGLISH_ALIASES)) {
    if (alias.includes(q) || q.includes(alias)) {
      if (targets.some((t) => productName.toLowerCase().includes(t))) {
        return true;
      }
    }
  }
  return false;
}

export function calculateGstInvoiceTotals(
  items: Array<{ quantity: number; unitPrice: number }>,
  gstRate: 0 | 5 | 12 | 18,
  discount = 0
) {
  const subtotal = items.reduce(
    (sum, i) => sum + Math.max(1, i.quantity) * Math.max(0, i.unitPrice),
    0
  );
  const safeDiscount = Math.max(0, Math.min(subtotal, discount));
  const taxable = subtotal - safeDiscount;
  const gstAmount = Math.round((taxable * gstRate) / 100);
  const totalAmount = taxable + gstAmount;
  return { subtotal, discount: safeDiscount, gstRate, gstAmount, totalAmount };
}

export type StockHealthFlag =
  | "Out of Stock"
  | "Low Stock"
  | "Fast Mover"
  | "Dead Stock"
  | "Healthy";

export function analyzeInventoryItem(
  stock: number,
  reorderLevel: number,
  unitsSoldLast30d: number
): { daysLeft: number | null; flag: StockHealthFlag } {
  const dailyVelocity = unitsSoldLast30d / 30;
  const daysLeft =
    dailyVelocity > 0 ? Math.round(stock / dailyVelocity) : null;

  if (stock <= 0) {
    return { daysLeft: 0, flag: "Out of Stock" };
  }
  if (stock <= reorderLevel) {
    return { daysLeft, flag: "Low Stock" };
  }
  if (unitsSoldLast30d >= 15) {
    return { daysLeft, flag: "Fast Mover" };
  }
  if (unitsSoldLast30d === 0 && stock > reorderLevel) {
    return { daysLeft: null, flag: "Dead Stock" };
  }
  return { daysLeft, flag: "Healthy" };
}

export type AgingBucket = "0-7d" | "8-15d" | "16-30d" | "30+d";

export function getUdhaarAgingBucket(daysOverdue: number): AgingBucket {
  if (daysOverdue <= 7) return "0-7d";
  if (daysOverdue <= 15) return "8-15d";
  if (daysOverdue <= 30) return "16-30d";
  return "30+d";
}

export type WhatsAppIntent =
  | "promise_to_pay"
  | "request_bill"
  | "complaint"
  | "question";

export function classifyWhatsAppReply(message: string): {
  intent: WhatsAppIntent;
  suggestedAction: string;
} {
  const m = message.toLowerCase();
  if (
    /pay|tomorrow|kal|friday|monday|upi|transfer|bhej|de dunga|karunga/.test(m)
  ) {
    return {
      intent: "promise_to_pay",
      suggestedAction: "Record promised payment date & schedule gentle follow-up.",
    };
  }
  if (/bill|invoice|pdf|receipt|bhejo|send/.test(m)) {
    return {
      intent: "request_bill",
      suggestedAction: "Attach latest PDF invoice with UPI QR code.",
    };
  }
  if (/damaged|wrong|late|bad|missing|broken|kharab|issue/.test(m)) {
    return {
      intent: "complaint",
      suggestedAction: "Escalate to owner & draft apology + replacement offer.",
    };
  }
  return {
    intent: "question",
    suggestedAction: "Reply with product availability & pricing.",
  };
}
