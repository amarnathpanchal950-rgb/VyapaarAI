"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  DetectedLanguage,
  LANGUAGE_OPTIONS,
  SupportedLanguage,
} from "@/types/vyapaar";

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      isFinal: boolean;
      [subIndex: number]: { transcript: string };
    };
    length: number;
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function langToSpeechLocale(lang: SupportedLanguage | DetectedLanguage): string {
  return (
    LANGUAGE_OPTIONS.find((opt) => opt.code === lang)?.speechLocale || "en-IN"
  );
}

export function useVoiceAssistant({
  onFinalTranscript,
}: {
  onFinalTranscript: (transcript: string) => void;
}) {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [speechEnergy, setSpeechEnergy] = useState(0);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const speechSupported = useSyncExternalStore(
    () => () => {},
    () => {
      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      };
      return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
    },
    () => false
  );
  const [voiceEngine, setVoiceEngine] = useState<"openai" | "browser">("openai");

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimeoutRef = useRef<number | null>(null);
  const energyIntervalRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const ttsUnavailableRef = useRef(false);

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      // Preload voices so en-IN / hi-IN / kn-IN are ready on first reply
      window.speechSynthesis.getVoices();
      const handleVoices = () => window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener("voiceschanged", handleVoices);
      return () => {
        window.speechSynthesis.removeEventListener("voiceschanged", handleVoices);
      };
    }
  }, []);

  const stopEnergyLoop = useCallback(() => {
    if (energyIntervalRef.current !== null) {
      window.clearInterval(energyIntervalRef.current);
      energyIntervalRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setSpeechEnergy(0);
  }, []);

  const stopSpeaking = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;

    if (audioSourceRef.current) {
      try {
        audioSourceRef.current.stop();
        audioSourceRef.current.disconnect();
      } catch {
        // already stopped
      }
      audioSourceRef.current = null;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    stopEnergyLoop();
    setIsSpeaking(false);
  }, [stopEnergyLoop]);

  const speakWithBrowserFallback = useCallback(
    (text: string, language: DetectedLanguage, onDone?: () => void) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        onDone?.();
        return;
      }

      setVoiceEngine("browser");
      const synth = window.speechSynthesis;
      const wasSpeaking = synth.speaking || synth.pending;
      if (wasSpeaking) {
        synth.cancel();
      }
      stopEnergyLoop();

      const startUtterance = () => {
        const utterance = new SpeechSynthesisUtterance(text);
        const targetLocale = langToSpeechLocale(language);
        utterance.lang = targetLocale;
        utterance.rate = 0.98;
        utterance.pitch = 0.98;

        const voices = synth.getVoices();
        const matchedVoice =
          voices.find(
            (v) => v.lang.toLowerCase() === targetLocale.toLowerCase()
          ) ||
          voices.find((v) =>
            v.lang
              .toLowerCase()
              .startsWith(targetLocale.slice(0, 2).toLowerCase())
          ) ||
          voices.find((v) => v.lang.toLowerCase().startsWith("en"));

        if (matchedVoice) {
          utterance.voice = matchedVoice;
        }

        utterance.onstart = () => {
          setIsSpeaking(true);
          energyIntervalRef.current = window.setInterval(() => {
            setSpeechEnergy(0.32 + Math.random() * 0.62);
          }, 85);
        };

        utterance.onboundary = () => {
          setSpeechEnergy(0.75 + Math.random() * 0.25);
        };

        const finish = () => {
          stopEnergyLoop();
          setIsSpeaking(false);
          onDone?.();
        };

        utterance.onend = finish;
        utterance.onerror = finish;

        if (synth.paused) synth.resume();
        synth.speak(utterance);
      };

      // Chrome silently drops speak() if called in the same tick as cancel()
      if (wasSpeaking) {
        window.setTimeout(startUtterance, 60);
      } else {
        startUtterance();
      }
    },
    [stopEnergyLoop]
  );

  const speak = useCallback(
    async (
      text: string,
      language: DetectedLanguage,
      onDone?: () => void,
      voice: "ash" | "nova" = "ash"
    ) => {
      stopSpeaking();
      if (ttsUnavailableRef.current) {
        speakWithBrowserFallback(text, language, onDone);
        return;
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, voice }),
          signal: controller.signal,
        });

        if (!res.ok) {
          if (res.status === 503) {
            ttsUnavailableRef.current = true;
          }
          // Graceful fallback to browser TTS if OpenAI key is missing or quota unavailable
          speakWithBrowserFallback(text, language, onDone);
          return;
        }

        const arrayBuffer = await res.arrayBuffer();
        if (controller.signal.aborted) return;

        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!audioContextRef.current) {
          audioContextRef.current = new AudioCtx();
        }
        const ctx = audioContextRef.current;
        if (ctx.state === "suspended") {
          await ctx.resume();
        }

        const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
        if (controller.signal.aborted) return;

        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.65;

        source.connect(analyser);
        analyser.connect(ctx.destination);
        audioSourceRef.current = source;

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        setVoiceEngine("openai");
        setIsSpeaking(true);

        const updateLipSync = () => {
          analyser.getByteTimeDomainData(dataArray);
          let sumSq = 0;
          for (let i = 0; i < dataArray.length; i++) {
            const normalized = (dataArray[i] - 128) / 128;
            sumSq += normalized * normalized;
          }
          const rms = Math.sqrt(sumSq / dataArray.length);
          const scaledEnergy = Math.min(1, rms * 4.2);
          setSpeechEnergy(scaledEnergy);
          rafRef.current = window.requestAnimationFrame(updateLipSync);
        };

        source.onended = () => {
          stopEnergyLoop();
          setIsSpeaking(false);
          audioSourceRef.current = null;
          onDone?.();
        };

        rafRef.current = window.requestAnimationFrame(updateLipSync);
        source.start(0);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        speakWithBrowserFallback(text, language, onDone);
      }
    },
    [speakWithBrowserFallback, stopEnergyLoop, stopSpeaking]
  );

  const stopWhisperRecording = useCallback(() => {
    if (recordTimeoutRef.current !== null) {
      window.clearTimeout(recordTimeoutRef.current);
      recordTimeoutRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;
  }, []);

  const startWhisperRecording = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setVoiceError(
          "Browser speech service is offline and microphone recording is unavailable. Please type your message below."
        );
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        setIsListening(false);
        setInterimTranscript("");
        mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;

        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        if (blob.size < 400) return;

        try {
          setInterimTranscript("Transcribing with OpenAI Whisper...");
          const formData = new FormData();
          formData.append("audio", blob, "voice.webm");

          const res = await fetch("/api/stt", {
            method: "POST",
            body: formData,
          });
          const data = (await res.json()) as {
            text?: string;
            error?: string;
            message?: string;
          };

          setInterimTranscript("");
          if (!res.ok) {
            setVoiceError(
              data.error === "OPENAI_API_KEY_MISSING"
                ? "Browser speech service is unreachable (network). Add OPENAI_API_KEY in .env.local for Whisper voice, or type below."
                : data.message || "Voice transcription failed."
            );
            return;
          }

          if (data.text?.trim()) {
            onFinalTranscript(data.text.trim());
          }
        } catch {
          setInterimTranscript("");
          setVoiceError("Could not reach transcription endpoint.");
        }
      };

      setIsListening(true);
      setInterimTranscript("Recording voice (tap Stop when done)...");
      recorder.start();

      // Auto-stop after 8 seconds so user doesn't get stuck
      recordTimeoutRef.current = window.setTimeout(() => {
        if (recorder.state !== "inactive") {
          recorder.stop();
        }
      }, 8000);
    } catch {
      setIsListening(false);
      setVoiceError(
        "Microphone permission denied or unavailable. Please allow mic access or type below."
      );
    }
  }, [onFinalTranscript]);

  const startListening = useCallback(
    (preferredLanguage: SupportedLanguage) => {
      setVoiceError(null);
      stopSpeaking();

      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      };
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

      if (!SpeechRec) {
        void startWhisperRecording();
        return;
      }

      try {
        const recognition = new SpeechRec();
        recognition.lang = langToSpeechLocale(preferredLanguage);
        recognition.interimResults = true;
        recognition.continuous = false;

        recognition.onresult = (event) => {
          let interim = "";
          let finalText = "";
          for (let i = 0; i < event.results.length; i++) {
            const res = event.results[i];
            if (res.isFinal) {
              finalText += res[0].transcript;
            } else {
              interim += res[0].transcript;
            }
          }
          setInterimTranscript(interim);
          if (finalText.trim()) {
            setInterimTranscript("");
            setIsListening(false);
            onFinalTranscript(finalText.trim());
          }
        };

        recognition.onerror = (ev) => {
          setIsListening(false);
          setInterimTranscript("");
          if (ev.error === "not-allowed" || ev.error === "permission-denied") {
            setVoiceError(
              "Microphone permission was denied. Please allow mic access in your browser address bar or type below."
            );
            return;
          }
          if (ev.error === "network" || ev.error === "service-not-allowed") {
            // Automatic fallback to MediaRecorder + OpenAI Whisper STT
            void startWhisperRecording();
            return;
          }
          if (ev.error !== "aborted" && ev.error !== "no-speech") {
            setVoiceError(`Microphone error: ${ev.error}`);
          }
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = recognition;
        setIsListening(true);
        recognition.start();
      } catch {
        void startWhisperRecording();
      }
    },
    [onFinalTranscript, startWhisperRecording, stopSpeaking]
  );

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    stopWhisperRecording();
    setIsListening(false);
    setInterimTranscript("");
  }, [stopWhisperRecording]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      stopWhisperRecording();
      stopSpeaking();
    };
  }, [stopSpeaking, stopWhisperRecording]);

  return {
    isListening,
    isSpeaking,
    interimTranscript,
    speechEnergy,
    voiceError,
    speechSupported,
    voiceEngine,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
