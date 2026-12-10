"use client";

import React from "react";
import { motion } from "framer-motion";
import { AvatarState } from "@/types/vyapaar";

interface DirectCharacterViewProps {
  state: AvatarState;
  speechEnergy: number;
}

export function DirectCharacterView({
  state,
  speechEnergy,
}: DirectCharacterViewProps) {
  const isSpeaking =
    state === "speaking" ||
    state === "explaining" ||
    state === "greeting" ||
    state === "happy" ||
    state === "warning";

  const auraColor =
    state === "listening"
      ? "rgba(6, 182, 212, 0.35)"
      : state === "thinking"
      ? "rgba(245, 158, 11, 0.3)"
      : state === "warning"
      ? "rgba(244, 63, 94, 0.35)"
      : state === "happy" || state === "greeting"
      ? "rgba(16, 185, 129, 0.35)"
      : "rgba(59, 130, 246, 0.25)";

  const scaleBoost = isSpeaking ? 1 + speechEnergy * 0.025 : 1;

  return (
    <div className="relative h-full w-full flex items-center justify-center overflow-hidden p-4 select-none">
      {/* Dynamic state glow behind character */}
      <div
        className="pointer-events-none absolute h-72 w-72 rounded-full blur-3xl transition-colors duration-500"
        style={{ backgroundColor: auraColor }}
      />

      <motion.div
        animate={{
          y:
            state === "thinking"
              ? [-4, -10, -4]
              : state === "happy" || state === "greeting"
              ? [0, -8, 0]
              : [0, -4, 0],
          rotate:
            state === "listening"
              ? 1.5
              : state === "thinking"
              ? -1.5
              : 0,
          scale: scaleBoost,
        }}
        transition={{
          y: {
            duration: state === "happy" ? 1.1 : 3.2,
            repeat: Infinity,
            ease: "easeInOut",
          },
          rotate: { duration: 0.4 },
          scale: { duration: 0.08 },
        }}
        className="relative max-h-[500px] h-full aspect-square rounded-3xl overflow-hidden shadow-2xl border border-slate-700/50"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/male-character.jpg"
          alt="VyapaarAI Business Manager"
          className="h-full w-full object-cover object-top"
        />

        {/* Subtle bottom gradient & live voice wave */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />

        {(isSpeaking || state === "listening") && (
          <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-1">
            {[0.4, 0.8, 1, 0.7, 0.5, 0.9, 0.6].map((mult, idx) => {
              const barH =
                state === "listening"
                  ? 8 + ((idx % 3) + 1) * 4
                  : Math.max(6, Math.round(6 + speechEnergy * 24 * mult));
              return (
                <span
                  key={idx}
                  className={`w-1.5 rounded-full transition-all duration-75 ${
                    state === "listening" ? "bg-cyan-400" : "bg-emerald-400"
                  }`}
                  style={{ height: `${barH}px` }}
                />
              );
            })}
          </div>
        )}
      </motion.div>
    </div>
  );
}
