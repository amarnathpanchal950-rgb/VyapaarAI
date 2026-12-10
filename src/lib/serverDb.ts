import fs from "fs";
import path from "path";

export type PaymentMethod = "UPI" | "Cash" | "Card" | "Udhaar";

export interface BusinessRecord {
  id: string;
  name: string;
  category: string;
  ownerName: string;
  email?: string;
  address: string;
  phone: string;
  gstin: string;
  paymentMethods: PaymentMethod[];
  currency: string;
  taxRate: number;
}

export interface ProductRecord {
  id: string;
  businessId: string;
  sku: string;
  name: string;
  category: string;
  purchasePrice: number;
  unitPrice: number;
  stock: number;
  reorderLevel: number;
  supplierId?: string;
}

export interface CustomerRecord {
  id: string;
  businessId: string;
  name: string;
  phone: string;
  email?: string;
  segment: "VIP" | "Regular" | "New";
  totalSpent: number;
  outstandingBalance: number;
  createdAt: string;
}

export interface SupplierRecord {
  id: string;
  businessId: string;
  name: string;
  contact: string;
  category: string;
  outstandingPayable: number;
}

export interface InvoiceItemRecord {
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface InvoiceRecord {
  id: string;
  businessId: string;
  invoiceNumber: string;
  customerId?: string;
  customerName: string;
  items: InvoiceItemRecord[];
  subtotal: number;
  discount: number;
  gstRate: number;
  gstAmount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  status: "paid" | "unpaid" | "partial";
  createdAt: string;
}

export interface ExpenseRecord {
  id: string;
  businessId: string;
  category: string;
  lossType: "Operating" | "Wastage/Spoilage" | "Discount/Damage";
  description: string;
  amount: number;
  date: string;
}

export interface StockMovementRecord {
  id: string;
  businessId: string;
  productName: string;
  change: number;
  reason: string;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  businessId: string;
  actor: string;
  action: string;
  summary: string;
  createdAt: string;
}

export interface DatabaseSchema {
  businesses: BusinessRecord[];
  products: ProductRecord[];
  customers: CustomerRecord[];
  suppliers: SupplierRecord[];
  invoices: InvoiceRecord[];
  expenses: ExpenseRecord[];
  stockMovements: StockMovementRecord[];
  auditLogs: AuditLogRecord[];
}

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "bizpilot-db.json");

