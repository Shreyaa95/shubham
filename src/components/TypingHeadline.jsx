"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ScrambleText } from "@/components/TacticalPrimitives";
import { useGame } from "@/components/GameContext";

export function TypingHeadline({ brand, roles }) {
  const prefersReduced = useReducedMotion();
  const { triggerAirstrike, playSfx } = useGame();
  const [roleIndex, setRoleIndex] = useState(0);
  const [glitching, setGlitching] = useState(false);
  const clickCountRef = useRef(0);
  const clickTimerRef = useRef(null);

  useEffect(() => {
    if (prefersReduced || !roles || roles.length === 0) return;
    const interval = setInterval(() => {
      setRoleIndex((prev) => (prev + 1) % roles.length);
    }, 2800);
    return () => clearInterval(interval);
  }, [roles, prefersReduced]);

  useEffect(() => {
    if (prefersReduced) return;
    const interval = setInterval(() => {
      setGlitching(true);
      setTimeout(() => setGlitching(false), 260);
    }, 4500);
    return () => clearInterval(interval);
  }, [prefersReduced]);

  const handleNameClick = () => {
    clickCountRef.current += 1;
    clearTimeout(clickTimerRef.current);
    clickTimerRef.current = setTimeout(() => {
      clickCountRef.current = 0;
    }, 900);

    if (clickCountRef.current >= 3) {
      clickCountRef.current = 0;
      triggerAirstrike();
    } else {
      playSfx("tick");
    }
  };

  const currentRole = roles[roleIndex % roles.length] || roles[0];

  return (
    <div>
      <button
        type="button"
        onClick={handleNameClick}
        title="Tip: click 3 times for shockwave"
        className="group relative inline-block cursor-pointer overflow-hidden text-left"
      >
        <h1
          className={`font-display velocity-skew text-6xl leading-[0.88] font-bold tracking-wider uppercase italic text-[var(--zone-text)] transition-transform sm:text-7xl lg:text-[6.5rem] ${
            glitching ? "translate-x-0.5 text-[var(--zone-accent)]" : ""
          }`}
          style={
            glitching
              ? { textShadow: "-3px 0 #19f0ff, 3px 0 #ff2e88" }
              : undefined
          }
        >
          {brand}
          <span className="text-[var(--zone-accent)]">.</span>
        </h1>
        {!prefersReduced && (
          <span
            aria-hidden="true"
            className="shine-sweep pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-white/35 to-transparent"
          />
        )}
      </button>

      <div className="font-display mt-3 flex min-h-[2.6rem] items-center text-2xl font-bold tracking-wider uppercase italic text-[var(--zone-accent)] sm:text-3xl">
        <span className="mr-2 text-[var(--zone-text)]">{"//"}</span>
        <ScrambleText text={currentRole} />
      </div>
    </div>
  );
}
