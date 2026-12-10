import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/serverDb";

export async function GET(req: NextRequest) {
  const businessId = req.nextUrl.searchParams.get("businessId") || "biz-1";
  const db = readDb();
  return NextResponse.json({
    products: db.products.filter((p) => p.businessId === businessId),
  });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    businessId?: string;
    sku?: string;
    name?: string;
    category?: string;
    purchasePrice?: number;
    unitPrice?: number;
    stock?: number;
    reorderLevel?: number;
  };

  const businessId = body.businessId || "biz-1";
  const name = body.name?.trim();
  const sku = body.sku?.trim() || `SKU-${Date.now().toString().slice(-4)}`;

  if (!name || typeof body.unitPrice !== "number" || body.unitPrice < 0) {
    return NextResponse.json(
      { error: "Product name and valid unitPrice are required." },
      { status: 400 }
    );
  }

  const db = readDb();
  if (!db.businesses.some((b) => b.id === businessId)) {
    return NextResponse.json({ error: "Business not found." }, { status: 404 });
  }

  const newProduct = {
    id: `prod-${Date.now()}`,
    businessId,
    sku,
    name,
    category: body.category?.trim() || "General",
    purchasePrice: Math.max(0, Number(body.purchasePrice ?? body.unitPrice * 0.7)),
    unitPrice: Number(body.unitPrice),
    stock: Math.max(0, Math.round(Number(body.stock ?? 0))),
    reorderLevel: Math.max(1, Math.round(Number(body.reorderLevel ?? 10))),
  };

  db.products.push(newProduct);
  db.stockMovements.push({
    id: `stk-${Date.now()}`,
    businessId,
    productName: newProduct.name,
    change: newProduct.stock,
    reason: "Initial product added",
    createdAt: new Date().toISOString(),
  });
  db.auditLogs.push({
    id: `aud-${Date.now()}`,
    businessId,
    actor: "Owner",
    action: "PRODUCT_ADDED",
    summary: `Added ${newProduct.name} (${newProduct.stock} units @ ₹${newProduct.unitPrice})`,
    createdAt: new Date().toISOString(),
  });

  writeDb(db);
  return NextResponse.json({ product: newProduct }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = (await req.json()) as {
    businessId?: string;
    productId?: string;
    addStock?: number;
  };
  const businessId = body.businessId || "biz-1";
  const db = readDb();
  const prod = db.products.find(
    (p) => p.id === body.productId && p.businessId === businessId
  );

  if (!prod) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const delta = Math.round(Number(body.addStock ?? 0));
  if (prod.stock + delta < 0) {
    return NextResponse.json(
      { error: "Stock cannot become negative." },
      { status: 400 }
    );
  }

  prod.stock += delta;
  db.stockMovements.push({
    id: `stk-${Date.now()}`,
    businessId,
    productName: prod.name,
    change: delta,
    reason: delta >= 0 ? "Manual restock" : "Manual adjustment",
    createdAt: new Date().toISOString(),
  });
  writeDb(db);
  return NextResponse.json({ product: prod });
}

export async function DELETE(req: NextRequest) {
  const businessId = req.nextUrl.searchParams.get("businessId") || "biz-1";
  const productId = req.nextUrl.searchParams.get("productId");
  const db = readDb();
  const idx = db.products.findIndex(
    (p) => p.id === productId && p.businessId === businessId
  );
  if (idx === -1) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }
  const [removed] = db.products.splice(idx, 1);
  db.auditLogs.push({
    id: `aud-${Date.now()}`,
    businessId,
    actor: "Owner",
    action: "PRODUCT_DELETED",
    summary: `Removed ${removed.name} (${removed.sku})`,
    createdAt: new Date().toISOString(),
  });
  writeDb(db);
  return NextResponse.json({ deleted: removed.id });
}
