"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Award, Crosshair, RotateCcw, Trophy } from "lucide-react";
import { siteData } from "@/data";
import { useGame } from "@/components/GameContext";
import { CountUpNumber, MagneticButton } from "@/components/TacticalPrimitives";

const WINNER_LETTERS = ["W", "I", "N", "N", "E", "R"];

// Deterministic monochrome + ultramarine confetti pieces (no SSR Math.random mismatch)
const CONFETTI_PIECES = [
  { id: 0, left: "6%", top: "14%", w: 8, h: 4, rotate: 24, color: "#ffffff", delay: 0.0 },
  { id: 1, left: "14%", top: "72%", w: 6, h: 6, rotate: 45, color: "#7a3cff", delay: 0.2 },
  { id: 2, left: "23%", top: "24%", w: 10, h: 4, rotate: -18, color: "#8a96b8", delay: 0.4 },
  { id: 3, left: "34%", top: "82%", w: 7, h: 4, rotate: 62, color: "#19f0ff", delay: 0.1 },
  { id: 4, left: "44%", top: "16%", w: 6, h: 6, rotate: 12, color: "#0b0e24", delay: 0.5 },
  { id: 5, left: "55%", top: "76%", w: 9, h: 4, rotate: -35, color: "#ffffff", delay: 0.3 },
  { id: 6, left: "66%", top: "20%", w: 6, h: 6, rotate: 40, color: "#7a3cff", delay: 0.6 },
  { id: 7, left: "76%", top: "84%", w: 8, h: 4, rotate: -22, color: "#8a96b8", delay: 0.2 },
  { id: 8, left: "86%", top: "18%", w: 7, h: 5, rotate: 50, color: "#19f0ff", delay: 0.45 },
  { id: 9, left: "93%", top: "68%", w: 8, h: 4, rotate: -14, color: "#ffffff", delay: 0.15 },
];

