"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useGame } from "@/components/GameContext";

export function ZoneTransitionOverlay() {
  const { zoneTransitionKey, deployed } = useGame();
  const prefersReduced = useReducedMotion();

  if (prefersReduced || !deployed || zoneTransitionKey === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {/* Quick Glitch / Slash Wipe (340ms <= 400ms max) */}
      <AnimatePresence mode="wait">
        <motion.div
          key={zoneTransitionKey}
          initial={{ x: "-120%", opacity: 0.85 }}
          animate={{ x: "140%", opacity: 0 }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-[#00f0ff]/22 to-transparent"
        />
      </AnimatePresence>
      <AnimatePresence mode="wait">
        <motion.div
          key={`flash-${zoneTransitionKey}`}
          initial={{ opacity: 0.06 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.24 }}
          className="absolute inset-0 bg-[#00f0ff]"
        />
      </AnimatePresence>
    </div>
  );
}
