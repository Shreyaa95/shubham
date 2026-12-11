"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useGame } from "@/components/GameContext";

const INITIAL_FEED = [
  { id: "kf-1", text: "Shubham joined the lobby", accent: "#19f0ff" },
  { id: "kf-2", text: "Python unlocked", accent: "#7a3cff" },
  { id: "kf-3", text: "ML quest in progress", accent: "#ff2e88" },
];

export function HeroKillFeed() {
  const prefersReduced = useReducedMotion();
  const { deployed } = useGame();
  const [items, setItems] = useState([]);
  const hasPlayedRef = useRef(false);

  useEffect(() => {
    if (!deployed || hasPlayedRef.current) return;
    hasPlayedRef.current = true;

    const timers = [];

    INITIAL_FEED.forEach((entry, idx) => {
      const showTimer = setTimeout(() => {
        setItems((prev) => [...prev, entry]);
      }, 350 + idx * 420);
      timers.push(showTimer);
    });

    const clearTimer = setTimeout(() => {
      setItems([]);
    }, 5200);
    timers.push(clearTimer);

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [deployed]);

  if (items.length === 0) return null;

  return (
    <aside
      aria-label="Match activity feed"
      className="pointer-events-none fixed top-[82px] right-4 z-40 hidden flex-col items-end gap-1.5 min-[860px]:flex"
    >
      <AnimatePresence>
        {items.map((item) => (
          <motion.div
            key={item.id}
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, x: 26 }}
            animate={{ opacity: 1, x: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 24 }}
            transition={{ duration: prefersReduced ? 0.1 : 0.28, ease: "easeOut" }}
            className="clip-tactical-sm flex items-center gap-2 border border-white/10 bg-[rgba(15,19,46,0.9)] px-3 py-1.5 text-[11px] font-semibold tracking-wider text-[#eaf6ff] shadow-[0_8px_20px_rgba(5,6,15,0.75)] backdrop-blur-md"
            style={{ borderLeft: `3px solid ${item.accent}` }}
          >
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{
                backgroundColor: item.accent,
                boxShadow: `0 0 8px ${item.accent}`,
              }}
            />
            <span>{item.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </aside>
  );
}
