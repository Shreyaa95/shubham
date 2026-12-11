"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Calendar, ChevronDown, Cpu, Shield, Target } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { useGame } from "@/components/GameContext";
import { CartoonGamerAvatar } from "@/components/CartoonGamerAvatar";
import { SectionBackground } from "@/components/SectionBackground";

// ============================================================================
// EDITABLE ABOUT / PLAYER DOSSIER CONFIG (All copy in one single object)
// ============================================================================
export const ABOUT_CONFIG = {
  sectionLabel: "02 // PLAYER PROFILE",
  backgroundWord: "PROFILE",
  pod: {
    unitLabel: "PLAYER 01",
    playerName: "SHUBHAM",
    statusLabel: "ONLINE",
  },
  headlineLines: ["BUILDING SMARTER THINGS,", "ONE MATCH AT A TIME."],
  bioText:
    "B.Tech CSD student at SVIET. I turn raw data into practical machine learning solutions using Python.",
  highlightWords: ["data", "machine", "learning", "python"],
  dossierTiles: [
    {
      id: "class",
      label: "CLASS",
      value: "ML Engineer in training",
      icon: "cpu",
    },
    {
      id: "guild",
      label: "GUILD",
      value: "SVIET, B.Tech CSD",
      icon: "shield",
    },
    {
      id: "season",
      label: "SEASON",
      value: "2024 to 2028",
      icon: "calendar",
    },
    {
      id: "quest",
      label: "MAIN QUEST",
      value: "Machine Learning",
      icon: "target",
    },
  ],
  seasonMap: [
    {
      year: "2024",
      title: "Joined SVIET (B.Tech CSD)",
      state: "past",
      delayMs: 120,
    },
    {
      year: "2025",
      title: "Python and data foundations",
      state: "past",
      delayMs: 580,
    },
    {
      year: "NOW",
      title: "Learning machine learning",
      state: "now",
      delayMs: 1080,
    },
    {
      year: "2028",
      title: "Graduation",
      state: "future",
      delayMs: 1200,
    },
  ],
  ctaLabel: "VIEW MISSIONS",
  ctaTarget: "missions",
  nextZone: {
    label: "NEXT ZONE // LOOT",
    target: "loot",
  },
};

const DECRYPT_CHARS = ["#", "@", "$", "%", "0", "1"];

// Deterministic particle coordinates for the calm beam (6 particles, 2px, low opacity)
const BEAM_PARTICLES = [
  { left: "22%", delay: "0s", dur: "3.4s", bottom: "8%" },
  { left: "34%", delay: "1.4s", dur: "3.8s", bottom: "16%" },
  { left: "47%", delay: "0.7s", dur: "3.2s", bottom: "6%" },
  { left: "58%", delay: "2.1s", dur: "3.9s", bottom: "14%" },
  { left: "69%", delay: "1.1s", dur: "3.5s", bottom: "10%" },
  { left: "78%", delay: "2.6s", dur: "3.6s", bottom: "18%" },
];

const CHAMFER_TILE_CLIP =
  "polygon(12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%, 0 12px)";
const CHAMFER_BTN_CLIP =
  "polygon(14px 0, 100% 0, calc(100% - 14px) 100%, 0 100%)";

function useDecryptText(
  targetText,
  trigger,
  { duration = 500, delay = 0, disabled = false } = {}
) {
  const [displayText, setDisplayText] = useState(targetText);
  const playedRef = useRef(false);

  useEffect(() => {
    if (disabled || !trigger || playedRef.current) return;
    playedRef.current = true;

    let rafId = 0;
    let delayTimer = null;
    let lastSwap = 0;

    const startDecode = () => {
      const startTime = performance.now();
      const length = targetText.length;

      const tick = (now) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);

        if (progress >= 1) {
          setDisplayText(targetText);
          return;
        }

        if (now - lastSwap >= 32) {
          lastSwap = now;
          const lockedCount = Math.floor(progress * length);
          let next = "";
          for (let i = 0; i < length; i += 1) {
            const ch = targetText[i];
            if (ch === " " || ch === "," || ch === ".") {
              next += ch;
            } else if (i < lockedCount) {
              next += ch;
            } else {
              next +=
                DECRYPT_CHARS[
                  (i + Math.floor(elapsed / 45)) % DECRYPT_CHARS.length
                ];
            }
          }
          setDisplayText(next);
        }

        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
    };

    if (delay > 0) {
      delayTimer = setTimeout(startDecode, delay);
    } else {
      startDecode();
    }

    return () => {
      if (delayTimer) clearTimeout(delayTimer);
      cancelAnimationFrame(rafId);
    };
  }, [delay, disabled, duration, targetText, trigger]);

  return disabled ? targetText : displayText;
}

