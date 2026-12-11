"use client";

import { useCallback, useEffect, useState } from "react";
import { Crosshair, RotateCcw, Trophy, X } from "lucide-react";
import { useGame } from "@/components/GameContext";
import { lockScroll } from "@/lib/scrollLock";

function randomTarget() {
  return {
    id: Math.random().toString(36).slice(2, 9),
    x: 12 + Math.floor(Math.random() * 76),
    y: 16 + Math.floor(Math.random() * 68),
  };
}

export function TargetPracticeModal() {
  const { targetPracticeOpen, setTargetPracticeOpen, playSfx } = useGame();
  const [timeLeft, setTimeLeft] = useState(15);
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [target, setTarget] = useState({ id: "init", x: 50, y: 50 });

  const startRound = useCallback(() => {
    playSfx("tick");
    setScore(0);
    setTimeLeft(15);
    setTarget(randomTarget());
    setRunning(true);
  }, [playSfx]);

  useEffect(() => {
    if (!targetPracticeOpen) return;
    const releaseLock = lockScroll();
    const onKey = (e) => {
      if (e.key === "Escape") {
        setTargetPracticeOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      releaseLock();
      window.removeEventListener("keydown", onKey);
    };
  }, [targetPracticeOpen, setTargetPracticeOpen]);

  useEffect(() => {
    if (!targetPracticeOpen || !running) return;
    if (timeLeft <= 0) {
      return;
    }

    const timer = setTimeout(() => {
      setTimeLeft((prev) => {
        const next = prev - 1;
        if (next <= 0) {
          setRunning(false);
          playSfx("victory");
        }
        return next;
      });
    }, 1000);

    return () => clearTimeout(timer);
  }, [targetPracticeOpen, running, timeLeft, playSfx]);

  const hitTarget = () => {
    if (!running) return;
    playSfx("hit");
    setScore((prev) => {
      const updated = prev + 10;
      setHighScore((hs) => Math.max(hs, updated));
      return updated;
    });
    setTarget(randomTarget());
  };

  if (!targetPracticeOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Target Practice Mini-Game"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#05060f]/90 px-4 backdrop-blur-sm"
    >
      <div className="clip-tactical relative w-full max-w-md border border-white/15 border-t-2 border-t-[#7a3cff] bg-[#0b0e24] p-5 text-white shadow-2xl sm:p-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <span className="font-display text-2xl font-bold tracking-wider uppercase italic text-white">
            TRAINING GROUNDS {"//"} TARGET PRACTICE
          </span>
          <button
            type="button"
            onClick={() => setTargetPracticeOpen(false)}
            aria-label="Close target practice"
            className="cursor-pointer border border-white/20 p-1.5 text-[#8a96b8] transition-colors hover:border-[#19f0ff] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Stats Row */}
        <div className="mt-4 flex items-center justify-between text-xs font-bold uppercase">
          <span className="text-[#19f0ff]">SCORE: {score}</span>
          <span className="text-white tabular-nums">TIME: {timeLeft}s</span>
          <span className="inline-flex items-center gap-1 text-[#8a96b8]">
            <Trophy className="h-3.5 w-3.5 text-[#19f0ff]" />
            BEST: {highScore}
          </span>
        </div>

        {/* Monochrome Tactical Shooting Range Arena */}
        <div className="relative mt-4 h-64 w-full overflow-hidden border border-white/15 bg-[#05060f]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />

          {running ? (
            <button
              type="button"
              onClick={hitTarget}
              aria-label="Hit target"
              style={{ left: `${target.x}%`, top: `${target.y}%` }}
              className="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 border-[#19f0ff] bg-[#7a3cff]/25 text-white shadow-[0_0_16px_rgba(122,60,255,0.6)] transition-transform active:scale-90"
            >
              <Crosshair className="h-5 w-5" />
            </button>
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-4 text-center">
              <p className="font-display text-3xl font-bold tracking-wider uppercase italic text-white">
                {timeLeft === 0 ? "ROUND COMPLETE" : "15s AIM DRILL"}
              </p>
              <p className="mt-1 text-xs text-[#8a96b8]">
                {timeLeft === 0
                  ? `Final Score: ${score} pts`
                  : "Tap targets as fast as you can."}
              </p>
              <button
                type="button"
                onClick={startRound}
                className="clip-tactical-sm mt-4 inline-flex cursor-pointer items-center gap-2 bg-[#19f0ff] px-5 py-2.5 text-xs font-extrabold tracking-wider uppercase text-[#05060f] transition-colors hover:bg-[#7a3cff] hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{timeLeft === 0 ? "PLAY AGAIN" : "START DRILL"}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
