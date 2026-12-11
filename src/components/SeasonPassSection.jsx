"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ArrowRight, Check, Lock } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { getRoadmap } from "../../data/roadmap";
import { useGame } from "@/components/GameContext";
import { CartoonGamerAvatar } from "@/components/CartoonGamerAvatar";
import { SectionBackground } from "@/components/SectionBackground";

const ROMAN_NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

const CHAMFER_CARD_CLIP =
  "polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px)";
const CHAMFER_CHIP_CLIP =
  "polygon(7px 0, 100% 0, calc(100% - 7px) 100%, 0 100%)";

const RARITY_STYLES = [
  { label: "LEGENDARY", border: "#ffd54a", bg: "rgba(255, 213, 74, 0.08)", text: "#ffd54a" },
  { label: "EPIC", border: "#8b5cf6", bg: "rgba(139, 92, 246, 0.12)", text: "#c4b5fd" },
  { label: "RARE", border: "#00f0ff", bg: "rgba(0, 240, 255, 0.08)", text: "#00f0ff" },
  { label: "COMMON", border: "#8a96b8", bg: "rgba(138, 150, 184, 0.08)", text: "#cbd5f5" },
];

function toRoman(num) {
  return ROMAN_NUMERALS[num - 1] || String(num);
}

function computeLadderMetrics(tiers) {
  const N = tiers.length;
  if (N === 0) {
    return { avgProgress: 0, activeTierIndex: 0, allCleared: false };
  }

  let sum = 0;
  let clearedCount = 0;
  let lastClearedIdx = -1;
  let lastInProgressIdx = -1;

  tiers.forEach((tier, idx) => {
    if (tier.status === "cleared") {
      sum += 100;
      clearedCount += 1;
      lastClearedIdx = idx;
    } else if (tier.status === "in_progress") {
      sum += Math.max(0, Math.min(100, tier.progress ?? 0));
      lastInProgressIdx = idx;
    }
  });

  const activeTierIndex =
    lastInProgressIdx >= 0
      ? lastInProgressIdx
      : lastClearedIdx >= 0
      ? lastClearedIdx
      : 0;

  return {
    avgProgress: Math.round(sum / N),
    activeTierIndex,
    allCleared: clearedCount === N,
  };
}

function TierBadgeIcon({ badge, locked, cleared }) {
  if (locked) {
    return <Lock className="h-4 w-4 text-[#b8c4e0]" aria-hidden="true" />;
  }
  const colorClass = cleared ? "text-[#19f5b0]" : "text-[#00f0ff]";

  switch (badge) {
    case "shield":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={`h-5 w-5 ${colorClass}`} aria-hidden="true">
          <path d="M12 3l7 3.5v5.2c0 4.5-3 8.1-7 9.3-4-1.2-7-4.8-7-9.3V6.5L12 3z" />
          <polyline points="9 12.2 11.2 14.4 15.2 10.2" />
        </svg>
      );
    case "chevrons":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={`h-5 w-5 ${colorClass}`} aria-hidden="true">
          <polyline points="6 14 12 8 18 14" />
          <polyline points="6 19 12 13 18 19" />
        </svg>
      );
    case "chip":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={`h-5 w-5 ${colorClass}`} aria-hidden="true">
          <rect x="7" y="7" width="10" height="10" rx="1.5" />
          <rect x="10" y="10" width="4" height="4" />
          <line x1="9" y1="3" x2="9" y2="7" />
          <line x1="15" y1="3" x2="15" y2="7" />
          <line x1="9" y1="17" x2="9" y2="21" />
          <line x1="15" y1="17" x2="15" y2="21" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 text-[#8b5cf6]" aria-hidden="true">
          <polygon points="12 2 21 12 12 22 3 12" />
          <circle cx="12" cy="12" r="2" />
        </svg>
      );
  }
}

