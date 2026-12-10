import { NextRequest, NextResponse } from "next/server";
import { getDashboardAnalytics } from "@/lib/serverDb";

export async function GET(req: NextRequest) {
  const businessId = req.nextUrl.searchParams.get("businessId") || "biz-1";
  const rangeParam = req.nextUrl.searchParams.get("range");
  const range =
    rangeParam === "today" || rangeParam === "7d" || rangeParam === "30d"
      ? rangeParam
      : "30d";

  const payload = getDashboardAnalytics(businessId, range);
  return NextResponse.json(payload);
}
