import { describe, expect, it } from "vitest";
import {
  analyzeInventoryItem,
  calculateGstInvoiceTotals,
  classifyWhatsAppReply,
  getUdhaarAgingBucket,
  matchesProductQuery,
} from "./businessIntelligence";

describe("businessIntelligence", () => {
  it("matches Hinglish product aliases", () => {
    expect(matchesProductQuery("Blue Gel Pens (Box of 20)", "ST-104", "kalam")).toBe(true);
    expect(matchesProductQuery("Notebooks (A4 Ruled Pack)", "ST-101", "copy")).toBe(true);
    expect(matchesProductQuery("Sunflower Cooking Oil (5L)", "GR-101", "tel")).toBe(true);
    expect(matchesProductQuery("Blue Gel Pens (Box of 20)", "ST-104", "cheeni")).toBe(false);
  });

  it("calculates GST and discount totals accurately", () => {
    const res = calculateGstInvoiceTotals(
      [
        { quantity: 2, unitPrice: 500 },
        { quantity: 1, unitPrice: 200 },
      ],
      18,
      100
    );
    expect(res.subtotal).toBe(1200);
    expect(res.discount).toBe(100);
    expect(res.gstAmount).toBe(198);
    expect(res.totalAmount).toBe(1298);
  });

  it("computes inventory velocity and health flags", () => {
    expect(analyzeInventoryItem(0, 10, 5).flag).toBe("Out of Stock");
    expect(analyzeInventoryItem(6, 15, 30)).toEqual({
      daysLeft: 6,
      flag: "Low Stock",
    });
    expect(analyzeInventoryItem(60, 15, 30)).toEqual({
      daysLeft: 60,
      flag: "Fast Mover",
    });
    expect(analyzeInventoryItem(40, 10, 0).flag).toBe("Dead Stock");
  });

  it("classifies Udhaar aging buckets", () => {
    expect(getUdhaarAgingBucket(3)).toBe("0-7d");
    expect(getUdhaarAgingBucket(12)).toBe("8-15d");
    expect(getUdhaarAgingBucket(25)).toBe("16-30d");
    expect(getUdhaarAgingBucket(45)).toBe("30+d");
  });

  it("classifies WhatsApp inbound customer reply intents", () => {
    expect(classifyWhatsAppReply("I will pay via UPI tomorrow").intent).toBe(
      "promise_to_pay"
    );
    expect(classifyWhatsAppReply("Please send my invoice pdf").intent).toBe(
      "request_bill"
    );
    expect(classifyWhatsAppReply("Item arrived damaged").intent).toBe(
      "complaint"
    );
    expect(classifyWhatsAppReply("Do you have notebooks?").intent).toBe(
      "question"
    );
  });
});