function useCountUp(target, trigger, disabled, duration = 900) {
  const [val, setVal] = useState(0);
  const playedRef = useRef(false);

  useEffect(() => {
    if (disabled) {
      const t = setTimeout(() => setVal(target), 0);
      return () => clearTimeout(t);
    }
    if (!trigger || playedRef.current) return;
    playedRef.current = true;

    const startTime = performance.now();
    let rafId = 0;

    const step = (now) => {
      const p = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(eased * target));
      if (p < 1) rafId = requestAnimationFrame(step);
      else setVal(target);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [disabled, duration, target, trigger]);

  return disabled ? target : val;
}

function PodiumRing({ progress, active, disabled, accentColor }) {
  const count = useCountUp(progress, active, disabled, 1000);
  const circ = 138.23; // r=22
  const offset = circ * (1 - (active || disabled ? progress / 100 : 0));

  return (
    <div className="relative flex h-14 w-14 items-center justify-center">
      <svg viewBox="0 0 52 52" aria-hidden="true" className="absolute inset-0 h-full w-full">
        <circle
          cx="26"
          cy="26"
          r="22"
          fill="#060916"
          stroke="rgba(255, 255, 255, 0.14)"
          strokeWidth="3"
        />
        <circle
          cx="26"
          cy="26"
          r="22"
          fill="none"
          stroke={accentColor}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          transform="rotate(-90 26 26)"
          style={{
            transition: disabled
              ? "none"
              : "stroke-dashoffset 1000ms cubic-bezier(0.22, 1, 0.36, 1) 200ms",
          }}
        />
      </svg>
      <span className="font-orbitron relative z-10 text-xs font-extrabold text-[#eaf6ff] tabular-nums">
        {count}%
      </span>
    </div>
  );
}

export function SeasonPassSection({
  roadmapData: initialRoadmapData = null,
  hasCustomAvatar = false,
}) {
  const prefersReduced = useReducedMotion();
  const { playSfx, scrollToTarget } = useGame();

  const [roadmapData, setRoadmapData] = useState(initialRoadmapData);
  const [inView, setInView] = useState(false);
  const [entered, setEntered] = useState(false);
  const [selectedTierId, setSelectedTierId] = useState(null);
  const [lockedTooltipId, setLockedTooltipId] = useState(null);
  const [gateHovered, setGateHovered] = useState(false);

  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const capElsRef = useRef(new Map());
  const [questPaths, setQuestPaths] = useState({ reachedD: "", futureD: "" });

  const registerCapRef = useCallback((id) => {
    return (el) => {
      if (el) capElsRef.current.set(id, el);
      else capElsRef.current.delete(id);
    };
  }, []);

  useEffect(() => {
    if (roadmapData) return;
    let mounted = true;
    getRoadmap().then((loaded) => {
      if (mounted) setRoadmapData(loaded);
    });
    return () => {
      mounted = false;
    };
  }, [roadmapData]);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setEntered(true);
      },
      { threshold: 0.28 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const tiers = useMemo(
    () => (roadmapData?.tiers ? roadmapData.tiers : []),
    [roadmapData]
  );

  const metrics = useMemo(() => computeLadderMetrics(tiers), [tiers]);

  const activeSelectedTier = useMemo(() => {
    if (tiers.length === 0) return null;
    if (selectedTierId) {
      const found = tiers.find((t) => t.id === selectedTierId);
      if (found) return found;
    }
    return tiers[metrics.activeTierIndex] || tiers[0];
  }, [metrics.activeTierIndex, selectedTierId, tiers]);

  const lit = Boolean(entered || prefersReduced);
  const isPaused = !inView && !prefersReduced;

  // Measure podium top-edge coordinates for Quest Path (Tier I -> II -> III -> IV)
  const measureQuestPath = useCallback(() => {
    const stage = stageRef.current;
    if (!stage || tiers.length < 2) return;
    const sRect = stage.getBoundingClientRect();
    if (sRect.width === 0) return;

    const pts = tiers
      .map((t) => {
        const el = capElsRef.current.get(t.id);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return {
          x: Number((r.left - sRect.left + r.width / 2).toFixed(1)),
          y: Number((r.top - sRect.top + 2).toFixed(1)),
        };
      })
      .filter(Boolean);

    if (pts.length !== tiers.length) return;
    const stopIdx = Math.max(0, Math.min(pts.length - 1, metrics.activeTierIndex));

    let reachedD = "";
    if (stopIdx >= 1) {
      reachedD = `M ${pts[0].x} ${pts[0].y}`;
      for (let i = 1; i <= stopIdx; i += 1) {
        const pPrev = pts[i - 1];
        const pCurr = pts[i];
        const mx = Number(((pPrev.x + pCurr.x) / 2).toFixed(1));
        reachedD += ` C ${mx} ${pPrev.y}, ${mx} ${pCurr.y}, ${pCurr.x} ${pCurr.y}`;
      }
    }

    let futureD = "";
    if (stopIdx < pts.length - 1) {
      futureD = `M ${pts[stopIdx].x} ${pts[stopIdx].y}`;
      for (let i = stopIdx + 1; i < pts.length; i += 1) {
        const pPrev = pts[i - 1];
        const pCurr = pts[i];
        const mx = Number(((pPrev.x + pCurr.x) / 2).toFixed(1));
        futureD += ` C ${mx} ${pPrev.y}, ${mx} ${pCurr.y}, ${pCurr.x} ${pCurr.y}`;
      }
    }

    setQuestPaths({ reachedD, futureD });
  }, [metrics.activeTierIndex, tiers]);

  useLayoutEffect(() => {
    const raf = requestAnimationFrame(measureQuestPath);
    const lateTimer = setTimeout(() => requestAnimationFrame(measureQuestPath), 650);
    const onResize = () => requestAnimationFrame(measureQuestPath);
    window.addEventListener("resize", onResize, { passive: true });
    let ro = null;
    if (typeof ResizeObserver !== "undefined" && stageRef.current) {
      ro = new ResizeObserver(onResize);
      ro.observe(stageRef.current);
    }
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(lateTimer);
      window.removeEventListener("resize", onResize);
      ro?.disconnect();
    };
  }, [measureQuestPath]);

  const ladderPct = metrics.avgProgress;

  const handleSelectTier = useCallback(
    (tier) => {
      playSfx("tick");
      setSelectedTierId(tier.id);
      setLockedTooltipId(tier.status === "locked" ? tier.id : null);
    },
    [playSfx]
  );

  const handleGateClick = useCallback(
    (e) => {
      e.preventDefault();
      playSfx("tick");
      const targetId = roadmapData?.ui?.gateTarget || "missions";
      scrollToTarget(`#${targetId}`);
    },
    [playSfx, roadmapData?.ui?.gateTarget, scrollToTarget]
  );

  if (!roadmapData) {
    return (
      <section
        id="rank-push"
        className="relative z-20 min-h-screen w-full bg-transparent py-20"
      />
    );
  }

  // Segmented HP-style bar (10 segments for 0..100%)
  const hpSegments = 10;
  const litHpSegments = Math.round((ladderPct / 100) * hpSegments);

  return (
    <section
      id="rank-push"
      ref={sectionRef}
      aria-labelledby="season-pass-heading"
      className={`font-rajdhani relative z-20 flex min-h-screen w-full flex-col justify-center overflow-x-clip bg-transparent py-20 min-[1100px]:min-h-screen min-[1100px]:py-20 ${
        isPaused ? "season-paused" : ""
      }`}
    >
      {/* Seamless 1px Cyan-to-Violet Boundary Divider Line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-px w-full"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(0, 240, 255, 0.55) 32%, rgba(139, 92, 246, 0.55) 68%, transparent 100%)",
        }}
      />

      {/* Shared Section Background */}
      <SectionBackground
        word={roadmapData.ui.backgroundWord}
        variant="about"
        paused={isPaused}
        interactiveParallax={false}
      />

      <div className="relative z-10 mx-auto w-full max-w-[1260px] px-5 sm:px-8">
        {/* ================================================================
            HEADER: Section Label, Headline, Subtitle, Legend & Ladder Bar
           ================================================================ */}
        <div className="mb-14 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="flex items-center gap-4">
              <span className="font-orbitron shrink-0 text-xs font-bold tracking-[0.26em] text-[#00f0ff] uppercase">
                {roadmapData.ui.sectionLabel || "04 // RANKED"}
              </span>
              <div
                aria-hidden="true"
                className="h-px w-44 bg-gradient-to-r from-[#00f0ff]/80 via-[#8b5cf6]/50 to-transparent sm:w-64"
              />
            </div>

            <h2
              id="season-pass-heading"
              className="font-orbitron mt-4 text-3xl leading-[1.06] font-extrabold tracking-tight italic uppercase text-[#eef5ff] sm:text-5xl"
            >
              {roadmapData.ui.headline || "MY LEARNING PASS."}
            </h2>

            <p className="mt-4 max-w-xl font-rajdhani text-base leading-relaxed font-medium text-[#b8c4e0] sm:text-lg">
              {roadmapData.ui.subtitle}
            </p>

            {/* Clear Icon Legend (Status Never Relies on Color Alone) */}
            <div className="mt-6 flex flex-wrap items-center gap-6 font-orbitron text-[10px] font-bold tracking-[0.16em] uppercase">
              <span className="inline-flex items-center gap-1.5 text-[#19f5b0]">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                {roadmapData.ui.legend.cleared}
              </span>
              <span className="inline-flex items-center gap-2 text-[#00f0ff]">
                <span className="h-2 w-2 rounded-full bg-[#ff2e93]" />
                {roadmapData.ui.legend.inProgress}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#8a96b8]">
                <Lock className="h-3 w-3" aria-hidden="true" />
                {roadmapData.ui.legend.locked}
              </span>
            </div>
          </div>

          {/* Right Header: Segmented HP-Style LADDER PROGRESS Bar */}
          <div
            className="w-full max-w-[330px] shrink-0 border border-[#00f0ff]/28 bg-[#080b19]/90 px-4 py-3.5 backdrop-blur-md"
            style={{ clipPath: CHAMFER_CARD_CLIP }}
          >
            <div className="flex items-center justify-between font-orbitron text-[10px] font-bold tracking-[0.2em] text-[#8a96b8] uppercase">
              <span>{roadmapData.season.title}</span>
              <span className="text-[#00f0ff]">{roadmapData.season.subtitle}</span>
            </div>
            <div className="mt-2 flex items-baseline justify-between font-orbitron">
              <span className="text-[11px] font-bold tracking-[0.18em] text-[#eef5ff] uppercase">
                {roadmapData.ui.seasonProgressLabel}
              </span>
              <span className="text-lg font-extrabold text-[#00f0ff] tabular-nums">
                {ladderPct}%
              </span>
            </div>

            {/* 10-Segment HP-Style Bar */}
            <div
              className="mt-2.5 flex items-center gap-1.5"
              role="progressbar"
              aria-valuenow={ladderPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${roadmapData.ui.seasonProgressLabel} ${ladderPct}%`}
            >
              {Array.from({ length: hpSegments }, (_, segIdx) => {
                const isSegLit = segIdx < litHpSegments;
                const isLeading = isSegLit && segIdx === litHpSegments - 1;
                return (
                  <span
                    key={segIdx}
                    className={`h-3 flex-1 -skew-x-[16deg] ${
                      isSegLit
                        ? isLeading
                          ? "bg-[#ffffff] shadow-[0_0_8px_rgba(0,240,255,0.65)]"
                          : "bg-gradient-to-r from-[#00f0ff] to-[#8b5cf6]"
                        : "border border-[#8a96b8]/25 bg-[#05060f]"
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* ================================================================
            MAIN RANKED ARENA: LEFT INFO CARD + RIGHT INTERACTIVE PODIUMS
           ================================================================ */}
        <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12 lg:gap-12">
          {/* LEFT INFO CARD (~42%) */}
          <div className="order-2 lg:order-1 lg:col-span-5">
            {activeSelectedTier && (
              <article
                aria-label={`Tier ${activeSelectedTier.number}, ${activeSelectedTier.name}, ${activeSelectedTier.status}`}
                className="group relative overflow-hidden border border-[#00f0ff]/28 bg-[#070a18]/92 p-6 backdrop-blur-md"
                style={{ clipPath: CHAMFER_CARD_CLIP }}
              >
                {/* Static Corner Brackets */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-0 h-4 w-4 border-t-2 border-l-2 border-[#00f0ff]/75"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-0 bottom-0 h-4 w-4 border-r-2 border-b-2 border-[#8b5cf6]/75"
                />

                <div key={activeSelectedTier.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-orbitron border border-[#00f0ff]/25 bg-[#05060f]/90 px-2.5 py-1 text-[10px] font-bold tracking-[0.22em] text-[#00f0ff] uppercase">
                      TIER 0{activeSelectedTier.number}
                    </span>

                    <span
                      className="font-orbitron inline-flex items-center gap-1.5 border px-2.5 py-0.5 text-[10px] font-bold tracking-[0.16em] uppercase"
                      style={{
                        clipPath: CHAMFER_CHIP_CLIP,
                        borderColor:
                          activeSelectedTier.status === "cleared"
                            ? "#19f5b0"
                            : activeSelectedTier.status === "in_progress"
                            ? "#00f0ff"
                            : "#8a96b8",
                        color:
                          activeSelectedTier.status === "cleared"
                            ? "#19f5b0"
                            : activeSelectedTier.status === "in_progress"
                            ? "#eaf6ff"
                            : "#8a96b8",
                      }}
                    >
                      {activeSelectedTier.status === "cleared" && (
                        <Check className="h-3 w-3" aria-hidden="true" />
                      )}
                      {activeSelectedTier.status === "locked" && (
                        <Lock className="h-3 w-3" aria-hidden="true" />
                      )}
                      {activeSelectedTier.status === "in_progress" && (
                        <span className="h-2 w-2 rounded-full bg-[#ff2e93]" />
                      )}
                      {activeSelectedTier.status === "cleared"
                        ? roadmapData.ui.claimedStamp
                        : activeSelectedTier.status === "in_progress"
                        ? `${roadmapData.ui.levelingUpTag} ${activeSelectedTier.progress ?? 0}%`
                        : roadmapData.ui.classifiedTag}
                    </span>
                  </div>

                  <h3 className="font-orbitron mt-4 text-2xl font-extrabold tracking-tight italic uppercase text-[#eef5ff] sm:text-3xl">
                    {activeSelectedTier.name}
                  </h3>

                  <p className="mt-3 font-rajdhani text-base leading-relaxed font-medium text-[#cbd5f5]">
                    {activeSelectedTier.status === "locked"
                      ? `${activeSelectedTier.description} (${roadmapData.ui.requiresPrefix}: ${activeSelectedTier.requires || "Tier III"})`
                      : activeSelectedTier.description}
                  </p>

                  {/* Loot-Rarity Styled Reward Chips */}
                  <div className="mt-5 border-t border-[#00f0ff]/16 pt-4">
                    <span className="font-orbitron mb-2.5 block text-[10px] font-bold tracking-[0.22em] text-[#8a96b8] uppercase">
                      {roadmapData.ui.rewardsLabel}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {activeSelectedTier.rewards.map((reward, rIdx) => {
                        const rarity =
                          activeSelectedTier.status === "locked"
                            ? RARITY_STYLES[3]
                            : RARITY_STYLES[rIdx % 3];
                        return (
                          <span
                            key={reward}
                            className="relative inline-flex items-center gap-1.5 border px-2.5 py-1 font-rajdhani text-xs font-bold tracking-wide"
                            style={{
                              clipPath: CHAMFER_CHIP_CLIP,
                              borderColor: `${rarity.border}77`,
                              backgroundColor: rarity.bg,
                              color: rarity.text,
                            }}
                          >
                            <span>{reward}</span>
                            <span className="font-orbitron text-[8px] opacity-75">
                              {rarity.label}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </article>
            )}

            {/* NEXT: MISSIONS Portal Gate Link */}
            <div className="relative mt-5 flex items-center justify-between gap-4">
              <a
                href={`#${roadmapData.ui.gateTarget}`}
                onClick={handleGateClick}
                onMouseEnter={() => setGateHovered(true)}
                onMouseLeave={() => setGateHovered(false)}
                className="group inline-flex items-center gap-3 border border-[#00f0ff]/35 bg-[#070a18]/90 px-4 py-2.5 font-orbitron text-xs font-bold tracking-[0.2em] text-[#eef5ff] uppercase transition-colors hover:border-[#00f0ff] hover:text-[#00f0ff] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00f0ff]"
                style={{ clipPath: CHAMFER_CHIP_CLIP }}
              >
                {metrics.allCleared ? (
                  <ArrowRight className="h-4 w-4 text-[#19f5b0]" aria-hidden="true" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-[#8b5cf6]" aria-hidden="true" />
                )}
                <span>{roadmapData.ui.gateLabel}</span>
              </a>

              {gateHovered && !metrics.allCleared && (
                <span className="font-rajdhani text-xs font-semibold text-[#8a96b8]">
                  {roadmapData.ui.gateOpenTooltip}
                </span>
              )}
            </div>
          </div>

          {/* RIGHT PODIUM STAGE (~58%) */}
          <div className="order-1 lg:order-2 lg:col-span-7">
            <div ref={stageRef} className="relative border-b border-[#00f0ff]/35 pb-2 pt-32">
              {/* MOTION 2: Quest Path Along Podium Tops + Gliding Orb */}
              {(questPaths.reachedD || questPaths.futureD) && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 hidden md:block"
                >
                  <svg className="h-full w-full overflow-visible">
                    {questPaths.futureD && (
                      <path
                        d={questPaths.futureD}
                        fill="none"
                        stroke="#8a96b8"
                        strokeOpacity="0.32"
                        strokeWidth="1.5"
                        strokeDasharray="5 5"
                      />
                    )}
                    {questPaths.reachedD && (
                      <>
                        <path
                          d={questPaths.reachedD}
                          fill="none"
                          stroke="#00f0ff"
                          strokeOpacity="0.2"
                          strokeWidth="3.5"
                        />
                        <path
                          d={questPaths.reachedD}
                          fill="none"
                          stroke="#00f0ff"
                          strokeOpacity="0.82"
                          strokeWidth="1.6"
                          strokeDasharray="3 5"
                        />
                      </>
                    )}
                  </svg>

                  {questPaths.reachedD && !prefersReduced && lit && (
                    <span
                      className="ranked-quest-orb absolute top-0 left-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#00f0ff] shadow-[0_0_8px_#00f0ff]"
                      style={{ offsetPath: `path('${questPaths.reachedD}')` }}
                    />
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 items-end gap-x-4 gap-y-28 sm:gap-x-5 md:grid-flow-col md:grid-cols-none md:auto-cols-fr md:gap-y-0">
                {tiers.map((tier, idx) => {
                  const roman = toRoman(tier.number);
                  const isCleared = tier.status === "cleared";
                  const isInProgress = tier.status === "in_progress";
                  const isLocked = tier.status === "locked";
                  const isSelected = activeSelectedTier?.id === tier.id;
                  const isHere = idx === metrics.activeTierIndex;
                  const progressPct = Math.max(0, Math.min(100, tier.progress ?? 0));

                  const podiumHeightPx = isCleared
                    ? 195
                    : isInProgress
                    ? idx === 1
                      ? 228
                      : 250
                    : 185;

                  return (
                    <div
                      key={tier.id}
                      className="relative flex flex-col items-center"
                    >
                      {/* Quest Path Anchor right on top edge of each podium */}
                      <span
                        ref={registerCapRef(tier.id)}
                        aria-hidden="true"
                        className="pointer-events-none absolute top-0 left-1/2 h-1 w-1 -translate-x-1/2"
                      />

                      {/* MOTION 1: Floating Avatar Above Tier III + YOU ARE HERE Tag */}
                      {isHere && (
                        <div className="pointer-events-none absolute -top-[106px] z-30 flex flex-col items-center">
                          <div className="relative z-40 mb-1.5 flex flex-col items-center">
                            <span
                              className="font-orbitron whitespace-nowrap border border-[#00f0ff]/80 bg-[#05060f] px-2.5 py-0.5 text-[9px] font-bold tracking-[0.16em] text-[#00f0ff] uppercase shadow-[0_0_8px_rgba(0,240,255,0.28)]"
                              style={{ clipPath: CHAMFER_CHIP_CLIP }}
                            >
                              {roadmapData.ui.youAreHere}
                            </span>
                            <span
                              aria-hidden="true"
                              className="mt-0.5 h-0 w-0 border-x-[5px] border-t-[6px] border-x-transparent border-t-[#00f0ff]/85"
                            />
                          </div>

                          <div
                            className={`relative z-30 h-11 w-11 overflow-hidden rounded-full border-2 border-[#00f0ff]/90 bg-[#171250] shadow-[0_0_12px_rgba(0,240,255,0.42)] ${
                              !prefersReduced ? "ranked-avatar-bob" : ""
                            }`}
                          >
                            <CartoonGamerAvatar
                              variant="head"
                              hasCustomAvatar={hasCustomAvatar}
                              sizes="44px"
                              className="h-full w-full scale-[1.25] object-cover object-[50%_16%]"
                            />
                          </div>
                        </div>
                      )}

                      {/* Locked Hover Tooltip */}
                      {isLocked && lockedTooltipId === tier.id && (
                        <div
                          role="tooltip"
                          className="font-orbitron pointer-events-none absolute -top-11 z-40 w-40 border border-[#8b5cf6]/65 bg-[#05060f]/95 px-2.5 py-1 text-center text-[9px] font-bold tracking-wider text-[#eaf6ff] uppercase"
                          style={{ clipPath: CHAMFER_CHIP_CLIP }}
                        >
                          UNLOCKS AT 100%
                        </div>
                      )}

                      {/* Staggered 80ms Soft-Spring Rising Podium Pedestal */}
                      <motion.button
                        type="button"
                        onClick={() => handleSelectTier(tier)}
                        onMouseEnter={() => {
                          if (isLocked) setLockedTooltipId(tier.id);
                        }}
                        onMouseLeave={() => setLockedTooltipId(null)}
                        initial={prefersReduced ? false : { scaleY: 0, opacity: 0 }}
                        animate={
                          lit
                            ? { scaleY: 1, opacity: isLocked ? 0.55 : 1 }
                            : { scaleY: 0, opacity: 0 }
                        }
                        transition={
                          prefersReduced
                            ? { duration: 0 }
                            : {
                                type: "spring",
                                stiffness: 135,
                                damping: 20,
                                delay: idx * 0.08,
                              }
                        }
                        aria-label={`Tier ${tier.number}, ${tier.name}, ${
                          isInProgress
                            ? `grinding ${progressPct} percent`
                            : tier.status
                        }`}
                        style={{
                          height: `${podiumHeightPx}px`,
                          transformOrigin: "bottom center",
                          clipPath: CHAMFER_CARD_CLIP,
                        }}
                        className={`group relative z-20 flex w-full cursor-pointer flex-col items-center justify-between overflow-hidden border px-2 py-4 text-center transition-[border-color,box-shadow] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff] ${
                          isCleared
                            ? "border-[#19f5b0]/55 bg-[#071514]/92 shadow-[0_0_16px_-6px_rgba(25,245,176,0.26)]"
                            : isInProgress
                            ? "border-[#00f0ff]/60 bg-[#080d22]/94 shadow-[0_0_16px_-6px_rgba(0,240,255,0.24)]"
                            : "border-[#8b5cf6]/35 bg-[#070914]/90"
                        } ${isSelected ? "ring-1 ring-[#eaf6ff]/70" : ""}`}
                      >
                        {/* Locked Diagonal Striped Overlay */}
                        {isLocked && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 opacity-25"
                            style={{
                              backgroundImage:
                                "repeating-linear-gradient(-45deg, transparent 0 8px, rgba(138, 150, 184, 0.2) 8px 10px)",
                            }}
                          />
                        )}

                        {/* Subtle Static Progress Fill Backdrop on Grinding Tiers */}
                        {isInProgress && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#00f0ff]/16 via-[#8b5cf6]/10 to-transparent"
                            style={{ height: lit ? `${progressPct}%` : "0%" }}
                          />
                        )}

                        {/* Top Icon / Progress Ring (Motion 3) */}
                        <div className="relative z-10 mt-1 flex flex-col items-center">
                          {isInProgress ? (
                            <PodiumRing
                              progress={progressPct}
                              active={lit}
                              disabled={Boolean(prefersReduced)}
                              accentColor="#00f0ff"
                            />
                          ) : isLocked ? (
                            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-dashed border-[#8b5cf6]/55 bg-[#090d1f]">
                              <Lock className="h-4 w-4 text-[#8a96b8]" aria-hidden="true" />
                            </div>
                          ) : (
                            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#19f5b0]/80 bg-[#061816]">
                              <TierBadgeIcon
                                badge={tier.badge}
                                locked={false}
                                cleared={isCleared}
                              />
                            </div>
                          )}
                        </div>

                        {/* Clean Single Labels */}
                        <div className="relative z-10 flex w-full flex-col items-center gap-1.5">
                          <span
                            className="font-orbitron rounded bg-[#05060f]/92 px-2 py-0.5 text-[9px] font-bold tracking-[0.18em] uppercase"
                            style={{
                              color: isCleared
                                ? "#19f5b0"
                                : isInProgress
                                ? "#00f0ff"
                                : "#b8c4e0",
                              textShadow: "0 1px 4px rgba(0, 0, 0, 0.9)",
                            }}
                          >
                            TIER {roman}
                          </span>

                          <span
                            className="font-orbitron rounded bg-[#05060f]/92 px-2 py-1 text-[11px] leading-tight font-extrabold uppercase text-[#eaf6ff] sm:text-xs"
                            style={{
                              textShadow: "0 2px 6px rgba(0, 0, 0, 0.95)",
                            }}
                          >
                            {tier.name}
                          </span>
                        </div>
                      </motion.button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
