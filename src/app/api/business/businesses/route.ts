import { NextRequest, NextResponse } from "next/server";
import { PaymentMethod, readDb, writeDb } from "@/lib/serverDb";

export async function GET() {
  const db = readDb();
  return NextResponse.json({ businesses: db.businesses });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    name?: string;
    category?: string;
    ownerName?: string;
    email?: string;
    address?: string;
    phone?: string;
    gstin?: string;
    paymentMethods?: PaymentMethod[];
  };

  const name = body.name?.trim();
  const category = body.category?.trim();
  const email = body.email?.trim();
  const address = body.address?.trim();

  if (!name || !category || !email || !address) {
    return NextResponse.json(
      {
        error:
          "Shop name, shop category, email, and address are required.",
      },
      { status: 400 }
    );
  }

  const validMethods: PaymentMethod[] = ["UPI", "Cash", "Card", "Udhaar"];
  const chosenMethods = (body.paymentMethods || ["UPI", "Cash"]).filter((m) =>
    validMethods.includes(m)
  );
  if (chosenMethods.length === 0) {
    return NextResponse.json(
      { error: "Select at least one payment method (e.g., UPI or Cash)." },
      { status: 400 }
    );
  }

  const db = readDb();
  const newBizId = `biz-${Date.now()}`;
  const taxRate =
    category === "Grocery Shop"
      ? 5
      : category === "Clothing Store" || category === "Boutique"
      ? 12
      : 18;

  const newBusiness = {
    id: newBizId,
    name,
    category,
    ownerName: body.ownerName?.trim() || "Shop Owner",
    email,
    address,
    phone: body.phone?.trim() || "+91 98000 00000",
    gstin: body.gstin?.trim() || "29NEWSHOP0001Z5",
    paymentMethods: chosenMethods,
    currency: "INR",
    taxRate,
  };

  db.businesses.push(newBusiness);
  db.auditLogs.push({
    id: `aud-${Date.now()}`,
    businessId: newBizId,
    actor: "Owner",
    action: "SHOP_CREATED",
    summary: `Registered ${name} (${category}) accepting ${chosenMethods.join(", ")}.`,
    createdAt: new Date().toISOString(),
  });

  writeDb(db);
  return NextResponse.json({ business: newBusiness }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = (await req.json()) as {
    id?: string;
    name?: string;
    category?: string;
    ownerName?: string;
    email?: string;
    address?: string;
    phone?: string;
    paymentMethods?: PaymentMethod[];
  };

  if (!body.id) {
    return NextResponse.json({ error: "Shop id is required." }, { status: 400 });
  }

  const db = readDb();
  const biz = db.businesses.find((b) => b.id === body.id);
  if (!biz) {
    return NextResponse.json({ error: "Shop not found." }, { status: 404 });
  }

  if (body.name?.trim()) biz.name = body.name.trim();
  if (body.category?.trim()) biz.category = body.category.trim();
  if (body.ownerName?.trim()) biz.ownerName = body.ownerName.trim();
  if (body.email?.trim()) biz.email = body.email.trim();
  if (body.address?.trim()) biz.address = body.address.trim();
  if (body.phone?.trim()) biz.phone = body.phone.trim();
  if (Array.isArray(body.paymentMethods) && body.paymentMethods.length > 0) {
    biz.paymentMethods = body.paymentMethods;
  }

  writeDb(db);
  return NextResponse.json({ business: biz });
}
