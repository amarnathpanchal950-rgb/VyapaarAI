import QRCode from "qrcode";
import { DemoInvoice } from "@/types/vyapaar";

/**
 * Generates a GST-formatted printable/PDF invoice with an embedded UPI QR code.
 */
export async function downloadInvoicePdf(
  invoice: DemoInvoice,
  businessName: string,
  upiId = "bizpilot@upi"
): Promise<void> {
  if (typeof window === "undefined") return;

  const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
    businessName
  )}&am=${invoice.amount}&cu=INR&tn=${encodeURIComponent(invoice.id)}`;

  let qrDataUrl = "";
  try {
    qrDataUrl = await QRCode.toDataURL(upiUri, { width: 130, margin: 1 });
  } catch {
    qrDataUrl = "";
  }

  const printWindow = window.open("", "_blank", "width=820,height=920");
  if (!printWindow) return;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(invoice.id)} - ${escapeHtml(businessName)}</title>
  <style>
    body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; padding: 40px; max-width: 720px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0ea5e9; padding-bottom: 16px; margin-bottom: 24px; }
    .brand { font-size: 22px; font-weight: 700; color: #0284c7; }
    .meta { text-align: right; font-size: 13px; color: #475569; }
    .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 10px 8px; text-align: left; font-size: 14px; }
    th { background: #f1f5f9; font-weight: 600; }
    .summary-row { display: flex; justify-content: space-between; align-items: center; margin-top: 24px; }
    .total { font-size: 20px; font-weight: 700; color: #059669; }
    .qr-box { text-align: center; border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px; background: #fff; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; text-transform: uppercase; background: ${
      invoice.status === "paid" ? "#d1fae5" : "#fef3c7"
    }; color: ${invoice.status === "paid" ? "#065f46" : "#92400e"}; }
    .footer { margin-top: 36px; font-size: 12px; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">${escapeHtml(businessName)}</div>
      <div style="font-size:12px;color:#64748b;margin-top:4px;">Tax Invoice · Powered by BizPilot AI / VyapaarAI</div>
    </div>
    <div class="meta">
      <div><strong>Invoice:</strong> ${escapeHtml(invoice.id)}</div>
      <div><strong>Date:</strong> ${escapeHtml(invoice.date)}</div>
      <div style="margin-top:6px;"><span class="badge">${escapeHtml(invoice.status)}</span></div>
    </div>
  </div>

  <div class="box">
    <div style="font-size:12px;color:#64748b;text-transform:uppercase;font-weight:700;">Billed To</div>
    <div style="font-size:16px;font-weight:600;margin-top:4px;">${escapeHtml(invoice.customer)}</div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Items Summary</th>
        <th style="text-align:right;">Total Amount (INR)</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>${escapeHtml(invoice.items)}</td>
        <td style="text-align:right;font-weight:600;">₹${invoice.amount.toLocaleString("en-IN")}</td>
      </tr>
    </tbody>
  </table>

  <div class="summary-row">
    ${
      qrDataUrl
        ? `<div class="qr-box">
             <img src="${qrDataUrl}" alt="UPI QR Code" width="110" height="110" />
             <div style="font-size:11px;color:#475569;margin-top:4px;">Scan to Pay via UPI<br/><strong>${escapeHtml(upiId)}</strong></div>
           </div>`
        : "<div></div>"
    }
    <div class="total">Grand Total: ₹${invoice.amount.toLocaleString("en-IN")}</div>
  </div>

  <div class="footer">
    Thank you for your business! · Generated with BizPilot AI / VyapaarAI
  </div>

  <script>
    window.onload = function() { window.print(); };
  </script>
</body>
</html>`;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
