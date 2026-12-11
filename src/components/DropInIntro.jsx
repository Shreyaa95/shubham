"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useGame } from "@/components/GameContext";

export function DropInIntro() {
  const { deployed, setDeployed, playSfx } = useGame();
  const prefersReduced = useReducedMotion();
  const [progress, setProgress] = useState(12);

  useEffect(() => {
    if (deployed) return;

    if (prefersReduced) {
      const skipTimer = setTimeout(() => {
        setDeployed(true);
      }, 0);
      return () => clearTimeout(skipTimer);
    }

    const p1 = setTimeout(() => setProgress(54), 260);
    const p2 = setTimeout(() => setProgress(100), 680);
    const done = setTimeout(() => {
      playSfx("tick");
      setDeployed(true);
    }, 1020);

    return () => {
      clearTimeout(p1);
      clearTimeout(p2);
      clearTimeout(done);
    };
  }, [deployed, playSfx, prefersReduced, setDeployed]);

  if (prefersReduced) return null;

  return (
    <AnimatePresence>
      {!deployed && (
        <motion.div
          key="boot-intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          role="dialog"
          aria-modal="true"
          aria-label="Booting Player 01"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#05060f] px-6 text-[#eaf6ff]"
        >
          <button
            type="button"
            onClick={() => setDeployed(true)}
            className="clip-tactical-sm fixed top-5 right-5 cursor-pointer border border-[#19f0ff]/40 bg-[rgba(15,19,46,0.92)] px-3.5 py-1.5 text-[11px] font-bold tracking-[0.18em] uppercase text-[#8a96b8] transition-colors hover:border-[#19f0ff] hover:text-[#19f0ff]"
          >
            SKIP &gt;&gt;
          </button>

          <div className="clip-tactical w-full max-w-sm border border-[#19f0ff]/35 border-t-2 border-t-[#19f0ff] bg-[rgba(15,19,46,0.94)] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.9)] backdrop-blur-md">
            <div className="flex items-center justify-between text-[10px] font-bold tracking-[0.22em] uppercase text-[#19f0ff]">
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#19f0ff]" />
                SYS.INIT
              </span>
              <span className="tabular-nums text-[#8a96b8]">{progress}%</span>
            </div>

            <h2 className="font-display mt-3 text-3xl font-bold tracking-[0.16em] uppercase italic text-[#eaf6ff]">
              BOOTING <span className="text-[#19f0ff]">PLAYER 01</span>
            </h2>

            <div className="mt-4 h-2 w-full overflow-hidden bg-[#05060f] p-[1px]">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.92, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full origin-left bg-gradient-to-r from-[#19f0ff] via-[#7a3cff] to-[#ff2e88] shadow-[0_0_12px_rgba(25,240,255,0.6)]"
              />
            </div>

            <p className="mt-3 text-[11px] font-semibold tracking-[0.2em] uppercase text-[#8a96b8]">
              LOADING TACTICAL PROFILE...
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