function TileIcon({ kind }) {
  const cls = "h-3.5 w-3.5 text-[#00f0ff] shrink-0";
  switch (kind) {
    case "cpu":
      return <Cpu className={cls} aria-hidden="true" />;
    case "shield":
      return <Shield className={cls} aria-hidden="true" />;
    case "calendar":
      return <Calendar className={cls} aria-hidden="true" />;
    default:
      return <Target className={cls} aria-hidden="true" />;
  }
}

function DossierTile({ tile, index, hasEntered, interactivePointer, prefersReduced }) {
  const tileRef = useRef(null);

  const handleMouseMove = useCallback(
    (e) => {
      if (!interactivePointer || !tileRef.current) return;
      const rect = tileRef.current.getBoundingClientRect();
      tileRef.current.style.setProperty("--mx", `${(e.clientX - rect.left).toFixed(1)}px`);
      tileRef.current.style.setProperty("--my", `${(e.clientY - rect.top).toFixed(1)}px`);
    },
    [interactivePointer]
  );

  const handleMouseLeave = useCallback(() => {
    if (!tileRef.current) return;
    tileRef.current.style.removeProperty("--mx");
    tileRef.current.style.removeProperty("--my");
  }, []);

  return (
    <div
      ref={tileRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="group relative overflow-hidden border border-[#00f0ff]/20 bg-[#090c1c]/90 px-4 py-3 backdrop-blur-sm transition-[opacity,border-color] duration-500 hover:border-[#00f0ff]/50"
      style={{
        clipPath: CHAMFER_TILE_CLIP,
        opacity: hasEntered || prefersReduced ? 1 : 0,
        transitionDelay: prefersReduced ? "0ms" : `${100 + index * 100}ms`,
      }}
    >
      {/* Mouse spotlight on hover (desktop fine pointer only) */}
      {interactivePointer && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(180px circle at var(--mx, 50%) var(--my, 50%), rgba(0, 240, 255, 0.16), transparent 75%)",
          }}
        />
      )}

      <div className="relative z-10 flex items-center gap-2">
        <TileIcon kind={tile.icon} />
        <span className="font-orbitron text-[10px] font-semibold tracking-[0.22em] text-[#00f0ff]/85 uppercase">
          {tile.label}
        </span>
      </div>

      <p className="relative z-10 mt-1.5 font-rajdhani text-base font-semibold tracking-wide text-[#eef5ff]">
        {tile.value}
      </p>
    </div>
  );
}

function BioText({ text, highlightWords }) {
  const tokens = useMemo(() => {
    return text.split(" ").map((word, idx, arr) => {
      const clean = word.toLowerCase().replace(/[^a-z0-9]/g, "");
      const isHighlight = highlightWords.includes(clean);
      return { word, idx, isHighlight, isLast: idx === arr.length - 1 };
    });
  }, [highlightWords, text]);

  return (
    <>
      {tokens.map(({ word, idx, isHighlight, isLast }) => (
        <span
          key={idx}
          className={isHighlight ? "font-semibold text-[#00f0ff]" : undefined}
        >
          {word}
          {isLast ? "" : " "}
        </span>
      ))}
    </>
  );
}

