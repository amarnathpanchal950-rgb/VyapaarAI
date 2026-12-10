import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { DEMO_BUSINESS_SNAPSHOT } from "@/data/demoBusinessData";
import {
  BusinessSnapshot,
  DetectedLanguage,
  InvoicePreview,
  InvoicePreviewItem,
  PaymentReminderDraft,
  RestockSuggestion,
  RestockSuggestionItem,
  SupportedLanguage,
} from "@/types/vyapaar";

interface ChatRequestBody {
  message?: string;
  preferredLanguage?: SupportedLanguage;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  businessSnapshot?: BusinessSnapshot;
}

const TOOLS: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "prepare_invoice_preview",
      description:
        "Billing Agent: Prepare a structured invoice preview for user confirmation whenever the user asks to create, generate, or draft an invoice/bill for a customer.",
      parameters: {
        type: "object",
        properties: {
          customerName: {
            type: "string",
            description: "Name of the customer (e.g., Rahul Sharma, Priya Nair).",
          },
          items: {
            type: "array",
            description: "List of products and quantities to include in the invoice.",
            items: {
              type: "object",
              properties: {
                productQuery: {
                  type: "string",
                  description: "Product name or SKU (e.g., Notebooks, Gel Pens, Paper Ream).",
                },
                quantity: {
                  type: "number",
                  description: "Quantity requested (must be >= 1).",
                },
              },
              required: ["productQuery", "quantity"],
            },
          },
        },
        required: ["customerName", "items"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "prepare_restock_suggestion",
      description:
        "Inventory Agent: Inspect low-stock products and prepare a restock purchase order suggestion for user approval.",
      parameters: {
        type: "object",
        properties: {
          includeAllLowStock: {
            type: "boolean",
            description: "Whether to include all products currently at or below reorder level.",
          },
        },
        required: ["includeAllLowStock"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "draft_payment_reminder",
      description:
        "Communication Agent: Draft a polite payment reminder message in English, Hindi, or Kannada for a customer with an outstanding balance.",
      parameters: {
        type: "object",
        properties: {
          customerName: {
            type: "string",
            description: "Name of the customer with pending payment (e.g., Priya Nair, Kiran Enterprises).",
          },
          language: {
            type: "string",
            enum: ["en", "hi", "kn"],
            description: "Language for the payment reminder message.",
          },
        },
        required: ["customerName", "language"],
      },
    },
  },
];

function buildInvoicePreview(
  snapshot: BusinessSnapshot,
  customerName: string,
  requestedItems: Array<{ productQuery: string; quantity: number }>
): { preview?: InvoicePreview; error?: string } {
  const matchedCustomer = snapshot.customers.find((c) =>
    c.name.toLowerCase().includes(customerName.toLowerCase())
  );
  const resolvedCustomer = matchedCustomer ? matchedCustomer.name : customerName;

  const lineItems: InvoicePreviewItem[] = [];
  for (const reqItem of requestedItems) {
    const qty = Math.max(1, Math.round(reqItem.quantity || 1));
    const q = reqItem.productQuery.toLowerCase();
    const product = snapshot.products.find(
      (p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase() === q
    );

    if (!product) {
      return {
        error: `Product matching "${reqItem.productQuery}" was not found in inventory.`,
      };
    }
    if (product.stock < qty) {
      return {
        error: `Insufficient stock for ${product.name}: requested ${qty}, available ${product.stock}.`,
      };
    }

    lineItems.push({
      sku: product.sku,
      name: product.name,
      quantity: qty,
      unitPrice: product.unitPrice,
      lineTotal: qty * product.unitPrice,
    });
  }

  if (lineItems.length === 0) {
    return { error: "At least one product is required to prepare an invoice." };
  }

  const subtotal = lineItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const gstRate = 18;
  const gstAmount = Math.round((subtotal * gstRate) / 100);
  const totalAmount = subtotal + gstAmount;

  return {
    preview: {
      id: `INV-2026-${String(snapshot.recentInvoices.length + 41).padStart(3, "0")}`,
      customerName: resolvedCustomer,
      items: lineItems,
      subtotal,
      gstRate,
      gstAmount,
      totalAmount,
      status: "pending_approval",
    },
  };
}

function buildRestockSuggestion(snapshot: BusinessSnapshot): {
  suggestion?: RestockSuggestion;
  message?: string;
} {
  if (snapshot.lowStockProducts.length === 0) {
    return { message: "All products are currently well stocked above reorder levels." };
  }

  const items: RestockSuggestionItem[] = snapshot.lowStockProducts.map((p) => {
    const suggestedAddQty = Math.max(20, p.reorderLevel * 2 - p.stock);
    const wholesaleUnit = Math.round(p.unitPrice * 0.72);
    return {
      sku: p.sku,
      name: p.name,
      currentStock: p.stock,
      suggestedAddQty,
      estimatedCost: suggestedAddQty * wholesaleUnit,
    };
  });

  return {
    suggestion: {
      id: `RST-${Date.now().toString().slice(-4)}`,
      items,
      totalEstimatedCost: items.reduce((sum, i) => sum + i.estimatedCost, 0),
      status: "pending_approval",
    },
  };
}

function buildPaymentReminder(
  snapshot: BusinessSnapshot,
  customerName: string,
  language: DetectedLanguage
): { reminder?: PaymentReminderDraft; error?: string } {
  const customer = snapshot.customers.find((c) =>
    c.name.toLowerCase().includes(customerName.toLowerCase())
  );

  if (!customer) {
    return { error: `Customer "${customerName}" not found in directory.` };
  }
  if (customer.outstandingBalance <= 0) {
    return {
      error: `${customer.name} has no pending balance (₹0 due).`,
    };
  }

  const amt = customer.outstandingBalance.toLocaleString("en-IN");
  let messageText = `Hello ${customer.name}, gentle reminder from ${snapshot.businessName}: your pending balance of ₹${amt} is due. Please let us know if you need any assistance. Thank you!`;

  if (language === "hi") {
    messageText = `नमस्ते ${customer.name} जी, ${snapshot.businessName} की ओर से विनम्र अनुस्मारक: आपका ₹${amt} का भुगतान शेष है। कृपया सुविधा अनुसार भुगतान करें। धन्यवाद!`;
  } else if (language === "kn") {
    messageText = `ನಮಸ್ಕಾರ ${customer.name} ಅವರೇ, ${snapshot.businessName} ವತಿಯಿಂದ ಸೌಜನ್ಯಯುತ ನೆನಪು: ನಿಮ್ಮ ₹${amt} ಬಾಕಿ ಮೊತ್ತ ಪಾವತಿಗೆ ಬಾಕಿ ಇದೆ. ದಯವಿಟ್ಟು ಪಾವತಿಸಿ. ಧನ್ಯವಾದಗಳು!`;
  }

  return {
    reminder: {
      id: `MSG-${Date.now().toString().slice(-4)}`,
      customerName: customer.name,
      phone: customer.phone,
      amountDue: customer.outstandingBalance,
      language,
      messageText,
      status: "draft",
    },
  };
}

function buildSystemPrompt(snapshot: BusinessSnapshot): string {
  return `You are VyapaarAI, a friendly, trustworthy, intelligent 3D human AI Business Manager for small business owners in India.
You orchestrate specialized agents: Billing Agent, Inventory Agent, Customer Agent, Communication Agent, Sales Analytics Agent, and Language Agent.

Personality:
- Warm, approachable, empathetic, professional, and concise (2-4 sentences unless detailed breakdown is requested).
- Honest that you are an AI business manager assistant.
- Celebrate business wins, give gentle warnings on low stock or pending payments, and explain numbers simply.

Language Intelligence:
- Fluent in English, Hindi (हिन्दी), Kannada (ಕನ್ನಡ), Tamil (தமிழ்), Telugu (తెలుగు), Marathi (मराठी), Bengali (বাংলা), Gujarati (ગુજરાતી), Malayalam (മലയാളം), and Punjabi (ਪੰਜਾਬੀ), including mixed-language.
- Automatically detect the user's language and reply in that SAME language using natural script.

Current Business Snapshot (DEMONSTRATION DATA):
${JSON.stringify(snapshot, null, 2)}

Agentic Rules:
- Only cite numbers present in the Business Snapshot above.
- Use \`prepare_invoice_preview\` for invoices, \`prepare_restock_suggestion\` for low-stock restocking, and \`draft_payment_reminder\` for customer payment reminders.
- NEVER claim an invoice, restock, or external message was executed until the user approves it in the dashboard card.
- Output ONLY valid JSON matching:
{
  "reply": "string",
  "language": "en" | "hi" | "kn" | "ta" | "te" | "mr" | "bn" | "gu" | "ml" | "pa",
  "avatarState": "speaking" | "happy" | "explaining" | "warning",
  "suggestedFollowUps": ["string", "string"]
}`;
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey && !geminiKey) {
      return NextResponse.json(
        {
          error: "OPENAI_API_KEY_MISSING",
          message:
            "No AI API key is configured. Add GEMINI_API_KEY or OPENAI_API_KEY to vyapaarai/.env.local and restart the dev server.",
        },
        { status: 503 }
      );
    }

    const body = (await req.json()) as ChatRequestBody;
    const userMessage = body.message?.trim();

    if (!userMessage) {
      return NextResponse.json(
        { error: "INVALID_REQUEST", message: "Message cannot be empty." },
        { status: 400 }
      );
    }

    const snapshot = body.businessSnapshot || DEMO_BUSINESS_SNAPSHOT;
    const hasIndicScript =
      /[\u0900-\u0DFF]/.test(userMessage);

    const languageHint =
      body.preferredLanguage && body.preferredLanguage !== "auto"
        ? `User selected preferred language: "${body.preferredLanguage}". Respond strictly in this language.`
        : hasIndicScript
        ? `The user wrote in an Indian language. Detect the exact language (hi, kn, ta, te, mr, bn, gu, ml, or pa) and reply in that same language and script.`
        : `The user wrote in English. Respond strictly in clear English (do NOT switch to Hindi) and set "language": "en".`;

    // Route to Google Gemini when GEMINI_API_KEY is configured (and no OpenAI key)
    if (geminiKey && !apiKey) {
      const geminiModel = process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
      const prompt = `${buildSystemPrompt(snapshot)}\n\n${languageHint}\n\nRecent conversation:\n${(body.history ?? [])
        .slice(-6)
        .map((m) => `${m.role}: ${m.content}`)
        .join("\n")}\nuser: ${userMessage}`;

      const gRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json" },
          }),
        }
      );

      if (!gRes.ok) {
        const errText = await gRes.text();
        return NextResponse.json(
          { error: "GEMINI_FAILED", message: errText },
          { status: gRes.status }
        );
      }

      const gJson = (await gRes.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawGemini = gJson.candidates?.[0]?.content?.parts?.[0]?.text || "{}";

      // Trigger structured tool previews when user asks for invoice, restock, or reminder
      const lower = userMessage.toLowerCase();
      let invPreview: InvoicePreview | undefined;
      let restockSug: RestockSuggestion | undefined;
      let payRem: PaymentReminderDraft | undefined;

      if (/invoice|bill|बिल/.test(lower)) {
        const cust = snapshot.customers.find((c) =>
          lower.includes(c.name.split(" ")[0].toLowerCase())
        );
        const prod = snapshot.products.find((p) =>
          lower.includes(p.name.split(" ")[0].toLowerCase())
        );
        const qtyMatch = lower.match(/\b(\d+)\b/);
        const built = buildInvoicePreview(
          snapshot,
          cust?.name || "Rahul Sharma",
          [{ productQuery: prod?.name || "Notebooks", quantity: qtyMatch ? Number(qtyMatch[1]) : 5 }]
        );
        invPreview = built.preview;
      } else if (/restock|low stock/.test(lower)) {
        restockSug = buildRestockSuggestion(snapshot).suggestion;
      } else if (/remind|reminder|रिमाइंडर/.test(lower)) {
        const cust = snapshot.customers.find((c) =>
          lower.includes(c.name.split(" ")[0].toLowerCase())
        );
        payRem = buildPaymentReminder(
          snapshot,
          cust?.name || "Priya Nair",
          /[\u0900-\u097F]/.test(userMessage) ? "hi" : "en"
        ).reminder;
      }

      return formatStructuredResponse(rawGemini, invPreview, restockSug, payRem);
    }

    const client = new OpenAI({
      apiKey: apiKey!,
      baseURL: process.env.OPENAI_BASE_URL?.trim() || undefined,
    });
    const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

    const recentHistory = (body.history ?? []).slice(-8).map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    const conversationMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      {
        role: "system",
        content: `${buildSystemPrompt(snapshot)}\n\n${languageHint}`,
      },
      ...recentHistory,
      { role: "user", content: userMessage },
    ];

    const firstPass = await client.chat.completions.create({
      model,
      temperature: 0.4,
      tools: TOOLS,
      tool_choice: "auto",
      messages: conversationMessages,
    });

    const assistantChoice = firstPass.choices[0]?.message;
    let generatedInvoicePreview: InvoicePreview | undefined;
    let generatedRestock: RestockSuggestion | undefined;
    let generatedReminder: PaymentReminderDraft | undefined;

    if (assistantChoice?.tool_calls && assistantChoice.tool_calls.length > 0) {
      conversationMessages.push(assistantChoice);

      for (const toolCall of assistantChoice.tool_calls) {
        if (toolCall.type !== "function") continue;

        if (toolCall.function.name === "prepare_invoice_preview") {
          const args = JSON.parse(toolCall.function.arguments || "{}") as {
            customerName?: string;
            items?: Array<{ productQuery: string; quantity: number }>;
          };
          const result = buildInvoicePreview(
            snapshot,
            args.customerName || "Walk-in Customer",
            args.items || []
          );
          if (result.preview) generatedInvoicePreview = result.preview;
          conversationMessages.push({
            role: "tool",
            tool_call_id: toolCall.id,
            content: JSON.stringify(result),
          });
        } else if (toolCall.function.name === "prepare_restock_suggestion") {
          const result = buildRestockSuggestion(snapshot);
          if (result.suggestion) generatedRestock = result.suggestion;
          conversationMessages.push({
            role: "tool",
            tool_call_id: toolCall.id,
            content: JSON.stringify(result),
          });
        } else if (toolCall.function.name === "draft_payment_reminder") {
          const args = JSON.parse(toolCall.function.arguments || "{}") as {
            customerName?: string;
            language?: DetectedLanguage;
          };
          const result = buildPaymentReminder(
            snapshot,
            args.customerName || "",
            args.language || "en"
          );
          if (result.reminder) generatedReminder = result.reminder;
          conversationMessages.push({
            role: "tool",
            tool_call_id: toolCall.id,
            content: JSON.stringify(result),
          });
        }
      }

      const secondPass = await client.chat.completions.create({
        model,
        temperature: 0.4,
        response_format: { type: "json_object" },
        messages: conversationMessages,
      });

      return formatStructuredResponse(
        secondPass.choices[0]?.message?.content || "{}",
        generatedInvoicePreview,
        generatedRestock,
        generatedReminder
      );
    }

    const rawFirst = assistantChoice?.content || "";
    try {
      JSON.parse(rawFirst);
      return formatStructuredResponse(rawFirst);
    } catch {
      const jsonPass = await client.chat.completions.create({
        model,
        temperature: 0.4,
        response_format: { type: "json_object" },
        messages: conversationMessages,
      });
      return formatStructuredResponse(
        jsonPass.choices[0]?.message?.content || "{}"
      );
    }
  } catch (error) {
    console.error("VyapaarAI /api/chat error:", error);
    const message =
      error instanceof Error ? error.message : "Unexpected server error.";
    return NextResponse.json(
      { error: "CHAT_FAILED", message },
      { status: 500 }
    );
  }
}

