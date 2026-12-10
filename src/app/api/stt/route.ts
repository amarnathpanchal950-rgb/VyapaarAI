import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    const geminiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey && !geminiKey) {
      return NextResponse.json(
        {
          error: "OPENAI_API_KEY_MISSING",
          message:
            "No AI key configured. Add GEMINI_API_KEY or OPENAI_API_KEY to vyapaarai/.env.local.",
        },
        { status: 503 }
      );
    }

    const formData = await req.formData();
    const audioFile = formData.get("audio");

    if (!(audioFile instanceof File)) {
      return NextResponse.json(
        { error: "INVALID_REQUEST", message: "Audio file is required." },
        { status: 400 }
      );
    }

    // Use Google Gemini audio understanding when GEMINI_API_KEY is configured
    if (geminiKey && !apiKey) {
      const geminiModel = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
      const arrayBuf = await audioFile.arrayBuffer();
      const base64Audio = Buffer.from(arrayBuf).toString("base64");
      const mimeType = audioFile.type || "audio/webm";

      const gRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: "Transcribe the spoken audio accurately into text (English, Hindi, Kannada, Tamil, Telugu, Marathi, Bengali, Gujarati, Malayalam, or Punjabi). Return ONLY the transcribed words with no extra commentary.",
                  },
                  {
                    inlineData: {
                      mimeType,
                      data: base64Audio,
                    },
                  },
                ],
              },
            ],
          }),
        }
      );

      if (!gRes.ok) {
        const errText = await gRes.text();
        return NextResponse.json(
          { error: "STT_FAILED", message: errText },
          { status: gRes.status }
        );
      }

      const gJson = (await gRes.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text =
        gJson.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";

      return NextResponse.json({ text });
    }

    const client = new OpenAI({ apiKey: apiKey! });
    const transcription = await client.audio.transcriptions.create({
      file: audioFile,
      model: "whisper-1",
    });

    return NextResponse.json({
      text: transcription.text,
    });
  } catch (error) {
    console.error("VyapaarAI /api/stt error:", error);
    return NextResponse.json(
      {
        error: "STT_FAILED",
        message:
          error instanceof Error ? error.message : "Failed to transcribe audio.",
      },
      { status: 500 }
    );
  }
}