export function ProfileSection({
  hasCustomAvatar = false,
  customHeroCutout = "",
}) {
  const prefersReduced = useReducedMotion();
  const { aboutSlotRef, playSfx, scrollToTarget } = useGame();

  const sectionRef = useRef(null);
  const [isFinePointer, setIsFinePointer] = useState(false);
  const [inView, setInView] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(pointer: fine)");
    const sync = () => setIsFinePointer(mq.matches);
    const t = setTimeout(sync, 0);
    mq.addEventListener?.("change", sync);
    return () => {
      clearTimeout(t);
      mq.removeEventListener?.("change", sync);
    };
  }, []);

  // Start once-only animations when visible; pause infinite ones when off-screen
  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;

    const visObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) {
          setHasEntered(true);
        }
      },
      { threshold: 0.15 }
    );

    visObserver.observe(node);
    return () => visObserver.disconnect();
  }, []);

  // Signature animation: once-only headline decrypt (~500ms total)
  const headlineLine1 = useDecryptText(ABOUT_CONFIG.headlineLines[0], hasEntered, {
    duration: 460,
    delay: 60,
    disabled: Boolean(prefersReduced),
  });
  const headlineLine2 = useDecryptText(ABOUT_CONFIG.headlineLines[1], hasEntered, {
    duration: 500,
    delay: 140,
    disabled: Boolean(prefersReduced),
  });

  const handleScrollTarget = useCallback(
    (target) => {
      playSfx("click");
      scrollToTarget(`#${target}`);
    },
    [playSfx, scrollToTarget]
  );

  const interactivePointer = Boolean(!prefersReduced && isFinePointer);
  const isPaused = !inView && !prefersReduced;

  return (
    <section
      id="profile"
      ref={sectionRef}
      aria-labelledby="profile-heading"
      className={`font-rajdhani relative z-20 flex min-h-screen w-full flex-col justify-center overflow-x-clip bg-transparent pt-24 pb-10 lg:h-screen lg:min-h-[700px] lg:pt-24 lg:pb-8 ${
        isPaused ? "about-paused" : ""
      }`}
    >
      {/* Seamless 1px Cyan-to-Violet Boundary Divider Line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-px w-full"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(0, 240, 255, 0.72) 32%, rgba(139, 92, 246, 0.72) 68%, transparent 100%)",
        }}
      />

      {/* Shared Section Background (Word "PROFILE" upper-aligned, faint, unclipped) */}
      <SectionBackground
        word={ABOUT_CONFIG.backgroundWord}
        variant="about"
        paused={isPaused}
        interactiveParallax={false}
      />

      {/* MAIN GRID: Calm Pod Left + Player Dossier Right (Vertically Centered) */}
      <div className="relative z-10 mx-auto grid w-full max-w-[1200px] grid-cols-1 items-center gap-10 px-5 sm:px-8 min-[900px]:grid-cols-[400px_minmax(0,1fr)] min-[900px]:gap-14">
        {/* ================================================================
            LEFT SIDE — CALM HOLOGRAM POD (Avatar Stands Free)
           ================================================================ */}
        <div className="relative mx-auto flex w-[clamp(240px,72vw,280px)] flex-col items-center min-[900px]:w-[400px]">
          <div className="relative aspect-square w-full">
            {/* Floor Platform: Glowing Cyan Pad + 2 Slow Pulsing Rings (4s, staggered 2s) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-[8%] bottom-[4%] left-[8%] h-[22%]"
              style={{ perspective: "460px" }}
            >
              <div
                className="absolute inset-x-[10%] top-[14%] bottom-[10%] rounded-full"
                style={{
                  transform: "rotateX(70deg)",
                  background:
                    "radial-gradient(ellipse at center, rgba(0, 240, 255, 0.28) 0%, rgba(139, 92, 246, 0.12) 52%, transparent 78%)",
                }}
              />

              {[0, 2].map((delaySec) => (
                <div
                  key={delaySec}
                  className="pod-floor-ring absolute inset-0 rounded-full border border-[#00f0ff]/80"
                  style={{ animationDelay: `${delaySec}s` }}
                />
              ))}
            </div>

            {/* Subtle Vertical Light Beam (max 0.22 opacity) + 6 Low-Opacity 2px Particles */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[14%] left-[15%] h-[78%] w-[70%]"
              style={{
                background:
                  "linear-gradient(to top, rgba(0, 240, 255, 0.22), rgba(139, 92, 246, 0.06) 50%, transparent 92%)",
                maskImage:
                  "linear-gradient(to right, transparent 0%, #000 22%, #000 78%, transparent 100%)",
                WebkitMaskImage:
                  "linear-gradient(to right, transparent 0%, #000 22%, #000 78%, transparent 100%)",
              }}
            >
              {BEAM_PARTICLES.map((p, idx) => (
                <span
                  key={idx}
                  className="pod-beam-particle absolute h-[2px] w-[2px] rounded-full bg-[#00f0ff]"
                  style={{
                    left: p.left,
                    bottom: p.bottom,
                    animationDelay: p.delay,
                    animationDuration: p.dur,
                  }}
                />
              ))}
            </div>

            {/* Unclipped Fixed-Avatar Dock Target (Avatar Stands Completely Free) */}
            <div
              ref={aboutSlotRef}
              aria-label="Shubham avatar slot"
              className="relative z-20 mx-auto -mt-[4%] aspect-square w-[92%]"
            >
              {prefersReduced && (
                <div
                  className="relative h-full w-full"
                  style={{
                    filter:
                      "drop-shadow(-6px 0 14px rgba(25, 240, 255, 0.26)) drop-shadow(6px 0 14px rgba(122, 60, 255, 0.22))",
                    maskImage:
                      "radial-gradient(ellipse 74% 78% at 50% 46%, #000000 58%, rgba(0, 0, 0, 0.55) 78%, transparent 98%)",
                    WebkitMaskImage:
                      "radial-gradient(ellipse 74% 78% at 50% 46%, #000000 58%, rgba(0, 0, 0, 0.55) 78%, transparent 98%)",
                  }}
                >
                  <CartoonGamerAvatar
                    variant="character"
                    hasCustomAvatar={hasCustomAvatar}
                    customSrc={customHeroCutout}
                    sizes="(max-width: 900px) 260px, 380px"
                    className="h-full w-full object-contain object-bottom"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Floating Nameplate Below Platform (Thin Hairlines, No Box) */}
          <div className="mt-1 flex w-[84%] max-w-[300px] flex-col items-center">
            <div
              aria-hidden="true"
              className="h-px w-full bg-gradient-to-r from-transparent via-[#00f0ff]/60 to-transparent"
            />
            <div className="flex w-full items-center justify-between gap-2 px-1 py-2">
              <div className="flex flex-col">
                <span className="font-orbitron text-[9px] font-semibold tracking-[0.26em] text-[#00f0ff]/80 uppercase">
                  {ABOUT_CONFIG.pod.unitLabel}
                </span>
                <span className="font-orbitron text-lg font-extrabold tracking-[0.12em] text-[#eef5ff] sm:text-xl">
                  {ABOUT_CONFIG.pod.playerName}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="relative flex h-2 w-2">
                  {!prefersReduced && (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#22c55e] opacity-75" />
                  )}
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#22c55e] shadow-[0_0_8px_rgba(34,197,94,0.85)]" />
                </span>
                <span className="font-orbitron text-[10px] font-bold tracking-[0.2em] text-[#eef5ff]/90">
                  {ABOUT_CONFIG.pod.statusLabel}
                </span>
              </div>
            </div>
            <div
              aria-hidden="true"
              className="h-px w-full bg-gradient-to-r from-transparent via-[#8b5cf6]/60 to-transparent"
            />
          </div>
        </div>

        {/* ================================================================
            RIGHT SIDE — CALM PLAYER DOSSIER (24px Consistent Gaps)
           ================================================================ */}
        <div className="flex flex-col gap-6">
          {/* 1. Label Row + Self-Drawing Cyan Line */}
          <div className="flex items-center gap-4">
            <span className="font-orbitron shrink-0 text-xs font-bold tracking-[0.26em] text-[#00f0ff] uppercase">
              02 {"//"} PLAYER PROFILE
            </span>
            <div
              aria-hidden="true"
              className="h-px flex-1 origin-left bg-gradient-to-r from-[#00f0ff] via-[#8b5cf6]/60 to-transparent transition-transform duration-[800ms] ease-out"
              style={{
                transform:
                  hasEntered || prefersReduced ? "scaleX(1)" : "scaleX(0)",
              }}
            />
          </div>

          {/* 2. Headline (Signature Animation: Once-Only ~500ms Decrypt) */}
          <h2
            id="profile-heading"
            className="font-orbitron text-2xl leading-[1.08] font-extrabold tracking-tight italic uppercase sm:text-4xl lg:text-[2.35rem]"
          >
            <span className="block text-[#eef5ff]">{headlineLine1}</span>
            <span className="mt-1 block bg-gradient-to-r from-[#00f0ff] via-[#60a5fa] to-[#8b5cf6] bg-clip-text text-transparent">
              {headlineLine2}
            </span>
          </h2>

          {/* 3. Concise 2-Line Bio Fading Up as One Block (0.6s, clean cyan color without text-shadow) */}
          <p
            className="max-w-xl font-rajdhani text-base leading-relaxed font-medium text-[#b8c4e0] transition-all duration-[600ms] ease-out sm:text-[1.06rem]"
            style={{
              opacity: hasEntered || prefersReduced ? 1 : 0,
              transform:
                hasEntered || prefersReduced
                  ? "translateY(0)"
                  : "translateY(10px)",
            }}
          >
            <BioText
              text={ABOUT_CONFIG.bioText}
              highlightWords={ABOUT_CONFIG.highlightWords}
            />
          </p>

          {/* 4. Dossier Tiles (100ms Stagger Fade, Spotlight Hover Only — No Lift, No Spinning Edge) */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {ABOUT_CONFIG.dossierTiles.map((tile, idx) => (
              <DossierTile
                key={tile.id}
                tile={tile}
                index={idx}
                hasEntered={hasEntered}
                interactivePointer={interactivePointer}
                prefersReduced={prefersReduced}
              />
            ))}
          </div>

          {/* 5. Season Map (Plain 10px Dots, 1.2s Line Fill, Single Pulsing Pink NOW Dot, Dashed 2028) */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <span className="font-orbitron text-[10px] font-semibold tracking-[0.24em] text-[#8a96b8] uppercase">
                SEASON MAP {"//"} LEARNING TRACK
              </span>
              <span className="font-orbitron text-[10px] tracking-[0.2em] text-[#00f0ff]/75">
                2024 — 2028
              </span>
            </div>

            {/* Desktop Horizontal Track */}
            <div className="relative hidden min-[900px]:grid min-[900px]:grid-cols-4 min-[900px]:gap-3">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-[11px] left-[12.5%] h-[2px] w-[75%]"
              >
                <div className="absolute inset-y-0 left-0 w-[66.6667%] bg-[#19f0ff]/15" />

                <div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#00f0ff] to-[#8b5cf6] transition-[width] duration-[1200ms] ease-out"
                  style={{
                    width:
                      hasEntered || prefersReduced ? "66.6667%" : "0%",
                  }}
                />

                <div className="absolute top-0 left-[66.6667%] w-[33.3333%] border-t-2 border-dashed border-[#8a96b8]/35" />
              </div>

              {ABOUT_CONFIG.seasonMap.map((node) => {
                const isNow = node.state === "now";
                const isFuture = node.state === "future";
                const active = !isFuture && (hasEntered || prefersReduced);

                return (
                  <div
                    key={node.year}
                    className="relative flex flex-col items-center text-center"
                  >
                    <div className="relative z-10 flex h-6 items-center justify-center">
                      {isNow ? (
                        <span className="relative flex h-2.5 w-2.5 items-center justify-center">
                          {!prefersReduced && (
                            <span className="absolute h-5 w-5 animate-ping rounded-full bg-[#ff2e88]/45" />
                          )}
                          <span className="relative h-2.5 w-2.5 rounded-full bg-[#ff2e88]" />
                        </span>
                      ) : isFuture ? (
                        <span className="h-2.5 w-2.5 rounded-full border border-dashed border-[#8a96b8]/55 bg-[#05060f]" />
                      ) : (
                        <span
                          className="h-2.5 w-2.5 rounded-full transition-colors duration-300"
                          style={{
                            backgroundColor: active
                              ? "#00f0ff"
                              : "rgba(138,150,184,0.35)",
                            transitionDelay: prefersReduced
                              ? "0ms"
                              : `${node.delayMs}ms`,
                          }}
                        />
                      )}
                    </div>

                    <span
                      className={`font-orbitron mt-2 text-[10px] font-bold tracking-[0.2em] uppercase ${
                        isNow
                          ? "text-[#ff2e88]"
                          : isFuture
                          ? "text-[#8a96b8]/65"
                          : "text-[#00f0ff]"
                      }`}
                    >
                      {node.year}
                    </span>

                    <p
                      className={`mt-1 font-rajdhani text-xs leading-snug font-semibold ${
                        isFuture ? "text-[#8a96b8]/65" : "text-[#dce6ff]"
                      }`}
                    >
                      {node.title}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Mobile Vertical Track */}
            <div className="relative flex flex-col gap-3.5 pl-6 min-[900px]:hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-2 bottom-2 left-[5px] w-[2px] bg-[#19f0ff]/15"
              >
                <div
                  className="w-full bg-gradient-to-b from-[#00f0ff] to-[#8b5cf6] transition-[height] duration-[1200ms] ease-out"
                  style={{
                    height: hasEntered || prefersReduced ? "68%" : "0%",
                  }}
                />
              </div>

              {ABOUT_CONFIG.seasonMap.map((node) => {
                const isNow = node.state === "now";
                const isFuture = node.state === "future";
                return (
                  <div key={node.year} className="relative flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[22px] h-2.5 w-2.5 rounded-full ${
                        isNow
                          ? "bg-[#ff2e88]"
                          : isFuture
                          ? "border border-dashed border-[#8a96b8]/60 bg-[#05060f]"
                          : "bg-[#00f0ff]"
                      }`}
                    />
                    <span
                      className={`font-orbitron shrink-0 text-[10px] font-bold tracking-[0.18em] ${
                        isNow
                          ? "text-[#ff2e88]"
                          : isFuture
                          ? "text-[#8a96b8]/65"
                          : "text-[#00f0ff]"
                      }`}
                    >
                      {node.year}
                    </span>
                    <span
                      className={`font-rajdhani text-sm font-semibold ${
                        isFuture ? "text-[#8a96b8]/65" : "text-[#dce6ff]"
                      }`}
                    >
                      {node.title}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 6. CTA Button: VIEW MISSIONS (5s Sweep, Clean Hover — No Magnetic Pull) */}
          <div>
            <button
              type="button"
              onClick={() => handleScrollTarget(ABOUT_CONFIG.ctaTarget)}
              className="group font-orbitron relative inline-flex cursor-pointer items-center gap-2.5 overflow-hidden px-7 py-3 text-xs font-bold tracking-[0.2em] text-[#05060f] uppercase transition-[filter] duration-200 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00f0ff]"
              style={{
                clipPath: CHAMFER_BTN_CLIP,
                background:
                  "linear-gradient(110deg, #00f0ff 0%, #6366f1 58%, #ff2e88 100%)",
              }}
            >
              {!prefersReduced && (
                <span
                  aria-hidden="true"
                  className="dossier-cta-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/55 to-transparent"
                />
              )}
              <span className="relative z-10">{ABOUT_CONFIG.ctaLabel}</span>
              <ArrowRight
                aria-hidden="true"
                className="relative z-10 h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Next Zone Cue (Label + Small Pulsing Chevron Only, No Scroll Line) */}
      <div className="relative z-10 mt-6 flex justify-center lg:mt-4">
        <button
          type="button"
          onClick={() => handleScrollTarget(ABOUT_CONFIG.nextZone.target)}
          className="group flex cursor-pointer items-center gap-2 px-4 py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00f0ff]"
        >
          <span className="font-orbitron text-[10px] font-bold tracking-[0.24em] text-[#8a96b8] uppercase transition-colors group-hover:text-[#00f0ff]">
            {ABOUT_CONFIG.nextZone.label}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`h-3.5 w-3.5 text-[#00f0ff] ${
              prefersReduced ? "" : "animate-pulse"
            }`}
          />
        </button>
      </div>
    </section>
  );
}