function formatStructuredResponse(
  rawContent: string,
  invoicePreview?: InvoicePreview,
  restockSuggestion?: RestockSuggestion,
  paymentReminder?: PaymentReminderDraft
) {
  let parsed: {
    reply?: string;
    language?: DetectedLanguage;
    avatarState?: "speaking" | "happy" | "explaining" | "warning";
    suggestedFollowUps?: string[];
  } = {};

  try {
    const cleaned = rawContent
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "");
    parsed = JSON.parse(cleaned);
  } catch {
    parsed = { reply: rawContent || "I am here to help with your business." };
  }

  const validLanguages: DetectedLanguage[] = [
    "en",
    "hi",
    "kn",
    "ta",
    "te",
    "mr",
    "bn",
    "gu",
    "ml",
    "pa",
  ];
  const language: DetectedLanguage = validLanguages.includes(
    parsed.language as DetectedLanguage
  )
    ? (parsed.language as DetectedLanguage)
    : "en";

  const validStates = ["speaking", "happy", "explaining", "warning"] as const;
  const avatarState = validStates.includes(
    parsed.avatarState as (typeof validStates)[number]
  )
    ? parsed.avatarState!
    : "speaking";

  return NextResponse.json({
    reply: parsed.reply ?? "I am here to help with your business.",
    language,
    avatarState,
    suggestedFollowUps: Array.isArray(parsed.suggestedFollowUps)
      ? parsed.suggestedFollowUps.slice(0, 3)
      : [],
    invoicePreview,
    restockSuggestion,
    paymentReminder,
  });
}
