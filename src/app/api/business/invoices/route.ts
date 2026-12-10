import { NextRequest, NextResponse } from "next/server";
import { InvoiceItemRecord, readDb, writeDb } from "@/lib/serverDb";

export async function GET(req: NextRequest) {
  const businessId = req.nextUrl.searchParams.get("businessId") || "biz-1";
  const db = readDb();
  return NextResponse.json({
    invoices: db.invoices.filter((i) => i.businessId === businessId),
  });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    businessId?: string;
    customerName?: string;
    items?: Array<{
      productId?: string;
      name?: string;
      unitPrice?: number;
      quantity: number;
    }>;
    discount?: number;
    gstRate?: number;
    paymentMethod?: "UPI" | "Cash" | "Card" | "Udhaar";
    status?: "paid" | "unpaid" | "partial";
  };

  const businessId = body.businessId || "biz-1";
  const customerName = body.customerName?.trim();
  const reqItems = body.items || [];

  if (!customerName || reqItems.length === 0) {
    return NextResponse.json(
      { error: "customerName and at least one item are required." },
      { status: 400 }
    );
  }

  const db = readDb();
  const business = db.businesses.find((b) => b.id === businessId);
  if (!business) {
    return NextResponse.json({ error: "Business not found." }, { status: 404 });
  }

  // Validate all items & stock atomically before mutating anything
  const lineItems: InvoiceItemRecord[] = [];
  for (const item of reqItems) {
    const qty = Math.max(1, Math.round(Number(item.quantity)));
    if (item.productId) {
      const prod = db.products.find(
        (p) => p.id === item.productId && p.businessId === businessId
      );
      if (!prod) {
        return NextResponse.json(
          { error: `Product ${item.productId} not found in this business.` },
          { status: 404 }
        );
      }
      if (prod.stock < qty) {
        return NextResponse.json(
          {
            error: `Insufficient stock for ${prod.name}: available ${prod.stock}, requested ${qty}.`,
          },
          { status: 400 }
        );
      }
      lineItems.push({
        productId: prod.id,
        sku: prod.sku,
        name: prod.name,
        quantity: qty,
        unitPrice: prod.unitPrice,
        lineTotal: qty * prod.unitPrice,
      });
    } else if (item.name?.trim() && Number(item.unitPrice) >= 0) {
      const price = Number(item.unitPrice);
      lineItems.push({
        productId: `custom-${Date.now()}`,
        sku: "CUSTOM",
        name: item.name.trim(),
        quantity: qty,
        unitPrice: price,
        lineTotal: qty * price,
      });
    } else {
      return NextResponse.json(
        { error: "Each item must include a valid productId or name and unitPrice." },
        { status: 400 }
      );
    }
  }

  // Apply stock deduction & create invoice
  const nowIso = new Date().toISOString();
  const invoiceNumber = `INV-2026-${String(db.invoices.length + 41).padStart(3, "0")}`;

  for (const line of lineItems) {
    const prod = db.products.find((p) => p.id === line.productId);
    if (prod) {
      prod.stock -= line.quantity;
      db.stockMovements.push({
        id: `stk-${Date.now()}-${prod.sku}`,
        businessId,
        productName: prod.name,
        change: -line.quantity,
        reason: `Invoice ${invoiceNumber}`,
        createdAt: nowIso,
      });
    }
  }

  const subtotal = lineItems.reduce((s, l) => s + l.lineTotal, 0);
  const discount = Math.max(0, Math.min(subtotal, Number(body.discount ?? 0)));
  const taxable = subtotal - discount;
  const gstRate =
    typeof body.gstRate === "number" ? body.gstRate : business.taxRate;
  const gstAmount = Math.round((taxable * gstRate) / 100);
  const totalAmount = taxable + gstAmount;
  const paymentMethod =
    body.paymentMethod || (body.status === "unpaid" ? "Udhaar" : "UPI");
  const status =
    body.status || (paymentMethod === "Udhaar" ? "unpaid" : "paid");

  const customer = db.customers.find(
    (c) =>
      c.businessId === businessId &&
      c.name.toLowerCase() === customerName.toLowerCase()
  );
  if (customer) {
    customer.totalSpent += totalAmount;
    if (status !== "paid") {
      customer.outstandingBalance += totalAmount;
    }
  }

  const newInvoice = {
    id: `inv-${Date.now()}`,
    businessId,
    invoiceNumber,
    customerId: customer?.id,
    customerName: customer ? customer.name : customerName,
    items: lineItems,
    subtotal,
    discount,
    gstRate,
    gstAmount,
    totalAmount,
    paymentMethod,
    status,
    createdAt: nowIso,
  };

  db.invoices.push(newInvoice);
  db.auditLogs.push({
    id: `aud-${Date.now()}`,
    businessId,
    actor: "Billing Agent",
    action: "INVOICE_CREATED",
    summary: `Created ${invoiceNumber} for ${newInvoice.customerName} (₹${totalAmount.toLocaleString("en-IN")})`,
    createdAt: nowIso,
  });

  writeDb(db);
  return NextResponse.json({ invoice: newInvoice }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = (await req.json()) as {
    businessId?: string;
    invoiceId?: string;
    status?: "paid" | "unpaid" | "partial";
  };
  const businessId = body.businessId || "biz-1";
  const db = readDb();
  const inv = db.invoices.find(
    (i) => i.id === body.invoiceId && i.businessId === businessId
  );
  if (!inv) {
    return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
  }
  inv.status = body.status || "paid";
  writeDb(db);
  return NextResponse.json({ invoice: inv });
}

export async function DELETE(req: NextRequest) {
  const businessId = req.nextUrl.searchParams.get("businessId") || "biz-1";
  const invoiceId = req.nextUrl.searchParams.get("invoiceId");
  const db = readDb();

  const idx = db.invoices.findIndex(
    (i) => i.id === invoiceId && i.businessId === businessId
  );
  if (idx === -1) {
    return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
  }

  const [cancelled] = db.invoices.splice(idx, 1);
  const nowIso = new Date().toISOString();

  // Restore inventory stock atomically
  for (const item of cancelled.items) {
    const prod = db.products.find(
      (p) => p.id === item.productId && p.businessId === businessId
    );
    if (prod) {
      prod.stock += item.quantity;
      db.stockMovements.push({
        id: `stk-${Date.now()}-${prod.sku}`,
        businessId,
        productName: prod.name,
        change: item.quantity,
        reason: `Cancelled ${cancelled.invoiceNumber} (stock restored)`,
        createdAt: nowIso,
      });
    }
  }

  db.auditLogs.push({
    id: `aud-${Date.now()}`,
    businessId,
    actor: "Billing Agent",
    action: "INVOICE_CANCELLED_STOCK_RESTORED",
    summary: `Cancelled ${cancelled.invoiceNumber} and restored stock for ${cancelled.items.length} item(s).`,
    createdAt: nowIso,
  });

  writeDb(db);
  return NextResponse.json({ cancelledId: cancelled.id });
}
