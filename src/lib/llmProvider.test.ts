import { afterEach, describe, expect, it } from "vitest";
import { DEMO_BUSINESS_SNAPSHOT } from "@/data/demoBusinessData";
import { detectConfiguredProvider, runMultiProviderChat } from "./llmProvider";

describe("llmProvider", () => {
  const origOpenAI = process.env.OPENAI_API_KEY;
  const origGemini = process.env.GEMINI_API_KEY;
  const origAnthropic = process.env.ANTHROPIC_API_KEY;

  afterEach(() => {
    process.env.OPENAI_API_KEY = origOpenAI;
    process.env.GEMINI_API_KEY = origGemini;
    process.env.ANTHROPIC_API_KEY = origAnthropic;
  });

  it("falls back to MockLLM when no API keys are configured", async () => {
    delete process.env.OPENAI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;

    expect(detectConfiguredProvider()).toBe("mock");

    const en = await runMultiProviderChat(
      "system",
      "How much did I sell today?",
      [],
      DEMO_BUSINESS_SNAPSHOT
    );
    expect(en.provider).toBe("mock");
    expect(en.language).toBe("en");
    expect(en.reply).toContain("Demo AI");

    const hi = await runMultiProviderChat(
      "system",
      "आज मेरी बिक्री कितनी हुई?",
      [],
      DEMO_BUSINESS_SNAPSHOT
    );
    expect(hi.language).toBe("hi");

    const kn = await runMultiProviderChat(
      "system",
      "ಇವತ್ತಿನ ಮಾರಾಟ ಎಷ್ಟು?",
      [],
      DEMO_BUSINESS_SNAPSHOT
    );
    expect(kn.language).toBe("kn");
  });
});
