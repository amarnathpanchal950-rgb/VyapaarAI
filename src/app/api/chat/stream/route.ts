import { NextRequest } from "next/server";
import { DEMO_BUSINESS_SNAPSHOT } from "@/data/demoBusinessData";
import { runMultiProviderChat } from "@/lib/llmProvider";
import { BusinessSnapshot, SupportedLanguage } from "@/types/vyapaar";

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    message?: string;
    preferredLanguage?: SupportedLanguage;
    history?: Array<{ role: "user" | "assistant"; content: string }>;
    businessSnapshot?: BusinessSnapshot;
  };

  const userMessage = body.message?.trim() || "";
  const snapshot = body.businessSnapshot || DEMO_BUSINESS_SNAPSHOT;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        );
      };

      try {
        send("step", { label: "Analyzing intent" });
        await new Promise((r) => setTimeout(r, 120));
        send("step", { label: "Retrieving business records" });
        await new Promise((r) => setTimeout(r, 120));
        send("step", { label: "Running Business Manager Agent" });

        const systemPrompt = `You are BizPilot AI / VyapaarAI. Respond in valid JSON: {"reply":"...","language":"en|hi|kn","avatarState":"speaking|happy|explaining|warning","suggestedFollowUps":["..."]}.\nBusiness Snapshot:\n${JSON.stringify(snapshot)}`;

        const result = await runMultiProviderChat(
          systemPrompt,
          userMessage,
          body.history || [],
          snapshot
        );

        send("result", result);
      } catch (err) {
        send("error", {
          message: err instanceof Error ? err.message : "Stream error",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