export function VictoryFooter() {
  const prefersReduced = useReducedMotion();
  const {
    visitedSections,
    collectedSkills,
    checkedMissions,
    timeSpentSeconds,
    resetMatch,
    setTargetPracticeOpen,
    playSfx,
    scrollToTarget,
  } = useGame();

  const missionsCheckedCount = Math.max(
    visitedSections.includes("missions") ? 1 : 0,
    checkedMissions.length
  );

  const formattedTime =
    timeSpentSeconds >= 60
      ? `${Math.floor(timeSpentSeconds / 60)}m ${timeSpentSeconds % 60}s`
      : `${timeSpentSeconds}s`;

  const backToLobby = () => {
    playSfx("whoosh");
    scrollToTarget(0, { duration: 0.7 });
  };

  return (
    <footer className="zone-dark relative mt-auto overflow-hidden border-t border-white/15 bg-[#05060f] pt-12 pb-24 text-white lg:pb-12">
      {/* Subtle Monochrome & Ultramarine Victory Confetti */}
      {!prefersReduced && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden opacity-60"
        >
          {CONFETTI_PIECES.map((piece) => (
            <motion.span
              key={piece.id}
              initial={{ y: -12, opacity: 0.35 }}
              animate={{
                y: [-10, 14, -10],
                rotate: [piece.rotate, piece.rotate + 35, piece.rotate],
                opacity: [0.35, 0.85, 0.35],
              }}
              transition={{
                duration: 4.5 + (piece.id % 3),
                delay: piece.delay,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute block border border-white/15"
              style={{
                left: piece.left,
                top: piece.top,
                width: `${piece.w}px`,
                height: `${piece.h}px`,
                backgroundColor: piece.color,
              }}
            />
          ))}
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        {/* WINNER Results Screen */}
        <div className="zone-panel clip-tactical border-t-2 border-t-[#7a3cff] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-[#19f0ff] px-3 py-1 text-xs font-extrabold tracking-widest uppercase text-[#05060f]">
                <Trophy className="h-3.5 w-3.5 text-[#05060f]" />
                MATCH RESULTS
              </div>

              {/* Huge WINNER in White on Ink with Ultramarine Underline Sweep */}
              <div className="relative mt-3 inline-block">
                <h2 className="font-display flex items-center gap-1 text-5xl font-bold tracking-wider uppercase italic text-white sm:text-6xl">
                  {WINNER_LETTERS.map((char, idx) => (
                    <motion.span
                      key={idx}
                      initial={
                        prefersReduced
                          ? undefined
                          : { opacity: 0, y: 20, scale: 0.8 }
                      }
                      whileInView={{ opacity: 1, y: 0, scale: 1 }}
                      viewport={{ once: true, amount: 0.3 }}
                      transition={{
                        duration: 0.35,
                        delay: prefersReduced ? 0 : idx * 0.06,
                      }}
                    >
                      {char}
                    </motion.span>
                  ))}
                </h2>

                <motion.div
                  initial={prefersReduced ? undefined : { scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1], delay: 0.25 }}
                  aria-hidden="true"
                  className="mt-1 h-[3px] w-full origin-left bg-[#7a3cff] shadow-[0_0_12px_rgba(122,60,255,0.65)]"
                />
              </div>

              {/* Monochrome + Ultramarine Medals Row */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {visitedSections.length >= 4 && (
                  <span className="inline-flex items-center gap-1.5 border border-[#19f0ff]/60 bg-[#05060f] px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                    <Award className="h-3 w-3 text-[#19f0ff]" />
                    EXPLORER MEDAL
                  </span>
                )}
                {collectedSkills.length >= 1 && (
                  <span className="inline-flex items-center gap-1.5 border border-white/25 bg-[#05060f] px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                    <Trophy className="h-3 w-3 text-[#19f0ff]" />
                    LOOT COLLECTOR
                  </span>
                )}
              </div>
            </div>

            {/* In-Memory Match Stats */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              <div className="border border-white/10 bg-[#05060f] px-4 py-3 text-center">
                <span className="font-display block text-3xl font-bold text-[#19f0ff] tabular-nums">
                  <CountUpNumber target={visitedSections.length} />/7
                </span>
                <span className="block text-[10px] font-bold tracking-wider uppercase text-[#8a96b8]">
                  Sections
                </span>
              </div>

              <div className="border border-white/10 bg-[#05060f] px-4 py-3 text-center">
                <span className="font-display block text-3xl font-bold text-white tabular-nums">
                  {collectedSkills.length}
                </span>
                <span className="block text-[10px] font-bold tracking-wider uppercase text-[#8a96b8]">
                  Skills Viewed
                </span>
              </div>

              <div className="border border-white/10 bg-[#05060f] px-4 py-3 text-center">
                <span className="font-display block text-3xl font-bold text-[#19f0ff] tabular-nums">
                  {missionsCheckedCount}
                </span>
                <span className="block text-[10px] font-bold tracking-wider uppercase text-[#8a96b8]">
                  Missions
                </span>
              </div>

              <div className="border border-white/10 bg-[#05060f] px-4 py-3 text-center">
                <span className="font-display block text-3xl font-bold text-white tabular-nums">
                  {formattedTime}
                </span>
                <span className="block text-[10px] font-bold tracking-wider uppercase text-[#8a96b8]">
                  Time Spent
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
            <div className="flex flex-wrap items-center gap-3">
              <MagneticButton
                onClick={backToLobby}
                className="primary-action-btn clip-tactical-sm cursor-pointer px-5 py-2.5 text-xs font-extrabold tracking-wider uppercase"
              >
                BACK TO LOBBY
              </MagneticButton>

              <MagneticButton
                onClick={resetMatch}
                className="clip-tactical-sm inline-flex cursor-pointer items-center gap-1.5 border border-white/25 bg-[#05060f] px-4 py-2.5 text-xs font-bold tracking-wider uppercase text-white transition-colors hover:border-[#19f0ff] hover:text-[#19f0ff]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>PLAY AGAIN</span>
              </MagneticButton>
            </div>

            <MagneticButton
              onClick={() => {
                playSfx("tick");
                setTargetPracticeOpen(true);
              }}
              className="clip-tactical-sm inline-flex cursor-pointer items-center gap-2 border border-[#19f0ff] bg-[#7a3cff]/15 px-4 py-2.5 text-xs font-extrabold tracking-wider uppercase text-white transition-colors hover:bg-[#7a3cff]"
            >
              <Crosshair className="h-3.5 w-3.5 text-[#19f0ff]" />
              <span>TARGET PRACTICE</span>
            </MagneticButton>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-2 text-xs text-[#8a96b8] sm:flex-row">
          <span className="font-display text-lg font-bold tracking-wider uppercase italic text-white">
            {siteData.brand}
            <span className="text-[#19f0ff]">.</span>
          </span>
          <p>{siteData.footer.copyright}</p>
        </div>
      </div>
    </footer>
  );
}
