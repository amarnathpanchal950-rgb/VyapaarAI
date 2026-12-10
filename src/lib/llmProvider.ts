import OpenAI from "openai";
import { BusinessSnapshot, DetectedLanguage } from "@/types/vyapaar";

export type LLMProviderKind = "openai" | "gemini" | "anthropic" | "mock";

export function detectConfiguredProvider(): LLMProviderKind {
  if (process.env.OPENAI_API_KEY?.trim()) return "openai";
  if (process.env.GEMINI_API_KEY?.trim()) return "gemini";
  if (process.env.ANTHROPIC_API_KEY?.trim()) return "anthropic";
  return "mock";
}

export interface StructuredAgentReply {
  provider: LLMProviderKind;
  reply: string;
  language: DetectedLanguage;
  avatarState: "speaking" | "happy" | "explaining" | "warning";
  suggestedFollowUps: string[];
}

export async function runMultiProviderChat(
  systemPrompt: string,
  userMessage: string,
  history: Array<{ role: "user" | "assistant"; content: string }>,
  snapshot: BusinessSnapshot
): Promise<StructuredAgentReply> {
  const provider = detectConfiguredProvider();

  if (provider === "openai") {
    const client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY!.trim(),
      baseURL: process.env.OPENAI_BASE_URL?.trim() || undefined,
    });
    const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
    const completion = await client.chat.completions.create({
      model,
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        ...history.slice(-6),
        { role: "user", content: userMessage },
      ],
    });
    const raw = completion.choices[0]?.message?.content || "{}";
    const parsed = safeParseReply(raw);
    return { provider: "openai", ...parsed };
  }

  if (provider === "gemini") {
    const apiKey = process.env.GEMINI_API_KEY!.trim();
    const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `${systemPrompt}\n\nUser message: ${userMessage}\nRespond ONLY with valid JSON.`,
                },
              ],
            },
          ],
          generationConfig: { responseMimeType: "application/json" },
        }),
      }
    );
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    return { provider: "gemini", ...safeParseReply(text) };
  }

  if (provider === "anthropic") {
    const apiKey = process.env.ANTHROPIC_API_KEY!.trim();
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL?.trim() || "claude-3-5-haiku-latest",
        max_tokens: 600,
        system: systemPrompt,
        messages: [...history.slice(-6), { role: "user", content: userMessage }],
      }),
    });
    const json = (await res.json()) as {
      content?: Array<{ text?: string }>;
    };
    const text = json.content?.[0]?.text || "{}";
    return { provider: "anthropic", ...safeParseReply(text) };
  }

  // Zero-key Demo Mode (MockLLM fallback clearly identified)
  return runMockLlm(userMessage, snapshot);
}

function runMockLlm(
  userMessage: string,
  snapshot: BusinessSnapshot
): StructuredAgentReply {
  const q = userMessage.toLowerCase();
  const isHindi = /[\u0900-\u097F]/.test(userMessage);
  const isKannada = /[\u0C80-\u0CFF]/.test(userMessage);
  const language: DetectedLanguage = isHindi ? "hi" : isKannada ? "kn" : "en";

  if (/stock|low|inventory|स्टॉक|ಸ್ಟಾಕ್/.test(q)) {
    const lowNames = snapshot.lowStockProducts
      .map((p) => `${p.name} (${p.stock})`)
      .join(", ");
    const reply =
      language === "hi"
        ? `[Demo AI] आपकी इन्वेंटरी में कुल ${snapshot.totalInventoryUnits} यूनिट्स हैं। कम स्टॉक: ${lowNames || "कोई नहीं"}।`
        : language === "kn"
        ? `[Demo AI] ನಿಮ್ಮ ಇನ್ವೆಂಟರಿಯಲ್ಲಿ ಒಟ್ಟು ${snapshot.totalInventoryUnits} ಯೂನಿಟ್‌ಗಳಿವೆ.`
        : `[Demo AI] You have ${snapshot.totalInventoryUnits} total units in stock. Low-stock alert: ${lowNames || "None"}.`;

    return {
      provider: "mock",
      reply,
      language,
      avatarState: snapshot.lowStockProducts.length > 0 ? "warning" : "explaining",
      suggestedFollowUps: [
        "Show today's sales",
        "Check pending payments",
      ],
    };
  }

  const salesStr = snapshot.todaySales.toLocaleString("en-IN");
  const reply =
    language === "hi"
      ? `[Demo AI] आज की कुल बिक्री ₹${salesStr} है और सबसे ज्यादा बिकने वाला उत्पाद ${snapshot.topSellingProduct} है।`
      : language === "kn"
      ? `[Demo AI] ಇವತ್ತಿನ ಒಟ್ಟು ಮಾರಾಟ ₹${salesStr} ಆಗಿದೆ. ಹೆಚ್ಚು ಮಾರಾಟವಾದ ಉತ್ಪನ್ನ ${snapshot.topSellingProduct}.`
      : `[Demo AI] Paid sales are ₹${salesStr} with ${snapshot.totalInventoryUnits} units in inventory. Top product: ${snapshot.topSellingProduct}. (Add OPENAI_API_KEY, GEMINI_API_KEY, or ANTHROPIC_API_KEY in .env.local for live LLM reasoning.)`;

  return {
    provider: "mock",
    reply,
    language,
    avatarState: "speaking",
    suggestedFollowUps: [
      "Which products are running low?",
      "Show today's sales",
    ],
  };
}

function safeParseReply(raw: string): Omit<StructuredAgentReply, "provider"> {
  try {
    const parsed = JSON.parse(raw) as Partial<StructuredAgentReply>;
    const lang: DetectedLanguage =
      parsed.language === "hi" || parsed.language === "kn" ? parsed.language : "en";
    const validStates = ["speaking", "happy", "explaining", "warning"] as const;
    const avatarState = validStates.includes(
      parsed.avatarState as (typeof validStates)[number]
    )
      ? parsed.avatarState!
      : "speaking";
    return {
      reply: parsed.reply || "I am ready to help with your business.",
      language: lang,
      avatarState,
      suggestedFollowUps: Array.isArray(parsed.suggestedFollowUps)
        ? parsed.suggestedFollowUps.slice(0, 3)
        : [],
    };
  } catch {
    return {
      reply: raw || "I am ready to help with your business.",
      language: "en",
      avatarState: "speaking",
      suggestedFollowUps: [],
    };
  }
}
