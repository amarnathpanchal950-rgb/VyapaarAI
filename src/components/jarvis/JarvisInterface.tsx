"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  CloudSun,
  Clock,
  Globe,
  History,
  MessageSquarePlus,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Search,
  Send,
  Settings2,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useVoiceAssistant } from "@/hooks/useVoiceAssistant";
import {
  DetectedLanguage,
  LANGUAGE_OPTIONS,
  SupportedLanguage,
} from "@/types/vyapaar";

interface JarvisMsg {
  id: string;
  role: "user" | "assistant";
  content: string;
  language: DetectedLanguage;
  toolUsed?: string | null;
  timestamp: string;
}

interface JarvisSession {
  id: string;
  title: string;
  messages: JarvisMsg[];
}

type VoiceOption = "ash" | "onyx" | "alloy" | "echo" | "nova";

const INITIAL_JARVIS_MESSAGE: JarvisMsg = {
  id: "j-welcome",
  role: "assistant",
  content:
    "Good evening. I am JARVIS, your AI voice assistant. Tap Start Conversation or speak anytime in English, Hindi, or Kannada.",
  language: "en",
  timestamp: "Online",
};

export function JarvisInterface() {
  const [sessions, setSessions] = useState<JarvisSession[]>([
    { id: "sess-1", title: "Active Session", messages: [INITIAL_JARVIS_MESSAGE] },
  ]);
  const [activeSessionId, setActiveSessionId] = useState("sess-1");
  const [preferredLanguage, setPreferredLanguage] =
    useState<SupportedLanguage>("auto");
  const [selectedVoice, setSelectedVoice] = useState<VoiceOption>("ash");
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [conversationActive, setConversationActive] = useState(false);
  const [inputText, setInputText] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [apiKeyMissing, setApiKeyMissing] = useState(false);
  const [showMobileHistory, setShowMobileHistory] = useState(false);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const chatEndRef = useRef<HTMLDivElement>(null);
  const sendRef = useRef<(text: string) => void>(() => {});
  const continuousRef = useRef(false);

  useEffect(() => {
    continuousRef.current = conversationActive;
  }, [conversationActive]);

  const {
    isListening,
    isSpeaking,
    interimTranscript,
    speechEnergy,
    voiceError,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  } = useVoiceAssistant({
    onFinalTranscript: (transcript) => {
      sendRef.current(transcript);
    },
  });

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeSession.messages, isThinking]);

  const appendMessage = useCallback(
    (msg: JarvisMsg) => {
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== activeSessionId) return s;
          const nextTitle =
            s.title === "Active Session" && msg.role === "user"
              ? msg.content.slice(0, 28)
              : s.title;
          return { ...s, title: nextTitle, messages: [...s.messages, msg] };
        })
      );
    },
    [activeSessionId]
  );

  const sendMessage = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || isThinking) return;

      stopSpeaking();
      setInputText("");
      setApiKeyMissing(false);

      appendMessage({
        id: `u-${Date.now()}`,
        role: "user",
        content: text,
        language:
          preferredLanguage === "hi" || preferredLanguage === "kn"
            ? preferredLanguage
            : "en",
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      });

      setIsThinking(true);
      try {
        const res = await fetch("/api/jarvis/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            preferredLanguage,
            history: activeSession.messages.slice(-8).map((m) => ({
              role: m.role,
              content: m.content,
            })),
          }),
        });

        const data = (await res.json()) as {
          error?: string;
          message?: string;
          reply?: string;
          language?: DetectedLanguage;
          toolUsed?: string | null;
        };

        if (!res.ok) {
          if (data.error === "OPENAI_API_KEY_MISSING") {
            setApiKeyMissing(true);
            setConversationActive(false);
          }
          appendMessage({
            id: `err-${Date.now()}`,
            role: "assistant",
            content:
              data.message ||
              "Unable to reach JARVIS backend. Check your API configuration.",
            language: "en",
            timestamp: new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
          });
          return;
        }

        const reply = data.reply || "I am online and ready.";
        const lang = data.language || "en";

        appendMessage({
          id: `j-${Date.now()}`,
          role: "assistant",
          content: reply,
          language: lang,
          toolUsed: data.toolUsed,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        });

        if (voiceEnabled) {
          speak(
            reply,
            lang,
            () => {
              if (continuousRef.current) {
                startListening(preferredLanguage);
              }
            },
            selectedVoice === "nova" ? "nova" : "ash"
          );
        }
      } catch (err) {
        appendMessage({
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            err instanceof Error ? err.message : "Network error contacting JARVIS.",
          language: "en",
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        });
      } finally {
        setIsThinking(false);
      }
    },
    [
      activeSession.messages,
      appendMessage,
      isThinking,
      preferredLanguage,
      selectedVoice,
      speak,
      startListening,
      stopSpeaking,
      voiceEnabled,
    ]
  );

  useEffect(() => {
    sendRef.current = sendMessage;
  }, [sendMessage]);

  const startConversation = () => {
    setConversationActive(true);
    startListening(preferredLanguage);
  };

  const endConversation = () => {
    setConversationActive(false);
    stopListening();
    stopSpeaking();
  };

  const createNewSession = () => {
    const newId = `sess-${Date.now()}`;
    setSessions((prev) => [
      { id: newId, title: "Active Session", messages: [INITIAL_JARVIS_MESSAGE] },
      ...prev,
    ]);
    setActiveSessionId(newId);
  };

  const orbScale = isSpeaking
    ? 1 + speechEnergy * 0.18
    : isListening
    ? 1.08
    : isThinking
    ? 1.04
    : 1;

  const statusText = isListening
    ? "LISTENING"
    : isThinking
    ? "PROCESSING"
    : isSpeaking
    ? "SPEAKING"
    : conversationActive
    ? "STANDBY · ACTIVE"
    : "ONLINE · READY";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top HUD Bar */}
      <header className="h-14 px-3 lg:px-6 border-b border-cyan-500/20 bg-slate-950/90 backdrop-blur-md flex items-center justify-between gap-2 sticky top-0 z-30">
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-8 w-8 sm:h-9 sm:w-9 shrink-0 rounded-full border border-cyan-400/50 bg-cyan-500/10 flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.35)]">
            <Sparkles className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold tracking-wider text-xs sm:text-sm text-cyan-300 whitespace-nowrap">
                J.A.R.V.I.S.
              </span>
              <span className="text-[9px] sm:text-[10px] px-2 py-0.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 whitespace-nowrap">
                {statusText}
              </span>
            </div>
            <p className="hidden sm:block text-[10px] text-slate-400 truncate">
              Human-Like AI Voice Assistant · EN / HI / KN
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900 text-xs">
            <Settings2 className="h-3.5 w-3.5 text-cyan-400" />
            <select
              value={selectedVoice}
              onChange={(e) => setSelectedVoice(e.target.value as VoiceOption)}
              aria-label="JARVIS Voice"
              className="bg-transparent outline-none text-xs"
            >
              <option value="ash" className="text-slate-900">Voice: Ash (Male)</option>
              <option value="onyx" className="text-slate-900">Voice: Onyx (Deep)</option>
              <option value="alloy" className="text-slate-900">Voice: Alloy</option>
              <option value="echo" className="text-slate-900">Voice: Echo</option>
              <option value="nova" className="text-slate-900">Voice: Nova (Female)</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowMobileHistory((v) => !v)}
            className="lg:hidden flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900 text-xs text-cyan-300"
          >
            <History className="h-3.5 w-3.5" />
            <span>History</span>
          </button>

          <Link
            href="/"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:border-cyan-500/40 text-xs font-medium transition"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-cyan-400" />
            <span>VyapaarAI</span>
          </Link>
        </div>
      </header>

      {/* Main 3-Column HUD */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 max-w-[1550px] w-full mx-auto">
        {/* LEFT: Conversation History Sidebar (Desktop + Mobile toggle) */}
        <aside
          className={`${
            showMobileHistory ? "flex" : "hidden"
          } lg:flex lg:col-span-3 flex-col rounded-2xl border border-cyan-500/15 bg-slate-900/60 p-3`}
        >
          <button
            onClick={createNewSession}
            className="w-full py-2.5 px-3 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-cyan-500/25 transition mb-3"
          >
            <MessageSquarePlus className="h-4 w-4" />
            New Conversation
          </button>

          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-2 mb-2">
            Conversation History
          </p>
          <div className="space-y-1 flex-1 overflow-y-auto">
            {sessions.map((s) => (
              <button
                key={s.id}
                onClick={() => setActiveSessionId(s.id)}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs truncate transition ${
                  s.id === activeSessionId
                    ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30"
                    : "text-slate-400 hover:bg-slate-800/50"
                }`}
              >
                {s.title}
              </button>
            ))}
          </div>

          <div className="mt-3 p-3 rounded-xl border border-slate-800 bg-slate-950/60 text-[11px] text-slate-400 space-y-1">
            <p className="font-semibold text-cyan-400">Live Capabilities</p>
            <p>• Date, Time & Weather</p>
            <p>• Safe Math Calculator</p>
            <p>• Real-Time Web Search</p>
            <p>• OpenAI Realtime WebRTC Ready</p>
          </div>
        </aside>

        {/* CENTER: Circular Iron-Man Voice Visualization & Controls */}
        <section className="lg:col-span-5 rounded-2xl border border-cyan-500/20 bg-slate-900/50 p-6 flex flex-col items-center justify-between relative overflow-hidden min-h-[460px]">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(6,182,212,0.18),transparent_65%)]" />

          {/* Animated Circular Waveform */}
          <div className="relative flex-1 flex items-center justify-center w-full my-4">
            {/* Outer rotating HUD ring */}
            <div
              className="absolute h-64 w-64 rounded-full border border-dashed border-cyan-500/35 animate-spin"
              style={{ animationDuration: "18s" }}
            />
            <div
              className="absolute h-52 w-52 rounded-full border border-blue-500/40 animate-spin"
              style={{ animationDuration: "10s", animationDirection: "reverse" }}
            />

            {/* Voice-reactive glowing core */}
            <motion.div
              animate={{ scale: orbScale }}
              transition={{ duration: 0.08 }}
              className={`h-40 w-40 rounded-full flex flex-col items-center justify-center border-2 shadow-[0_0_50px_rgba(6,182,212,0.4)] transition-colors ${
                isListening
                  ? "border-cyan-300 bg-cyan-500/20"
                  : isSpeaking
                  ? "border-blue-400 bg-blue-500/25"
                  : isThinking
                  ? "border-amber-400 bg-amber-500/15"
                  : "border-cyan-500/50 bg-slate-950/90"
              }`}
            >
              <button
                onClick={() =>
                  isListening
                    ? stopListening()
                    : startListening(preferredLanguage)
                }
                aria-label="Central Microphone"
                className="h-20 w-20 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 text-white flex items-center justify-center shadow-lg hover:brightness-110 transition"
              >
                {isListening ? (
                  <MicOff className="h-8 w-8" />
                ) : (
                  <Mic className="h-8 w-8" />
                )}
              </button>
              <span className="text-[10px] font-bold tracking-widest text-cyan-300 mt-2">
                {statusText}
              </span>
            </motion.div>
          </div>

          {interimTranscript && (
            <p className="text-xs text-cyan-300 mb-2 text-center">
              &ldquo;{interimTranscript}&rdquo;
            </p>
          )}
          {voiceError && (
            <p className="text-xs text-rose-400 mb-2 text-center">
              {voiceError}
            </p>
          )}

          {/* Start / End Conversation + Mute */}
          <div className="relative z-10 flex flex-wrap items-center justify-center gap-2.5">
            {!conversationActive ? (
              <button
                onClick={startConversation}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-cyan-500/25 hover:brightness-110 transition"
              >
                <Phone className="h-4 w-4" />
                Start Conversation
              </button>
            ) : (
              <button
                onClick={endConversation}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg transition"
              >
                <PhoneOff className="h-4 w-4" />
                End Conversation
              </button>
            )}

            {isSpeaking && (
              <button
                onClick={stopSpeaking}
                className="px-3.5 py-2.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-semibold flex items-center gap-1.5 hover:bg-amber-500/30 transition"
                title="Stop Speaking"
              >
                <Square className="h-3.5 w-3.5" />
                <span>Stop</span>
              </button>
            )}

            <button
              onClick={() => {
                if (voiceEnabled) stopSpeaking();
                setVoiceEnabled((v) => !v);
              }}
              className="p-2.5 rounded-xl border border-slate-700 bg-slate-900 hover:border-cyan-500/40 text-cyan-300"
              title={voiceEnabled ? "Mute Voice" : "Unmute Voice"}
            >
              {voiceEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
            </button>
          </div>
        </section>

        {/* RIGHT: Live Transcript, Quick Tools & Text Input */}
        <section className="lg:col-span-4 rounded-2xl border border-cyan-500/15 bg-slate-900/60 p-4 flex flex-col max-h-[620px]">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              Transcript
            </h2>
            <div className="flex items-center gap-1.5 text-xs">
              <Globe className="h-3.5 w-3.5 text-cyan-400" />
              <select
                value={preferredLanguage}
                onChange={(e) =>
                  setPreferredLanguage(e.target.value as SupportedLanguage)
                }
                aria-label="JARVIS Language"
                className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs outline-none"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {apiKeyMissing && (
            <div className="mb-3 p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs text-amber-300 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Safe Configuration Required</p>
                <p className="text-[11px] opacity-90 mt-0.5">
                  Add <code>OPENAI_API_KEY</code> to{" "}
                  <code>vyapaarai/.env.local</code> and restart the server to
                  activate JARVIS voice & AI reasoning.
                </p>
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {activeSession.messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === "user"
                      ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white"
                      : "bg-slate-800/90 text-slate-100 border border-cyan-500/20"
                  }`}
                >
                  {m.content}
                </div>
                <span className="text-[10px] text-slate-500 mt-1 px-1">
                  {m.role === "assistant" ? "JARVIS" : "You"}
                  {m.toolUsed ? ` · Tool: ${m.toolUsed}` : ""} · {m.timestamp}
                </span>
              </div>
            ))}
            {isThinking && (
              <p className="text-xs text-cyan-400 animate-pulse">
                JARVIS is thinking...
              </p>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Tool Chips */}
          <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-800/70 mt-2">
            {[
              { icon: Clock, label: "Time", prompt: "What time is it right now?" },
              {
                icon: CloudSun,
                label: "Weather",
                prompt: "What is the weather in Bengaluru?",
              },
              {
                icon: Calculator,
                label: "Calculate",
                prompt: "Calculate (1250 * 0.18) + 1250",
              },
              {
                icon: Search,
                label: "Web Search",
                prompt: "Search the web for quantum computing",
              },
            ].map((chip) => {
              const Icon = chip.icon;
              return (
                <button
                  key={chip.label}
                  onClick={() => sendMessage(chip.prompt)}
                  className="text-[11px] px-2.5 py-1 rounded-lg border border-slate-800 bg-slate-950/70 hover:border-cyan-500/40 text-slate-300 flex items-center gap-1"
                >
                  <Icon className="h-3 w-3 text-cyan-400" />
                  {chip.label}
                </button>
              );
            })}
          </div>

          {/* Text Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(inputText);
            }}
            className="flex gap-2 mt-3"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask JARVIS anything..."
              className="flex-1 px-3 py-2 rounded-xl border border-slate-800 bg-slate-950 text-xs outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={isThinking || !inputText.trim()}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-xs font-semibold disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
