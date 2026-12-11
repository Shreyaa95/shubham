"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUp,
  Award,
  Clock,
  Compass,
  Crosshair,
  Flame,
  Layers,
  Lock,
  Mail,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from "lucide-react";
import { siteData } from "@/data";
import { useGame } from "@/components/GameContext";
import { GitHubIcon, LinkedInIcon } from "@/components/SocialIcons";

const VICTORY_TITLE = "VICTORY"; // Swap to "WINNER" anytime

const CHAMFER_BTN_CLIP =
  "polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)";
const HEX_CLIP =
  "polygon(25% 3%, 75% 3%, 98% 50%, 75% 97%, 25% 97%, 2% 50%)";

const FOOTER_NAV = [
  { id: "lobby", label: "Lobby" },
  { id: "profile", label: "Profile" },
  { id: "loot", label: "Loot" },
  { id: "rank-push", label: "Ranked" },
  { id: "missions", label: "Missions" },
  { id: "board", label: "Board" },
  { id: "squad-up", label: "Squad Up" },
];

// 15 subtle floating ambient particles desktop / 8 mobile
const AMBIENT_PARTICLES = Array.from({ length: 15 }, (_, idx) => ({
  id: idx,
  left: `${5 + ((idx * 6.4) % 90)}%`,
  top: `${12 + ((idx * 13.3) % 76)}%`,
  dur: `${5.5 + (idx % 4) * 1.4}s`,
  delay: `${(idx % 5) * 0.6}s`,
  color:
    idx % 3 === 0 ? "#00f0ff" : idx % 3 === 1 ? "#8b5cf6" : "#ff2e93",
  size: idx % 4 === 0 ? 4 : 2.5,
}));

const KONAMI_SEQUENCE = [
  "arrowup",
  "arrowup",
  "arrowdown",
  "arrowdown",
  "arrowleft",
  "arrowright",
  "arrowleft",
  "arrowright",
  "b",
  "a",
];

function computeRankGrade({ sections, missions, timeSpentSeconds }) {
  const score =
    sections * 11 +
    missions * 15 +
    (timeSpentSeconds >= 10 ? 12 : timeSpentSeconds > 0 ? 6 : 0);
  if (score >= 92) return { grade: "S+", pct: 96 };
  if (score >= 76) return { grade: "S", pct: 86 };
  if (score >= 56) return { grade: "A", pct: 74 };
  if (score >= 36) return { grade: "B", pct: 58 };
  return { grade: "C", pct: 42 };
}

