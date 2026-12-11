"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

export function TacticalCursor() {
  const prefersReduced = useReducedMotion();
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [hovering, setHovering] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (prefersReduced) return;
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (!fine || window.innerWidth < 768) return;

    document.documentElement.classList.add("tactical-cursor-active");

    const onMove = (e) => {
      setPos({ x: e.clientX, y: e.clientY });
      setVisible(true);
      const isInteractive = Boolean(
        e.target?.closest?.("a, button, input, textarea, [role='button']")
      );
      setHovering(isInteractive);
    };

    const onLeave = () => setVisible(false);

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    return () => {
      document.documentElement.classList.remove("tactical-cursor-active");
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [prefersReduced]);

  if (prefersReduced || !visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[150] hidden md:block"
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
      }}
    >
      {/* Tactical Crosshair Ring + 4 Reticle Ticks (Scales & Glows on Hover) */}
      <div
        className={`relative -translate-x-1/2 -translate-y-1/2 transition-all duration-150 ${
          hovering ? "h-10 w-10 scale-110" : "h-7 w-7 scale-100"
        }`}
        style={{
          filter: hovering
            ? "drop-shadow(0 0 10px rgba(0, 240, 255, 0.85))"
            : "drop-shadow(0 0 4px rgba(0, 240, 255, 0.35))",
        }}
      >
        <span
          className={`absolute inset-[4px] rounded-full border transition-colors duration-150 ${
            hovering ? "border-[#00f0ff]" : "border-[#eaf6ff]/65"
          }`}
        />
        <span
          className={`absolute top-0 left-1/2 h-2 w-[1.5px] -translate-x-1/2 ${
            hovering ? "bg-[#00f0ff]" : "bg-[#eaf6ff]"
          }`}
        />
        <span
          className={`absolute bottom-0 left-1/2 h-2 w-[1.5px] -translate-x-1/2 ${
            hovering ? "bg-[#00f0ff]" : "bg-[#eaf6ff]"
          }`}
        />
        <span
          className={`absolute top-1/2 left-0 h-[1.5px] w-2 -translate-y-1/2 ${
            hovering ? "bg-[#00f0ff]" : "bg-[#eaf6ff]"
          }`}
        />
        <span
          className={`absolute top-1/2 right-0 h-[1.5px] w-2 -translate-y-1/2 ${
            hovering ? "bg-[#00f0ff]" : "bg-[#eaf6ff]"
          }`}
        />
        <span
          className={`absolute top-1/2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-150 ${
            hovering ? "bg-[#ff2e93]" : "bg-[#00f0ff]"
          }`}
        />
      </div>
    </div>
  );
}
