import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error: "OPENAI_API_KEY_MISSING",
        message:
          "Add OPENAI_API_KEY to vyapaarai/.env.local to mint OpenAI Realtime API WebRTC sessions.",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json().catch(() => ({}))) as { voice?: string };
    const voice = body.voice || "ash";

    const response = await fetch(
      "https://api.openai.com/v1/realtime/sessions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-realtime-preview",
          voice,
          instructions:
            "You are JARVIS, a friendly, concise, intelligent AI voice assistant fluent in English, Hindi, and Kannada.",
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json(
        { error: "REALTIME_SESSION_FAILED", message: errText },
        { status: response.status }
      );
    }

    const sessionData = await response.json();
    return NextResponse.json(sessionData);
  } catch (err) {
    return NextResponse.json(
      {
        error: "REALTIME_ERROR",
        message: err instanceof Error ? err.message : "Realtime session failed.",
      },
      { status: 500 }
    );
  }
}