function createSeedData(): DatabaseSchema {
  const now = new Date();
  const daysAgo = (d: number) =>
    new Date(now.getTime() - d * 86400000).toISOString();

  return {
    businesses: [
      {
        id: "biz-1",
        name: "Bharat Traders (Example Shop)",
        category: "General Retail",
        ownerName: "Amarnath Panchal",
        email: "contact@bharattraders.in",
        address: "Shop 14, MG Road, Bengaluru, Karnataka 560001",
        phone: "+91 98765 11001",
        gstin: "29AABCU9603R1ZM",
        paymentMethods: ["UPI", "Cash", "Card", "Udhaar"],
        currency: "INR",
        taxRate: 18,
      },
    ],
    products: [
      {
        id: "prod-1",
        businessId: "biz-1",
        sku: "ST-101",
        name: "Notebooks (A4 Ruled Pack)",
        category: "Stationery",
        purchasePrice: 120,
        unitPrice: 180,
        stock: 145,
        reorderLevel: 30,
        supplierId: "sup-1",
      },
      {
        id: "prod-2",
        businessId: "biz-1",
        sku: "ST-104",
        name: "Blue Gel Pens (Box of 20)",
        category: "Writing",
        purchasePrice: 165,
        unitPrice: 240,
        stock: 6,
        reorderLevel: 15,
        supplierId: "sup-1",
      },
      {
        id: "prod-3",
        businessId: "biz-1",
        sku: "ST-209",
        name: "A4 Printer Paper Ream",
        category: "Office Paper",
        purchasePrice: 230,
        unitPrice: 320,
        stock: 4,
        reorderLevel: 10,
        supplierId: "sup-2",
      },
      {
        id: "prod-4",
        businessId: "biz-1",
        sku: "ST-312",
        name: "Document Folders (Pack of 10)",
        category: "Filing",
        purchasePrice: 95,
        unitPrice: 150,
        stock: 95,
        reorderLevel: 20,
        supplierId: "sup-2",
      },
      {
        id: "prod-5",
        businessId: "biz-2",
        sku: "GR-101",
        name: "Sunflower Cooking Oil (5L)",
        category: "Groceries",
        purchasePrice: 540,
        unitPrice: 680,
        stock: 38,
        reorderLevel: 12,
        supplierId: "sup-3",
      },
      {
        id: "prod-6",
        businessId: "biz-2",
        sku: "GR-102",
        name: "Basmati Rice (10kg Bag)",
        category: "Grains",
        purchasePrice: 780,
        unitPrice: 980,
        stock: 5,
        reorderLevel: 10,
        supplierId: "sup-3",
      },
      {
        id: "prod-7",
        businessId: "biz-3",
        sku: "EL-201",
        name: "Wireless Earbuds Pro",
        category: "Audio",
        purchasePrice: 1100,
        unitPrice: 1699,
        stock: 22,
        reorderLevel: 8,
      },
      {
        id: "prod-8",
        businessId: "biz-3",
        sku: "EL-202",
        name: "65W Fast USB-C Charger",
        category: "Accessories",
        purchasePrice: 650,
        unitPrice: 999,
        stock: 4,
        reorderLevel: 10,
      },
      {
        id: "prod-9",
        businessId: "biz-4",
        sku: "CL-301",
        name: "Cotton Formal Shirt",
        category: "Apparel",
        purchasePrice: 550,
        unitPrice: 1199,
        stock: 34,
        reorderLevel: 10,
      },
      {
        id: "prod-10",
        businessId: "biz-4",
        sku: "CL-302",
        name: "Slim Fit Denim Jeans",
        category: "Apparel",
        purchasePrice: 800,
        unitPrice: 1599,
        stock: 7,
        reorderLevel: 10,
      },
      {
        id: "prod-11",
        businessId: "biz-5",
        sku: "BT-401",
        name: "Embroidered Silk Kurti Set",
        category: "Ethnic Wear",
        purchasePrice: 1450,
        unitPrice: 2850,
        stock: 16,
        reorderLevel: 6,
      },
      {
        id: "prod-12",
        businessId: "biz-5",
        sku: "BT-402",
        name: "Handcrafted Organza Dupatta",
        category: "Accessories",
        purchasePrice: 480,
        unitPrice: 950,
        stock: 3,
        reorderLevel: 8,
      },
    ],
    customers: [
      {
        id: "cust-1",
        businessId: "biz-1",
        name: "Rahul Sharma",
        phone: "+91 98765 43210",
        email: "rahul@example.com",
        segment: "VIP",
        totalSpent: 18400,
        outstandingBalance: 0,
        createdAt: daysAgo(14),
      },
      {
        id: "cust-2",
        businessId: "biz-1",
        name: "Priya Nair",
        phone: "+91 98450 11223",
        email: "priya@example.com",
        segment: "Regular",
        totalSpent: 24900,
        outstandingBalance: 5100,
        createdAt: daysAgo(9),
      },
      {
        id: "cust-3",
        businessId: "biz-1",
        name: "Kiran Enterprises",
        phone: "+91 99001 77889",
        email: "accounts@kiranent.in",
        segment: "VIP",
        totalSpent: 41200,
        outstandingBalance: 3350,
        createdAt: daysAgo(4),
      },
      {
        id: "cust-4",
        businessId: "biz-2",
        name: "Anitha Rao",
        phone: "+91 97412 33445",
        segment: "Regular",
        totalSpent: 6400,
        outstandingBalance: 980,
        createdAt: daysAgo(3),
      },
      {
        id: "cust-5",
        businessId: "biz-3",
        name: "Arjun Verma",
        phone: "+91 98860 99881",
        segment: "VIP",
        totalSpent: 15400,
        outstandingBalance: 0,
        createdAt: daysAgo(2),
      },
      {
        id: "cust-6",
        businessId: "biz-4",
        name: "Deepak Kumar",
        phone: "+91 99160 12345",
        segment: "Regular",
        totalSpent: 8900,
        outstandingBalance: 1200,
        createdAt: daysAgo(2),
      },
      {
        id: "cust-7",
        businessId: "biz-5",
        name: "Meera Hegde",
        phone: "+91 98451 67890",
        segment: "VIP",
        totalSpent: 19800,
        outstandingBalance: 0,
        createdAt: daysAgo(1),
      },
    ],
    suppliers: [
      {
        id: "sup-1",
        businessId: "biz-1",
        name: "Navneet Paper & Pens Distributors",
        contact: "+91 98201 55443",
        category: "Stationery",
        outstandingPayable: 4200,
      },
      {
        id: "sup-2",
        businessId: "biz-1",
        name: "Metro Office Supplies Co.",
        contact: "+91 98111 22334",
        category: "Office Paper",
        outstandingPayable: 0,
      },
      {
        id: "sup-3",
        businessId: "biz-2",
        name: "Karnataka Agro Wholesale",
        contact: "+91 94480 66778",
        category: "Groceries",
        outstandingPayable: 8500,
      },
      {
        id: "sup-4",
        businessId: "biz-3",
        name: "TechDistributors India",
        contact: "+91 98455 77112",
        category: "Electronics",
        outstandingPayable: 6200,
      },
      {
        id: "sup-5",
        businessId: "biz-4",
        name: "Surat Textile Mills",
        contact: "+91 98250 88221",
        category: "Clothing",
        outstandingPayable: 3100,
      },
      {
        id: "sup-6",
        businessId: "biz-5",
        name: "Jaipur Artisans & Silk House",
        contact: "+91 98290 44110",
        category: "Boutique Fabrics",
        outstandingPayable: 2500,
      },
    ],
    invoices: [
      {
        id: "inv-1",
        businessId: "biz-1",
        invoiceNumber: "INV-2026-041",
        customerId: "cust-1",
        customerName: "Rahul Sharma",
        items: [
          {
            productId: "prod-1",
            sku: "ST-101",
            name: "Notebooks (A4 Ruled Pack)",
            quantity: 20,
            unitPrice: 180,
            lineTotal: 3600,
          },
        ],
        subtotal: 3600,
        discount: 0,
        gstRate: 18,
        gstAmount: 648,
        totalAmount: 4248,
        paymentMethod: "UPI",
        status: "paid",
        createdAt: daysAgo(0),
      },
      {
        id: "inv-2",
        businessId: "biz-1",
        invoiceNumber: "INV-2026-042",
        customerId: "cust-2",
        customerName: "Priya Nair",
        items: [
          {
            productId: "prod-3",
            sku: "ST-209",
            name: "A4 Printer Paper Ream",
            quantity: 10,
            unitPrice: 320,
            lineTotal: 3200,
          },
          {
            productId: "prod-4",
            sku: "ST-312",
            name: "Document Folders (Pack of 10)",
            quantity: 8,
            unitPrice: 150,
            lineTotal: 1200,
          },
        ],
        subtotal: 4400,
        discount: 78,
        gstRate: 18,
        gstAmount: 778,
        totalAmount: 5100,
        paymentMethod: "Udhaar",
        status: "unpaid",
        createdAt: daysAgo(1),
      },
      {
        id: "inv-3",
        businessId: "biz-1",
        invoiceNumber: "INV-2026-043",
        customerId: "cust-3",
        customerName: "Kiran Enterprises",
        items: [
          {
            productId: "prod-1",
            sku: "ST-101",
            name: "Notebooks (A4 Ruled Pack)",
            quantity: 15,
            unitPrice: 180,
            lineTotal: 2700,
          },
        ],
        subtotal: 2700,
        discount: 0,
        gstRate: 18,
        gstAmount: 486,
        totalAmount: 3186,
        paymentMethod: "Cash",
        status: "paid",
        createdAt: daysAgo(0),
      },
      {
        id: "inv-4",
        businessId: "biz-2",
        invoiceNumber: "INV-2026-101",
        customerId: "cust-4",
        customerName: "Anitha Rao",
        items: [
          {
            productId: "prod-5",
            sku: "GR-101",
            name: "Sunflower Cooking Oil (5L)",
            quantity: 4,
            unitPrice: 680,
            lineTotal: 2720,
          },
        ],
        subtotal: 2720,
        discount: 0,
        gstRate: 5,
        gstAmount: 136,
        totalAmount: 2856,
        paymentMethod: "UPI",
        status: "paid",
        createdAt: daysAgo(0),
      },
      {
        id: "inv-5",
        businessId: "biz-3",
        invoiceNumber: "INV-2026-201",
        customerId: "cust-5",
        customerName: "Arjun Verma",
        items: [
          {
            productId: "prod-7",
            sku: "EL-201",
            name: "Wireless Earbuds Pro",
            quantity: 3,
            unitPrice: 1699,
            lineTotal: 5097,
          },
        ],
        subtotal: 5097,
        discount: 0,
        gstRate: 18,
        gstAmount: 917,
        totalAmount: 6014,
        paymentMethod: "Card",
        status: "paid",
        createdAt: daysAgo(0),
      },
      {
        id: "inv-6",
        businessId: "biz-4",
        invoiceNumber: "INV-2026-301",
        customerId: "cust-6",
        customerName: "Deepak Kumar",
        items: [
          {
            productId: "prod-9",
            sku: "CL-301",
            name: "Cotton Formal Shirt",
            quantity: 3,
            unitPrice: 1199,
            lineTotal: 3597,
          },
        ],
        subtotal: 3597,
        discount: 0,
        gstRate: 12,
        gstAmount: 432,
        totalAmount: 4029,
        paymentMethod: "UPI",
        status: "paid",
        createdAt: daysAgo(0),
      },
      {
        id: "inv-7",
        businessId: "biz-5",
        invoiceNumber: "INV-2026-401",
        customerId: "cust-7",
        customerName: "Meera Hegde",
        items: [
          {
            productId: "prod-11",
            sku: "BT-401",
            name: "Embroidered Silk Kurti Set",
            quantity: 2,
            unitPrice: 2850,
            lineTotal: 5700,
          },
        ],
        subtotal: 5700,
        discount: 0,
        gstRate: 12,
        gstAmount: 684,
        totalAmount: 6384,
        paymentMethod: "Card",
        status: "paid",
        createdAt: daysAgo(0),
      },
    ],
    expenses: [
      {
        id: "exp-1",
        businessId: "biz-1",
        category: "Rent & Utilities",
        lossType: "Operating",
        description: "Shop Electricity & Internet",
        amount: 2400,
        date: daysAgo(0),
      },
      {
        id: "exp-2",
        businessId: "biz-1",
        category: "Damaged Stock",
        lossType: "Discount/Damage",
        description: "Water-damaged paper reams",
        amount: 800,
        date: daysAgo(0),
      },
      {
        id: "exp-3",
        businessId: "biz-2",
        category: "Spoilage",
        lossType: "Wastage/Spoilage",
        description: "Perishable vegetable spoilage",
        amount: 650,
        date: daysAgo(0),
      },
      {
        id: "exp-4",
        businessId: "biz-3",
        category: "Warranty Replacement",
        lossType: "Discount/Damage",
        description: "Defective cable return",
        amount: 950,
        date: daysAgo(0),
      },
      {
        id: "exp-5",
        businessId: "biz-4",
        category: "Store Staff & Rent",
        lossType: "Operating",
        description: "Daily store overhead",
        amount: 1100,
        date: daysAgo(0),
      },
      {
        id: "exp-6",
        businessId: "biz-5",
        category: "Tailoring & Packaging",
        lossType: "Operating",
        description: "Boutique alteration & boxes",
        amount: 1450,
        date: daysAgo(0),
      },
    ],
    stockMovements: [
      {
        id: "stk-1",
        businessId: "biz-1",
        productName: "Notebooks (A4 Ruled Pack)",
        change: -20,
        reason: "Invoice INV-2026-041",
        createdAt: daysAgo(0),
      },
      {
        id: "stk-2",
        businessId: "biz-1",
        productName: "A4 Printer Paper Ream",
        change: -10,
        reason: "Invoice INV-2026-042",
        createdAt: daysAgo(1),
      },
    ],
    auditLogs: [
      {
        id: "aud-1",
        businessId: "biz-1",
        actor: "Billing Agent",
        action: "INVOICE_CREATED",
        summary: "Generated INV-2026-041 for Rahul Sharma (₹4,248 via UPI)",
        createdAt: daysAgo(0),
      },
      {
        id: "aud-2",
        businessId: "biz-1",
        actor: "Inventory Agent",
        action: "LOW_STOCK_ALERT",
        summary: "Detected low stock on Blue Gel Pens (6) & A4 Paper Ream (4)",
        createdAt: daysAgo(0),
      },
    ],
  };
}

