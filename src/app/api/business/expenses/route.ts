import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/serverDb";

export async function GET(req: NextRequest) {
  const businessId = req.nextUrl.searchParams.get("businessId") || "biz-1";
  const db = readDb();
  return NextResponse.json({
    expenses: db.expenses.filter((e) => e.businessId === businessId),
  });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    businessId?: string;
    category?: string;
    description?: string;
    amount?: number;
  };

  const businessId = body.businessId || "biz-1";
  const category = body.category?.trim() || "Operations";
  const amount = Number(body.amount);

  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { error: "Valid positive expense amount is required." },
      { status: 400 }
    );
  }

  const db = readDb();
  if (!db.businesses.some((b) => b.id === businessId)) {
    return NextResponse.json({ error: "Business not found." }, { status: 404 });
  }

  const newExpense = {
    id: `exp-${Date.now()}`,
    businessId,
    category,
    lossType: "Operating" as const,
    description: body.description?.trim() || category,
    amount,
    date: new Date().toISOString(),
  };

  db.expenses.push(newExpense);
  db.auditLogs.push({
    id: `aud-${Date.now()}`,
    businessId,
    actor: "Owner",
    action: "EXPENSE_RECORDED",
    summary: `Recorded ${newExpense.category} expense of ₹${newExpense.amount.toLocaleString("en-IN")}`,
    createdAt: new Date().toISOString(),
  });

  writeDb(db);
  return NextResponse.json({ expense: newExpense }, { status: 201 });
}
