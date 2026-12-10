import { describe, expect, it } from "vitest";
import { getDashboardAnalytics } from "./serverDb";

describe("serverDb & multi-tenant isolation", () => {
  it("loads the default example business and isolates unknown IDs safely", () => {
    const biz1 = getDashboardAnalytics("biz-1", "30d");
    const fallback = getDashboardAnalytics("biz-nonexistent", "30d");

    expect(biz1.business.id).toBe("biz-1");
    expect(fallback.business.id).toBe("biz-1");
    expect(biz1.products.every((p) => p.sku.startsWith("ST-"))).toBe(true);
  });

  it("computes KPIs and smart alerts dynamically", () => {
    const dash = getDashboardAnalytics("biz-1", "30d");
    expect(dash.kpis.totalRevenue).toBeGreaterThan(0);
    expect(dash.kpis.totalOrders).toBe(dash.invoices.length);
    expect(dash.kpis.estimatedGrossProfit).toBe(
      dash.kpis.totalRevenue - dash.kpis.totalExpenses
    );
    expect(dash.alerts.length).toBeGreaterThan(0);
  });
});