export function readDb(): DatabaseSchema {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedData();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), "utf-8");
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as DatabaseSchema;
    // If older DB lacks newly added shop fields, upgrade cleanly
    if (!parsed.businesses?.[0]?.address) {
      const seed = createSeedData();
      fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), "utf-8");
      return seed;
    }
    return parsed;
  } catch {
    const seed = createSeedData();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), "utf-8");
    return seed;
  }
}

export function writeDb(db: DatabaseSchema): void {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

export function getDashboardAnalytics(
  businessId: string,
  range: "today" | "7d" | "30d" = "30d"
) {
  const db = readDb();
  const business =
    db.businesses.find((b) => b.id === businessId) || db.businesses[0];
  const bid = business.id;

  const now = Date.now();
  const cutoffMs =
    range === "today"
      ? 24 * 3600 * 1000
      : range === "7d"
      ? 7 * 24 * 3600 * 1000
      : 30 * 24 * 3600 * 1000;

  const allInvoices = db.invoices.filter((i) => i.businessId === bid);
  const filteredInvoices = allInvoices.filter(
    (i) => now - new Date(i.createdAt).getTime() <= cutoffMs
  );

  const allExpenses = db.expenses.filter((e) => e.businessId === bid);
  const filteredExpenses = allExpenses.filter(
    (e) => now - new Date(e.date).getTime() <= cutoffMs
  );

  const products = db.products.filter((p) => p.businessId === bid);
  const customers = db.customers.filter((c) => c.businessId === bid);
  const suppliers = db.suppliers.filter((s) => s.businessId === bid);
  const stockMovements = db.stockMovements.filter((s) => s.businessId === bid);
  const auditLogs = db.auditLogs.filter((a) => a.businessId === bid);

  const totalRevenue = filteredInvoices.reduce(
    (sum, i) => sum + i.totalAmount,
    0
  );
  const totalSales = filteredInvoices
    .filter((i) => i.status === "paid")
    .reduce((sum, i) => sum + i.totalAmount, 0);
  const totalExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
  const estimatedGrossProfit = totalRevenue - totalExpenses;

  // Today specific Income vs Losses
  const todayKey = new Date(now).toISOString().slice(0, 10);
  const todayIncome = allInvoices
    .filter((i) => i.createdAt.slice(0, 10) === todayKey)
    .reduce((sum, i) => sum + i.totalAmount, 0);
  const todayLosses = allExpenses
    .filter((e) => e.date.slice(0, 10) === todayKey)
    .reduce((sum, e) => sum + e.amount, 0);
  const todayNetBenefit = todayIncome - todayLosses;

  // Payment method breakdown
  const paymentMethods: PaymentMethod[] = ["UPI", "Cash", "Card", "Udhaar"];
  const paymentBreakdown = paymentMethods.map((method) => ({
    method,
    amount: filteredInvoices
      .filter((i) => (i.paymentMethod || "UPI") === method)
      .reduce((s, i) => s + i.totalAmount, 0),
    count: filteredInvoices.filter((i) => (i.paymentMethod || "UPI") === method)
      .length,
  }));

  const totalOrders = filteredInvoices.length;
  const totalCustomers = customers.length;
  const pendingPayments = allInvoices
    .filter((i) => i.status !== "paid")
    .reduce((sum, i) => sum + i.totalAmount, 0);
  const lowStockProducts = products.filter((p) => p.stock <= p.reorderLevel);

  // 7-day Income, Losses & Benefit series
  const dayBuckets: Array<{
    day: string;
    revenue: number;
    expenses: number;
    profit: number;
    orders: number;
  }> = [];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now - offset * 86400000);
    const label =
      offset === 0
        ? "Today"
        : d.toLocaleDateString("en-IN", { weekday: "short" });
    const dayKey = d.toISOString().slice(0, 10);

    const rev = allInvoices
      .filter((inv) => inv.createdAt.slice(0, 10) === dayKey)
      .reduce((s, i) => s + i.totalAmount, 0);
    const exp = allExpenses
      .filter((e) => e.date.slice(0, 10) === dayKey)
      .reduce((s, e) => s + e.amount, 0);
    const ordersCount = allInvoices.filter(
      (inv) => inv.createdAt.slice(0, 10) === dayKey
    ).length;

    dayBuckets.push({
      day: label,
      revenue: rev,
      expenses: exp,
      profit: rev - exp,
      orders: ordersCount,
    });
  }

  // Product performance chart
  const productPerfMap = new Map<
    string,
    { name: string; revenue: number; units: number }
  >();
  for (const inv of filteredInvoices) {
    for (const item of inv.items) {
      const existing = productPerfMap.get(item.sku) || {
        name: item.name.split("(")[0].trim(),
        revenue: 0,
        units: 0,
      };
      existing.revenue += item.lineTotal;
      existing.units += item.quantity;
      productPerfMap.set(item.sku, existing);
    }
  }
  const productPerformance = Array.from(productPerfMap.values()).sort(
    (a, b) => b.revenue - a.revenue
  );

  // Smart Alerts
  const alerts: Array<{
    id: string;
    severity: "warning" | "info" | "danger";
    title: string;
    detail: string;
  }> = [];

  for (const p of lowStockProducts) {
    alerts.push({
      id: `alert-stk-${p.id}`,
      severity: p.stock <= 5 ? "danger" : "warning",
      title: `Low Stock: ${p.name}`,
      detail: `Only ${p.stock} units left (reorder level: ${p.reorderLevel}).`,
    });
  }

  for (const inv of allInvoices.filter((i) => i.status !== "paid")) {
    alerts.push({
      id: `alert-inv-${inv.id}`,
      severity: "warning",
      title: `Pending Payment: ${inv.customerName}`,
      detail: `${inv.invoiceNumber} · ₹${inv.totalAmount.toLocaleString("en-IN")} unpaid.`,
    });
  }

  for (const sup of suppliers.filter((s) => s.outstandingPayable > 0)) {
    alerts.push({
      id: `alert-sup-${sup.id}`,
      severity: "info",
      title: `Supplier Balance: ${sup.name}`,
      detail: `₹${sup.outstandingPayable.toLocaleString("en-IN")} payable.`,
    });
  }

  const topProduct = productPerformance[0]?.name || products[0]?.name || "N/A";
  const aiInsights = {
    summary: `${business.name} (${business.category}) earned ₹${todayIncome.toLocaleString("en-IN")} today with ₹${todayLosses.toLocaleString("en-IN")} in expenses/losses — net today benefit: ₹${todayNetBenefit.toLocaleString("en-IN")}.`,
    problems:
      lowStockProducts.length > 0
        ? `${lowStockProducts.length} product(s) are below reorder level (${lowStockProducts.map((p) => p.name).join(", ")}).`
        : "No critical stock shortages detected.",
    opportunities: `Top-selling product is ${topProduct}. Promoting UPI instant checkout reduces Udhaar delays.`,
    inventoryRecommendation:
      lowStockProducts.length > 0
        ? `Restock ${lowStockProducts[0].name} immediately to avoid lost sales.`
        : "Inventory levels are healthy across all SKUs.",
    paymentReminder:
      pendingPayments > 0
        ? `₹${pendingPayments.toLocaleString("en-IN")} in pending Udhaar invoices can be collected via automated reminders.`
        : "All customer invoices are settled.",
  };

  return {
    business,
    businesses: db.businesses,
    kpis: {
      totalRevenue,
      totalSales,
      totalExpenses,
      estimatedGrossProfit,
      todayIncome,
      todayLosses,
      todayNetBenefit,
      totalOrders,
      totalCustomers,
      pendingPayments,
      lowStockCount: lowStockProducts.length,
    },
    charts: {
      revenueVsExpenses: dayBuckets,
      productPerformance,
      paymentBreakdown,
    },
    alerts,
    aiInsights,
    products,
    customers,
    suppliers,
    invoices: allInvoices.slice().reverse(),
    expenses: allExpenses.slice().reverse(),
    stockMovements: stockMovements.slice().reverse().slice(0, 12),
    auditLogs: auditLogs.slice().reverse().slice(0, 15),
  };
}
