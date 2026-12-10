import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import {
  evaluateMathExpression,
  fetchWeather,
  getCurrentDateTime,
  searchWebInfo,
} from "@/lib/jarvisTools";
import { DetectedLanguage, SupportedLanguage } from "@/types/vyapaar";

const JARVIS_TOOLS: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "get_current_datetime",
      description: "Get the current date, day of week, and time.",
      parameters: {
        type: "object",
        properties: {
          timeZone: {
            type: "string",
            description: "IANA timezone, e.g., Asia/Kolkata",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "calculate_math",
      description: "Safely evaluate an arithmetic math expression.",
      parameters: {
        type: "object",
        properties: {
          expression: {
            type: "string",
            description: "Math expression such as (1250 * 0.18) + 1250",
          },
        },
        required: ["expression"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_weather",
      description: "Get current live weather for a city.",
      parameters: {
        type: "object",
        properties: {
          city: { type: "string", description: "City name, e.g. Bengaluru" },
        },
        required: ["city"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "web_search",
      description: "Search the web for factual or general knowledge information.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Search query" },
        },
        required: ["query"],
      },
    },
  },
];

const JARVIS_SYSTEM_PROMPT = `You are JARVIS, an advanced, friendly, intelligent AI voice assistant.
Personality & Style:
- Speak in short, natural, conversational sentences suitable for real-time voice playback (usually 1-3 sentences unless a technical explanation is requested).
- Warm, intelligent, helpful, and never robotic.
- Honest that you are an AI assistant, never pretending to be a biological human.
- Clearly say when you do not know something.
- Support English, Hindi (हिन्दी), Kannada (ಕನ್ನಡ), Tamil (தமிழ்), Telugu (తెలుగు), Marathi (मराठी), Bengali (বাংলা), Gujarati (ગુજરાતી), Malayalam (മലയാളം), and Punjabi (ਪੰਜਾਬੀ), automatically replying in the language the user uses.
- Output ONLY valid JSON:
{
  "reply": "string",
  "language": "en" | "hi" | "kn" | "ta" | "te" | "mr" | "bn" | "gu" | "ml" | "pa",
  "toolUsed": "string | null"
}`;

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey && !geminiKey) {
      return NextResponse.json(
        {
          error: "OPENAI_API_KEY_MISSING",
          message:
            "No AI API key is configured. Add GEMINI_API_KEY or OPENAI_API_KEY to vyapaarai/.env.local and restart the server to activate JARVIS.",
        },
        { status: 503 }
      );
    }

    const body = (await req.json()) as {
      message?: string;
      preferredLanguage?: SupportedLanguage;
      history?: Array<{ role: "user" | "assistant"; content: string }>;
    };

    const userMessage = body.message?.trim();
    if (!userMessage) {
      return NextResponse.json(
        { error: "INVALID_REQUEST", message: "Message cannot be empty." },
        { status: 400 }
      );
    }

    const hasIndicScript = /[\u0900-\u0DFF]/.test(userMessage);

    const langHint =
      body.preferredLanguage && body.preferredLanguage !== "auto"
        ? `User preferred language: "${body.preferredLanguage}". Respond strictly in this language.`
        : hasIndicScript
        ? `User wrote in an Indian language. Detect the exact language (hi, kn, ta, te, mr, bn, gu, ml, or pa) and reply in that same language and script.`
        : `User wrote in English. Respond strictly in English and set "language": "en".`;

    if (geminiKey && !apiKey) {
      const geminiModel = process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
      const dt = getCurrentDateTime("Asia/Kolkata");
      const prompt = `${JARVIS_SYSTEM_PROMPT}\n${langHint}\nCurrent Date/Time: ${dt.formatted}\n\nRecent history:\n${(body.history ?? [])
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
      return formatJarvisResponse(rawGemini, null);
    }

    const client = new OpenAI({
      apiKey: apiKey!,
      baseURL: process.env.OPENAI_BASE_URL?.trim() || undefined,
    });
    const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: "system", content: `${JARVIS_SYSTEM_PROMPT}\n${langHint}` },
      ...(body.history ?? []).slice(-10),
      { role: "user", content: userMessage },
    ];

    const first = await client.chat.completions.create({
      model,
      temperature: 0.5,
      tools: JARVIS_TOOLS,
      tool_choice: "auto",
      messages,
    });

    const msg = first.choices[0]?.message;
    let lastToolUsed: string | null = null;

    if (msg?.tool_calls && msg.tool_calls.length > 0) {
      messages.push(msg);

      for (const tc of msg.tool_calls) {
        if (tc.type !== "function") continue;
        lastToolUsed = tc.function.name;
        const args = JSON.parse(tc.function.arguments || "{}") as Record<
          string,
          string
        >;

        let toolResult: unknown;
        if (tc.function.name === "get_current_datetime") {
          toolResult = getCurrentDateTime(args.timeZone || "Asia/Kolkata");
        } else if (tc.function.name === "calculate_math") {
          try {
            toolResult = {
              expression: args.expression,
              result: evaluateMathExpression(args.expression || "0"),
            };
          } catch (e) {
            toolResult = {
              error: e instanceof Error ? e.message : "Invalid expression",
            };
          }
        } else if (tc.function.name === "get_weather") {
          toolResult = await fetchWeather(args.city || "Bengaluru");
        } else if (tc.function.name === "web_search") {
          toolResult = await searchWebInfo(args.query || userMessage);
        }

        messages.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify(toolResult),
        });
      }

      const second = await client.chat.completions.create({
        model,
        temperature: 0.5,
        response_format: { type: "json_object" },
        messages,
      });

      return formatJarvisResponse(
        second.choices[0]?.message?.content || "{}",
        lastToolUsed
      );
    }

    const rawFirst = msg?.content || "";
    try {
      const cleaned = rawFirst
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "");
      JSON.parse(cleaned);
      return formatJarvisResponse(cleaned, null);
    } catch {
      const jsonPass = await client.chat.completions.create({
        model,
        temperature: 0.5,
        response_format: { type: "json_object" },
        messages,
      });

      return formatJarvisResponse(
        jsonPass.choices[0]?.message?.content || "{}",
        null
      );
    }
  } catch (error) {
    console.error("JARVIS /api/jarvis/chat error:", error);
    return NextResponse.json(
      {
        error: "JARVIS_FAILED",
        message:
          error instanceof Error ? error.message : "Unexpected JARVIS error.",
      },
      { status: 500 }
    );
  }
}

function formatJarvisResponse(raw: string, toolUsed: string | null) {
  let parsed: {
    reply?: string;
    language?: DetectedLanguage;
    toolUsed?: string | null;
  } = {};
  try {
    const cleaned = raw
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "");
    parsed = JSON.parse(cleaned);
  } catch {
    parsed = { reply: raw };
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

  return NextResponse.json({
    reply: parsed.reply || "I am online and ready to assist.",
    language,
    toolUsed: parsed.toolUsed ?? toolUsed,
  });
}