function useCountUp(target, trigger, disabled, duration = 650) {
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (disabled) {
      const t = setTimeout(() => setVal(target), 0);
      return () => clearTimeout(t);
    }
    if (!trigger) return undefined;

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

  const footerRef = useRef(null);
  const konamiIdxRef = useRef(0);
  const konamiTimerRef = useRef(null);

  const [entered, setEntered] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isFineDesktop, setIsFineDesktop] = useState(false);
  const [konamiActive, setKonamiActive] = useState(false);
  const [activeTooltip, setActiveTooltip] = useState(null);

  useEffect(() => {
    const mqMobile = window.matchMedia("(max-width: 767px)");
    const mqPointer = window.matchMedia("(pointer: fine)");
    const sync = () => {
      setIsMobile(mqMobile.matches);
      setIsFineDesktop(mqPointer.matches && !mqMobile.matches);
    };
    const t = setTimeout(sync, 0);
    mqMobile.addEventListener?.("change", sync);
    mqPointer.addEventListener?.("change", sync);
    return () => {
      clearTimeout(t);
      mqMobile.removeEventListener?.("change", sync);
      mqPointer.removeEventListener?.("change", sync);
    };
  }, []);

  useEffect(() => {
    const node = footerRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setEntered(true);
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Konami Code easter egg: Up Up Down Down Left Right Left Right B A
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;

      const pressed = e.key.toLowerCase();
      const expected = KONAMI_SEQUENCE[konamiIdxRef.current];

      if (pressed === expected) {
        konamiIdxRef.current += 1;
        if (konamiIdxRef.current === KONAMI_SEQUENCE.length) {
          konamiIdxRef.current = 0;
          setKonamiActive(true);
          playSfx("victory");
          clearTimeout(konamiTimerRef.current);
          konamiTimerRef.current = setTimeout(() => {
            setKonamiActive(false);
          }, 10000);
        }
      } else {
        konamiIdxRef.current = pressed === KONAMI_SEQUENCE[0] ? 1 : 0;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      clearTimeout(konamiTimerRef.current);
    };
  }, [playSfx]);

  const handleFooterMove = useCallback(
    (e) => {
      if (prefersReduced || !isFineDesktop || !footerRef.current) return;
      const rect = footerRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const xPct = (((e.clientX - rect.left) / rect.width) * 100).toFixed(1);
      const yPct = (((e.clientY - rect.top) / rect.height) * 100).toFixed(1);
      footerRef.current.style.setProperty("--f-spot-x", `${xPct}%`);
      footerRef.current.style.setProperty("--f-spot-y", `${yPct}%`);
    },
    [isFineDesktop, prefersReduced]
  );

  const sectionsVisitedCount = visitedSections.length;
  const missionsCheckedCount = Math.max(
    visitedSections.includes("missions") ? 1 : 0,
    checkedMissions.length
  );
  const skillsCount = collectedSkills.length;

  const formattedTime =
    timeSpentSeconds >= 60
      ? `${Math.floor(timeSpentSeconds / 60)}m ${timeSpentSeconds % 60}s`
      : timeSpentSeconds > 0
      ? `${timeSpentSeconds}s`
      : "< 1s";

  const rankInfo = useMemo(
    () =>
      computeRankGrade({
        sections: sectionsVisitedCount,
        missions: missionsCheckedCount,
        timeSpentSeconds,
      }),
    [missionsCheckedCount, sectionsVisitedCount, timeSpentSeconds]
  );

  const animatedSections = useCountUp(
    sectionsVisitedCount,
    entered,
    Boolean(prefersReduced)
  );
  const animatedMissions = useCountUp(
    missionsCheckedCount,
    entered,
    Boolean(prefersReduced)
  );
  const animatedXpPct = useCountUp(
    rankInfo.pct,
    entered,
    Boolean(prefersReduced),
    800
  );

  const achievements = useMemo(
    () => [
      {
        id: "explorer",
        title: "EXPLORER",
        hint: "Visit 4+ sections",
        unlocked: sectionsVisitedCount >= 4,
        icon: Compass,
        color: "#00f0ff",
      },
      {
        id: "mission-specialist",
        title: "MISSION SPECIALIST",
        hint: "Inspect Missions",
        unlocked: missionsCheckedCount >= 1,
        icon: Target,
        color: "#ffd54a",
      },
      {
        id: "full-clear",
        title: "FULL CLEAR 7/7",
        hint: `Visit all 7 sections (${sectionsVisitedCount}/7)`,
        unlocked: sectionsVisitedCount >= 7,
        icon: ShieldCheck,
        color: "#19f5b0",
      },
      {
        id: "speedrunner",
        title: "SPEEDRUNNER",
        hint: "Reach footer under 60s (3+ zones)",
        unlocked:
          sectionsVisitedCount >= 3 &&
          timeSpentSeconds > 0 &&
          timeSpentSeconds <= 60,
        icon: Zap,
        color: "#8b5cf6",
      },
      {
        id: "squad-leader",
        title: "SQUAD LEADER",
        hint: "Reach Squad Board or Squad Up",
        unlocked:
          visitedSections.includes("squad-up") ||
          visitedSections.includes("board"),
        icon: Flame,
        color: "#ff2e93",
      },
    ],
    [missionsCheckedCount, sectionsVisitedCount, timeSpentSeconds, visitedSections]
  );

  const backToLobby = useCallback(() => {
    playSfx("whoosh");
    scrollToTarget(0, { duration: 0.75 });
  }, [playSfx, scrollToTarget]);

  const handlePlayAgain = useCallback(() => {
    playSfx("tick");
    resetMatch();
  }, [playSfx, resetMatch]);

  const visibleAmbient = isMobile
    ? AMBIENT_PARTICLES.slice(0, 8)
    : AMBIENT_PARTICLES;

  const medalTitle =
    sectionsVisitedCount >= 4 ? "EXPLORER MEDAL" : "CHALLENGER MEDAL";

  const socialItems = useMemo(() => {
    const list = [];
    const isExternal = (url) =>
      typeof url === "string" && /^https?:\/\//i.test(url.trim());

    if (isExternal(siteData.links?.github)) {
      list.push({
        id: "github",
        label: "GitHub",
        href: siteData.links.github.trim(),
        external: true,
        icon: GitHubIcon,
      });
    }
    if (isExternal(siteData.links?.linkedin)) {
      list.push({
        id: "linkedin",
        label: "LinkedIn",
        href: siteData.links.linkedin.trim(),
        external: true,
        icon: LinkedInIcon,
      });
    }
    if (siteData.email) {
      list.push({
        id: "email",
        label: "Email",
        href: `mailto:${siteData.email}`,
        external: false,
        icon: Mail,
      });
    }
    return list;
  }, []);

  return (
    <footer
      ref={footerRef}
      onPointerMove={handleFooterMove}
      style={{ "--f-spot-x": "50%", "--f-spot-y": "50%" }}
      className={`zone-dark relative mt-auto overflow-hidden bg-[#03040a] pt-10 pb-8 text-[#eaf6ff] ${
        konamiActive && !prefersReduced ? "konami-rainbow-active" : ""
      }`}
    >
      {/* Top Neon Gradient Footer Divider Line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-[1.5px] w-full"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(0, 240, 255, 0.7) 25%, rgba(139, 92, 246, 0.75) 55%, rgba(255, 46, 147, 0.65) 80%, transparent 100%)",
        }}
      />

      {/* Soft Aurora Glow Drifting Behind Footer */}
      {!prefersReduced && (
        <div
          aria-hidden="true"
          className="victory-aurora-drift pointer-events-none absolute -top-12 left-1/2 h-[220px] w-[min(90vw,780px)] -translate-x-1/2 rounded-full blur-3xl"
          style={{
            background:
              "radial-gradient(ellipse at 30% 40%, rgba(0, 240, 255, 0.14), transparent 58%), radial-gradient(ellipse at 70% 60%, rgba(139, 92, 246, 0.16), transparent 60%)",
          }}
        />
      )}

      {/* Desktop Pointer Spotlight */}
      {!prefersReduced && isFineDesktop && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(480px circle at var(--f-spot-x, 50%) var(--f-spot-y, 50%), rgba(0, 240, 255, 0.08), transparent 72%)",
          }}
        />
      )}

      {/* 15 Subtle Ambient Particles Desktop / 8 Mobile */}
      {!prefersReduced && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {visibleAmbient.map((p) => (
            <span
              key={p.id}
              className="missions-particle-float absolute rounded-full"
              style={{
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${p.size}px`,
                backgroundColor: p.color,
                animationDuration: p.dur,
                animationDelay: p.delay,
              }}
            />
          ))}
        </div>
      )}

      {/* Konami Code Toast */}
      {konamiActive && (
        <div
          role="status"
          className="font-orbitron fixed top-24 left-1/2 z-50 -translate-x-1/2 border border-[#19f5b0] bg-[#05060f]/95 px-5 py-2 text-xs font-black tracking-[0.2em] text-[#19f5b0] uppercase shadow-[0_0_24px_rgba(25,245,176,0.5)]"
          style={{ clipPath: CHAMFER_BTN_CLIP }}
        >
          CHEAT ACTIVATED {"//"} RAINBOW OVERDRIVE (10S)
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        {/* ================================================================
            COMPACT 3-COLUMN FOOTER ROW (Brand + Results Strip + Controls)
           ================================================================ */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* COL 1 (~4 cols): Brand, Victory Header, Rank Grade Hex & Socials */}
          <div className="flex flex-col items-start lg:col-span-4">
            <div className="flex items-center gap-3.5">
              {/* Compact Glowing Rank Grade Hex */}
              <div
                className="relative flex h-12 w-12 shrink-0 items-center justify-center bg-gradient-to-br from-[#00f0ff] via-[#8b5cf6] to-[#ff2e93] p-[1.5px]"
                style={{ clipPath: HEX_CLIP }}
              >
                <div
                  className="flex h-full w-full flex-col items-center justify-center bg-[#05060f]"
                  style={{ clipPath: HEX_CLIP }}
                >
                  <span className="font-orbitron text-[7px] font-bold tracking-widest text-[#8a96b8]">
                    RANK
                  </span>
                  <span className="font-display text-lg leading-none font-black italic text-[#00f0ff]">
                    {rankInfo.grade}
                  </span>
                </div>
              </div>

              <div>
                <div className="font-orbitron mb-1 inline-flex items-center gap-1.5 text-[9px] font-bold tracking-[0.2em] text-[#00f0ff] uppercase">
                  <Trophy className="h-3 w-3 text-[#ffd54a]" aria-hidden="true" />
                  <span>MATCH RESULTS</span>
                </div>

                <motion.h2
                  initial={prefersReduced ? false : { scale: 1.18, opacity: 0 }}
                  animate={
                    entered || prefersReduced
                      ? { scale: 1, opacity: 1 }
                      : { scale: 1.18, opacity: 0 }
                  }
                  transition={{
                    duration: prefersReduced ? 0.1 : 0.35,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="font-display relative overflow-hidden bg-gradient-to-r from-[#ffffff] via-[#bae6fd] to-[#8b5cf6] bg-clip-text text-3xl leading-none font-black tracking-[0.08em] uppercase italic text-transparent"
                >
                  {siteData.brand}
                  <span className="text-[#00f0ff]">.</span>{" "}
                  <span className="text-xl text-[#00f0ff]/90">{VICTORY_TITLE}</span>
                </motion.h2>
              </div>
            </div>

            {/* Compact XP Bar + Medal */}
            <div className="mt-4 w-full max-w-xs">
              <div className="mb-1 flex items-center justify-between font-orbitron text-[9px] font-bold tracking-[0.16em] uppercase">
                <span className="text-[#00f0ff]">LEVEL 07 → 08</span>
                <span className="inline-flex items-center gap-1 text-[#cbd5f5]">
                  <Award className="h-3 w-3 text-[#00f0ff]" aria-hidden="true" />
                  {medalTitle} · {animatedXpPct}%
                </span>
              </div>
              <div className="h-1.5 w-full -skew-x-[16deg] overflow-hidden border border-[#00f0ff]/35 bg-[#070a18]">
                <div
                  className="h-full w-full origin-left bg-gradient-to-r from-[#00f0ff] via-[#8b5cf6] to-[#ff2e93] transition-transform duration-700 ease-out"
                  style={{
                    transform: `scaleX(${
                      entered || prefersReduced ? rankInfo.pct / 100 : 0
                    })`,
                  }}
                />
              </div>
            </div>

            {/* Hex Social Buttons */}
            <div className="mt-4 flex items-center gap-2.5">
              {socialItems.map((item) => {
                const IconComp = item.icon;
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noopener noreferrer" : undefined}
                    onClick={() => playSfx("tick")}
                    aria-label={item.label}
                    className="flex h-8 w-8 items-center justify-center bg-[#090d1f] text-[#00f0ff] ring-1 ring-[#00f0ff]/40 transition-all duration-150 hover:scale-105 hover:bg-[#00f0ff]/15 hover:shadow-[0_0_12px_rgba(0,240,255,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff]"
                    style={{ clipPath: HEX_CLIP }}
                  >
                    <IconComp className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* COL 2 (~5 cols): Footer Sitemap Links + Compact 2x2 Stats + Achievements Strip */}
          <div className="space-y-4 lg:col-span-5">
            {/* Compact Footer Navigation Strip */}
            <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-4 gap-y-1.5">
              {FOOTER_NAV.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    playSfx("tick");
                    scrollToTarget(`#${item.id}`);
                  }}
                  className="font-orbitron text-[10px] font-bold tracking-[0.14em] text-[#8a96b8] uppercase transition-colors hover:text-[#00f0ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff]"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            {/* Compact 2x2 Match Stats Row (Never Shows Awkward Zero Skills) */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="border border-white/10 bg-[#070a18]/90 px-3 py-2">
                <div className="flex items-center justify-between">
                  <span className="font-orbitron text-[8px] font-bold tracking-wider text-[#8a96b8] uppercase">
                    SECTIONS
                  </span>
                  <Compass className="h-3 w-3 text-[#00f0ff]" aria-hidden="true" />
                </div>
                <span className="font-display mt-0.5 block text-xl font-bold text-[#00f0ff] tabular-nums">
                  {animatedSections}/7
                </span>
              </div>

              {skillsCount > 0 ? (
                <div className="border border-white/10 bg-[#070a18]/90 px-3 py-2">
                  <div className="flex items-center justify-between">
                    <span className="font-orbitron text-[8px] font-bold tracking-wider text-[#8a96b8] uppercase">
                      SKILLS
                    </span>
                    <Layers className="h-3 w-3 text-[#8b5cf6]" aria-hidden="true" />
                  </div>
                  <span className="font-display mt-0.5 block text-xl font-bold text-[#eaf6ff] tabular-nums">
                    {skillsCount}
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    playSfx("tick");
                    scrollToTarget("#loot");
                  }}
                  title="Open Loot section to inspect skills"
                  className="group/lock flex cursor-pointer flex-col justify-between border border-dashed border-[#8b5cf6]/50 bg-[#070a18]/85 px-3 py-2 text-left transition-colors hover:border-[#00f0ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff]"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-orbitron text-[8px] font-bold tracking-wider text-[#c4b5fd] uppercase">
                      SKILLS: ??
                    </span>
                    <Lock className="h-3 w-3 shrink-0 text-[#8b5cf6]" aria-hidden="true" />
                  </div>
                  <span className="font-orbitron mt-1 block text-[9px] font-bold text-[#00f0ff] uppercase group-hover/lock:underline">
                    OPEN LOOT
                  </span>
                </button>
              )}

              {missionsCheckedCount > 0 ? (
                <div className="border border-white/10 bg-[#070a18]/90 px-3 py-2">
                  <div className="flex items-center justify-between">
                    <span className="font-orbitron text-[8px] font-bold tracking-wider text-[#8a96b8] uppercase">
                      MISSIONS
                    </span>
                    <Sparkles className="h-3 w-3 text-[#ffd54a]" aria-hidden="true" />
                  </div>
                  <span className="font-display mt-0.5 block text-xl font-bold text-[#00f0ff] tabular-nums">
                    {animatedMissions}
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    playSfx("tick");
                    scrollToTarget("#missions");
                  }}
                  className="group/mlock flex cursor-pointer flex-col justify-between border border-dashed border-[#8b5cf6]/50 bg-[#070a18]/85 px-3 py-2 text-left transition-colors hover:border-[#00f0ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff]"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-orbitron text-[8px] font-bold tracking-wider text-[#c4b5fd] uppercase">
                      MISSIONS: ??
                    </span>
                    <Lock className="h-3 w-3 shrink-0 text-[#8b5cf6]" aria-hidden="true" />
                  </div>
                  <span className="font-orbitron mt-1 block text-[9px] font-bold text-[#00f0ff] uppercase group-hover/mlock:underline">
                    INSPECT
                  </span>
                </button>
              )}

              <div className="border border-white/10 bg-[#070a18]/90 px-3 py-2">
                <div className="flex items-center justify-between">
                  <span className="font-orbitron text-[8px] font-bold tracking-wider text-[#8a96b8] uppercase">
                    TIME
                  </span>
                  <Clock className="h-3 w-3 text-[#19f5b0]" aria-hidden="true" />
                </div>
                <span className="font-display mt-0.5 block text-xl font-bold text-[#eaf6ff] tabular-nums">
                  {formattedTime}
                </span>
              </div>
            </div>

            {/* Compact Real-Tracked Achievements Icon Strip */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-orbitron mr-1 text-[9px] font-bold tracking-[0.16em] text-[#8a96b8] uppercase">
                BADGES:
              </span>
              {achievements.map((ach) => {
                const IconComp = ach.icon;
                const showTip = activeTooltip === ach.id;
                return (
                  <div
                    key={ach.id}
                    tabIndex={0}
                    onMouseEnter={() => setActiveTooltip(ach.id)}
                    onMouseLeave={() => setActiveTooltip(null)}
                    onFocus={() => setActiveTooltip(ach.id)}
                    onBlur={() => setActiveTooltip(null)}
                    aria-label={`${ach.title}: ${
                      ach.unlocked ? "Unlocked" : `Locked — ${ach.hint}`
                    }`}
                    className={`relative inline-flex items-center gap-1.5 border px-2 py-1 text-[9px] font-bold uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff] ${
                      ach.unlocked
                        ? "border-[#00f0ff]/45 bg-[#090f24] text-[#eaf6ff]"
                        : "border-white/10 bg-[#070a18]/75 text-[#687391] opacity-70"
                    }`}
                  >
                    <IconComp
                      className="h-3 w-3 shrink-0"
                      style={{ color: ach.unlocked ? ach.color : "#687391" }}
                      aria-hidden="true"
                    />
                    <span className="font-orbitron hidden sm:inline">
                      {ach.title}
                    </span>
                    {!ach.unlocked && (
                      <Lock className="h-2.5 w-2.5 text-[#687391]" aria-hidden="true" />
                    )}

                    {showTip && (
                      <div
                        role="tooltip"
                        className="font-rajdhani pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 -translate-x-1/2 whitespace-nowrap border border-[#00f0ff]/60 bg-[#05060f] px-2.5 py-1 text-xs font-semibold text-[#eaf6ff] shadow-lg"
                      >
                        {ach.title}: {ach.unlocked ? "Unlocked" : ach.hint}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* COL 3 (~3 cols): Compact Footer Game Action Controls */}
          <div className="flex flex-col gap-2.5 lg:col-span-3 lg:items-end">
            <button
              type="button"
              onClick={backToLobby}
              className="group/lobby font-orbitron inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-gradient-to-r from-[#00f0ff] via-[#38bdf8] to-[#8b5cf6] px-4 py-2.5 text-[11px] font-black tracking-[0.16em] text-[#05060f] uppercase transition-transform hover:brightness-110 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff] lg:w-52"
              style={{ clipPath: CHAMFER_BTN_CLIP }}
            >
              <ArrowUp
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover/lobby:-translate-y-0.5"
                aria-hidden="true"
              />
              <span>BACK TO LOBBY</span>
            </button>

            <div className="grid w-full grid-cols-2 gap-2 lg:w-52">
              <button
                type="button"
                onClick={handlePlayAgain}
                className="group/replay font-orbitron inline-flex cursor-pointer items-center justify-center gap-1.5 border border-white/25 bg-[#070a18] px-3 py-2 text-[10px] font-bold tracking-[0.12em] text-[#eaf6ff] uppercase transition-colors hover:border-[#00f0ff] hover:text-[#00f0ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff]"
                style={{ clipPath: CHAMFER_BTN_CLIP }}
              >
                <RotateCcw
                  className="h-3 w-3 transition-transform duration-300 group-hover/replay:-rotate-90"
                  aria-hidden="true"
                />
                <span>PLAY AGAIN</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playSfx("tick");
                  setTargetPracticeOpen(true);
                }}
                className="group/target font-orbitron inline-flex cursor-pointer items-center justify-center gap-1.5 border border-[#8b5cf6]/70 bg-[#8b5cf6]/15 px-2.5 py-2 text-[10px] font-bold tracking-[0.08em] whitespace-nowrap text-[#eaf6ff] uppercase transition-colors hover:border-[#00f0ff] hover:bg-[#8b5cf6]/28 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff]"
                style={{ clipPath: CHAMFER_BTN_CLIP }}
              >
                <Crosshair
                  className="h-3 w-3 shrink-0 text-[#00f0ff] transition-transform duration-200 group-hover/target:rotate-45"
                  aria-hidden="true"
                />
                <span>TARGET PRACTICE</span>
              </button>
            </div>
          </div>
        </div>

        {/* ================================================================
            BOTTOM COPYRIGHT / PRESS START BAR
           ================================================================ */}
        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-5 text-center sm:flex-row sm:text-left">
          <p className="font-mono text-[11px] text-[#8a96b8]">
            CREATED BY {siteData.name.toUpperCase()} {"//"} BUILT WITH NEXT.JS
          </p>

          <button
            type="button"
            onClick={handlePlayAgain}
            className="font-orbitron inline-flex cursor-pointer items-center gap-2 px-2 py-0.5 text-[10px] font-bold tracking-[0.2em] text-[#cbd5f5] uppercase transition-colors hover:text-[#00f0ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff]"
          >
            <span>PRESS START TO PLAY AGAIN</span>
            <span
              aria-hidden="true"
              className={`inline-block h-3 w-1.5 bg-[#00f0ff] ${
                !prefersReduced ? "animate-pulse" : ""
              }`}
            />
          </button>

          <p className="font-mono text-[11px] text-[#8a96b8]">
            (c) 2026 Shubham. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
