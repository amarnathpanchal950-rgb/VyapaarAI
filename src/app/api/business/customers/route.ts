import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/serverDb";

export async function GET(req: NextRequest) {
  const businessId = req.nextUrl.searchParams.get("businessId") || "biz-1";
  const db = readDb();
  return NextResponse.json({
    customers: db.customers.filter((c) => c.businessId === businessId),
  });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    businessId?: string;
    name?: string;
    phone?: string;
    email?: string;
    segment?: "VIP" | "Regular" | "New";
  };

  const businessId = body.businessId || "biz-1";
  const name = body.name?.trim();
  const phone = body.phone?.trim();

  if (!name || !phone) {
    return NextResponse.json(
      { error: "Customer name and phone are required." },
      { status: 400 }
    );
  }

  const db = readDb();
  if (!db.businesses.some((b) => b.id === businessId)) {
    return NextResponse.json({ error: "Business not found." }, { status: 404 });
  }

  const newCustomer = {
    id: `cust-${Date.now()}`,
    businessId,
    name,
    phone,
    email: body.email?.trim() || undefined,
    segment: body.segment || "New",
    totalSpent: 0,
    outstandingBalance: 0,
    createdAt: new Date().toISOString(),
  };

  db.customers.push(newCustomer);
  db.auditLogs.push({
    id: `aud-${Date.now()}`,
    businessId,
    actor: "Owner",
    action: "CUSTOMER_ADDED",
    summary: `Registered customer ${newCustomer.name} (${newCustomer.phone})`,
    createdAt: new Date().toISOString(),
  });

  writeDb(db);
  return NextResponse.json({ customer: newCustomer }, { status: 201 });
}
