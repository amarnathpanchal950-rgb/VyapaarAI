import { BusinessSnapshot, DemoProduct } from "@/types/vyapaar";

const INITIAL_PRODUCTS: DemoProduct[] = [
  {
    sku: "ST-101",
    name: "Notebooks (A4 Ruled Pack)",
    stock: 145,
    reorderLevel: 30,
    unitPrice: 180,
  },
  {
    sku: "ST-104",
    name: "Blue Gel Pens (Box of 20)",
    stock: 6,
    reorderLevel: 15,
    unitPrice: 240,
  },
  {
    sku: "ST-209",
    name: "A4 Printer Paper Ream",
    stock: 4,
    reorderLevel: 10,
    unitPrice: 320,
  },
  {
    sku: "ST-312",
    name: "Document Folders (Pack of 10)",
    stock: 95,
    reorderLevel: 20,
    unitPrice: 150,
  },
];

/**
 * Clearly marked demonstration data used before Supabase PostgreSQL integration.
 */
export const DEMO_BUSINESS_SNAPSHOT: BusinessSnapshot = {
  isDemoData: true,
  businessName: "Bharat Traders & Stationery",
  currency: "INR",
  todaySales: 12500,
  weeklySales: 78400,
  monthlyRevenue: 318000,
  todayExpenses: 3200,
  topSellingProduct: "Notebooks (A4 Ruled Pack)",
  totalInventoryUnits: INITIAL_PRODUCTS.reduce((sum, p) => sum + p.stock, 0),
  products: INITIAL_PRODUCTS,
  lowStockProducts: INITIAL_PRODUCTS.filter((p) => p.stock <= p.reorderLevel),
  customers: [
    {
      id: "CUST-01",
      name: "Rahul Sharma",
      phone: "+91 98765 43210",
      totalSpent: 18400,
      outstandingBalance: 0,
    },
    {
      id: "CUST-02",
      name: "Priya Nair",
      phone: "+91 98450 11223",
      totalSpent: 24900,
      outstandingBalance: 5100,
    },
    {
      id: "CUST-03",
      name: "Kiran Enterprises",
      phone: "+91 99001 77889",
      totalSpent: 41200,
      outstandingBalance: 3350,
    },
  ],
  recentInvoices: [
    {
      id: "INV-2026-041",
      customer: "Rahul Sharma",
      amount: 4200,
      status: "paid",
      items: "Notebooks x20, Gel Pens x5",
      date: "Today, 11:20 AM",
    },
    {
      id: "INV-2026-042",
      customer: "Priya Nair",
      amount: 5100,
      status: "pending",
      items: "A4 Paper Reams x10, Folders x30",
      date: "Today, 02:45 PM",
    },
    {
      id: "INV-2026-043",
      customer: "Kiran Enterprises",
      amount: 3200,
      status: "paid",
      items: "Notebooks x15",
      date: "Today, 04:10 PM",
    },
  ],
  pendingReceivables: 8450,
};
