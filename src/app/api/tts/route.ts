import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

interface TTSRequestBody {
  text?: string;
  voice?: "ash" | "onyx" | "alloy" | "echo" | "fable" | "nova" | "shimmer";
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        {
          error: "OPENAI_API_KEY_MISSING",
          message: "OPENAI_API_KEY is not configured.",
        },
        { status: 503 }
      );
    }

    const body = (await req.json()) as TTSRequestBody;
    const text = body.text?.trim();
    if (!text) {
      return NextResponse.json(
        { error: "INVALID_REQUEST", message: "Text is required for TTS." },
        { status: 400 }
      );
    }

    const client = new OpenAI({ apiKey });
    const voice = body.voice || "ash";

    const speechResponse = await client.audio.speech.create({
      model: "gpt-4o-mini-tts",
      voice,
      input: text.slice(0, 2000),
      response_format: "mp3",
    });

    const audioBuffer = Buffer.from(await speechResponse.arrayBuffer());

    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("VyapaarAI /api/tts error:", error);
    return NextResponse.json(
      {
        error: "TTS_FAILED",
        message:
          error instanceof Error ? error.message : "Failed to synthesize speech.",
      },
      { status: 500 }
    );
  }
}
