import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/serverDb";

export async function GET(req: NextRequest) {
  const businessId = req.nextUrl.searchParams.get("businessId") || "biz-1";
  const db = readDb();
  return NextResponse.json({
    suppliers: db.suppliers.filter((s) => s.businessId === businessId),
  });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    businessId?: string;
    name?: string;
    contact?: string;
    category?: string;
  };

  const businessId = body.businessId || "biz-1";
  const name = body.name?.trim();
  const contact = body.contact?.trim();

  if (!name || !contact) {
    return NextResponse.json(
      { error: "Supplier name and contact are required." },
      { status: 400 }
    );
  }

  const db = readDb();
  const newSupplier = {
    id: `sup-${Date.now()}`,
    businessId,
    name,
    contact,
    category: body.category?.trim() || "General",
    outstandingPayable: 0,
  };

  db.suppliers.push(newSupplier);
  db.auditLogs.push({
    id: `aud-${Date.now()}`,
    businessId,
    actor: "Owner",
    action: "SUPPLIER_ADDED",
    summary: `Added supplier ${newSupplier.name}`,
    createdAt: new Date().toISOString(),
  });

  writeDb(db);
  return NextResponse.json({ supplier: newSupplier }, { status: 201 });
}
