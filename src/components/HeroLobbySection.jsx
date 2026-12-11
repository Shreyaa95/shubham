"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { FileText } from "lucide-react";
import { siteData } from "@/data";
import { useGame } from "@/components/GameContext";
import { CartoonGamerAvatar } from "@/components/CartoonGamerAvatar";
import { HeroKillFeed } from "@/components/HeroKillFeed";
import { SectionBackground } from "@/components/SectionBackground";

const INFO_CHIPS = [
  "B.TECH CSD / SVIET 2024–28",
  "PYTHON + ML",
  "MAIN QUEST / MACHINE LEARNING",
];

const DECODE_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ01#$_";

function TypingRoleLoop({ roles, reducedMotion }) {
  const [roleIdx, setRoleIdx] = useState(0);
  const [charCount, setCharCount] = useState(roles[0]?.length || 0);
  const [deleting, setDeleting] = useState(false);

  const currentRole = roles[roleIdx % roles.length] || "";

  useEffect(() => {
    if (reducedMotion || roles.length === 0) return;

    let delay = deleting ? 42 : 78;
    if (!deleting && charCount === currentRole.length) {
      delay = 1400;
    } else if (deleting && charCount === 0) {
      delay = 220;
    }

    const timer = setTimeout(() => {
      if (!deleting && charCount < currentRole.length) {
        setCharCount((c) => c + 1);
      } else if (!deleting && charCount === currentRole.length) {
        setDeleting(true);
      } else if (deleting && charCount > 0) {
        setCharCount((c) => c - 1);
      } else {
        setDeleting(false);
        setRoleIdx((i) => (i + 1) % roles.length);
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [charCount, currentRole, deleting, reducedMotion, roles.length]);

  const shown = reducedMotion ? roles[0] : currentRole.slice(0, charCount);

  return (
    <div className="mt-3.5 flex min-h-[2.4rem] items-center justify-center gap-2 font-mono text-xl font-bold tracking-[0.12em] uppercase sm:text-2xl min-[1100px]:text-[28px] min-[1600px]:text-[30px] lg:justify-start">
      <span aria-hidden="true" className="text-[#ff2e88]">
        &gt;
      </span>
      <span className="font-display text-[#19f0ff]">{shown}</span>
      {!reducedMotion && (
        <span
          aria-hidden="true"
          className="inline-block h-[1.15em] w-2.5 animate-pulse bg-[#19f0ff] shadow-[0_0_8px_#19f0ff]"
        />
      )}
    </div>
  );
}

function DecodedHeroName({ text, trigger, reducedMotion }) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (reducedMotion || trigger === 0) return;

    let frame = 0;
    const totalFrames = text.length * 3;
    const interval = setInterval(() => {
      frame += 1;
      const locked = Math.floor((frame / totalFrames) * text.length);

      const next = text
        .split("")
        .map((char, i) => {
          if (i < locked) return text[i];
          return DECODE_GLYPHS[
            Math.floor(Math.random() * DECODE_GLYPHS.length)
          ];
        })
        .join("");

      setDisplay(next);

      if (frame >= totalFrames) {
        clearInterval(interval);
        setDisplay(text);
      }
    }, 32);

    return () => clearInterval(interval);
  }, [reducedMotion, text, trigger]);

  const shown = reducedMotion ? text : display;

  return (
    <span className="relative inline-block">
      <span className="invisible" aria-hidden="true">
        {text}
      </span>
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#ffffff] via-[#cceeff] to-[#7a3cff] bg-clip-text text-transparent drop-shadow-[0_0_26px_rgba(122,60,255,0.45)]"
      >
        {shown}
      </span>
      <span className="sr-only">{text}</span>
    </span>
  );
}

export function HeroLobbySection({
  hasCustomAvatar = false,
  customHeroCutout = "",
}) {
  const prefersReduced = useReducedMotion();
  const {
    deployed,
    playSfx,
    scrollToTarget,
    triggerAirstrike,
    heroSlotRef,
    setResumeOpen,
  } = useGame();
  const sectionRef = useRef(null);

  const [glitching, setGlitching] = useState(false);
  const [decodeTrigger, setDecodeTrigger] = useState(0);
  const [isFinePointer, setIsFinePointer] = useState(false);
  const [activeTagTooltip, setActiveTagTooltip] = useState(null);

  const clickCountRef = useRef(0);
  const clickTimerRef = useRef(null);
  const initialDecodeFiredRef = useRef(false);

  const shouldAnimateIn = Boolean(deployed || prefersReduced);

  const tags = siteData.hero.floatingTags || [
    { label: "PYTHON", tooltip: "Core language for ML scripts & data workflows" },
    { label: "MACHINE LEARNING", tooltip: "Supervised & unsupervised predictive models" },
    { label: "DATA", tooltip: "Cleaning, preprocessing & visual analysis" },
  ];

  // Disable pointer tilt, magnetic pull, and spotlight cleanly on touch devices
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

  // Trigger initial name decode once Hero reveals
  useEffect(() => {
    if (!deployed || prefersReduced || initialDecodeFiredRef.current) return;
    initialDecodeFiredRef.current = true;
    const t = setTimeout(() => {
      setDecodeTrigger((n) => n + 1);
    }, 150);
    return () => clearTimeout(t);
  }, [deployed, prefersReduced]);

  // Quick RGB-split glitch flicker every ~4 seconds
  useEffect(() => {
    if (prefersReduced) return;
    const interval = setInterval(() => {
      setGlitching(true);
      setTimeout(() => setGlitching(false), 200);
    }, 4000);
    return () => clearInterval(interval);
  }, [prefersReduced]);

  const interactivePointerEnabled = !prefersReduced && isFinePointer;

  const handleMouseMove = (e) => {
    if (!interactivePointerEnabled || !sectionRef.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;
    const px = (relX / rect.width - 0.5) * 2;
    const py = (relY / rect.height - 0.5) * 2;
    const mx = (relX / rect.width) * 100;
    const my = (relY / rect.height) * 100;

    sectionRef.current.style.setProperty("--px", px.toFixed(3));
    sectionRef.current.style.setProperty("--py", py.toFixed(3));
    sectionRef.current.style.setProperty("--cx", `${relX.toFixed(1)}px`);
    sectionRef.current.style.setProperty("--cy", `${relY.toFixed(1)}px`);
    sectionRef.current.style.setProperty("--mx", `${mx.toFixed(1)}%`);
    sectionRef.current.style.setProperty("--my", `${my.toFixed(1)}%`);
  };

  const handleMouseLeave = () => {
    if (!sectionRef.current) return;
    sectionRef.current.style.setProperty("--px", "0");
    sectionRef.current.style.setProperty("--py", "0");
    sectionRef.current.style.setProperty("--cx", "-500px");
    sectionRef.current.style.setProperty("--cy", "-500px");
    sectionRef.current.style.setProperty("--mx", "50%");
    sectionRef.current.style.setProperty("--my", "50%");
  };

  const handleMagneticMove = useCallback(
    (e) => {
      if (!interactivePointerEnabled) return;
      const el = e.currentTarget;
      const rect = el.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      el.style.transform = `translate3d(${(dx * 0.18).toFixed(1)}px, ${(dy * 0.22).toFixed(1)}px, 0)`;
    },
    [interactivePointerEnabled]
  );

  const handleMagneticLeave = useCallback((e) => {
    e.currentTarget.style.transform = "translate3d(0, 0, 0)";
  }, []);

  const handleTitleClick = () => {
    clickCountRef.current += 1;
    clearTimeout(clickTimerRef.current);
    clickTimerRef.current = setTimeout(() => {
      clickCountRef.current = 0;
    }, 850);
    if (clickCountRef.current >= 3) {
      clickCountRef.current = 0;
      triggerAirstrike();
    }
  };

  const staggerMotion = (index) => {
    if (prefersReduced) {
      return {
        initial: { opacity: 1, y: 0, filter: "blur(0px)" },
        animate: { opacity: 1, y: 0, filter: "blur(0px)" },
      };
    }
    return {
      initial: { opacity: 0, y: 24, filter: "blur(8px)" },
      animate: shouldAnimateIn
        ? { opacity: 1, y: 0, filter: "blur(0px)" }
        : { opacity: 0, y: 24, filter: "blur(8px)" },
      transition: {
        duration: 0.8,
        delay: 0.1 + index * 0.1,
        ease: [0.22, 1, 0.36, 1],
      },
    };
  };

  return (
    <section
      id="lobby"
      ref={sectionRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="section-rhythm relative flex flex-col justify-center overflow-hidden bg-transparent !pt-[104px] text-[#eaf6ff] md:!pt-[120px]"
      style={{
        "--px": "0",
        "--py": "0",
        "--cx": "-500px",
        "--cy": "-500px",
        "--mx": "50%",
        "--my": "50%",
        "--hero-fade": "0",
      }}
    >
      {/* Top-Right One-Time Kill-Feed HUD */}
      <HeroKillFeed />

      {/* Shared Per-Section Outlined Word, Diagonal Streaks & Code Glyphs */}
      <SectionBackground
        word={siteData.brand}
        variant="hero"
        interactiveParallax={true}
      />

      {/* Soft Character Backdrop Glow (fades out as scroll progress rises) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[18%] right-[4%] h-[560px] w-[560px] rounded-full blur-3xl"
        style={{
          opacity: prefersReduced ? 1 : "calc(1 - var(--hero-fade, 0))",
          background:
            "radial-gradient(circle, rgba(122, 60, 255, 0.24) 0%, rgba(25, 240, 255, 0.08) 48%, transparent 74%)",
        }}
      />

      {/* Main Two-Column Content (extra left padding at >=1100px keeps >=64px clear of SocialRail) */}
      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-8 px-6 min-[1100px]:pl-[112px] min-[1100px]:pr-8 min-[1440px]:pl-[96px] lg:grid-cols-12 lg:gap-6">
        {/* LEFT COLUMN */}
        <div className="order-2 flex flex-col items-center text-center lg:order-1 lg:col-span-6 lg:items-start lg:text-left">
          {/* 1. Angular Tag */}
          <motion.div
            {...staggerMotion(0)}
            className="clip-tactical-sm inline-flex items-center gap-2.5 border border-[#19f0ff]/45 bg-[#090d26]/90 px-3.5 py-1.5 backdrop-blur-md"
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#19f0ff] shadow-[0_0_8px_#19f0ff]" />
            <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#19f0ff] sm:text-[12px]">
              SERVER ONLINE {"//"} DROP ZONE: PORTFOLIO
            </span>
          </motion.div>

          {/* 2 & 3. HI, I'M + Huge Skewed Decode + 4s Glitch SHUBHAM */}
          <motion.div {...staggerMotion(1)} className="mt-4">
            <p className="text-[13px] font-bold tracking-[0.34em] uppercase text-[#8a96b8] sm:text-[14px]">
              HI, I&apos;M
            </p>

            <button
              type="button"
              onClick={handleTitleClick}
              onMouseEnter={() => {
                if (!prefersReduced) {
                  setDecodeTrigger((n) => n + 1);
                }
              }}
              className="relative mt-1 inline-block cursor-pointer text-center focus-visible:ring-2 focus-visible:ring-[#19f0ff] focus-visible:outline-none lg:text-left"
              aria-label="Shubham — hover to replay decode, click 3 times for shockwave easter egg"
            >
              <h1 className="font-display relative -skew-x-[8deg] text-[clamp(54px,6.2vw,76px)] leading-[0.88] font-bold tracking-[0.04em] whitespace-nowrap uppercase min-[1100px]:text-[clamp(84px,6.3vw,92px)] min-[1600px]:text-[clamp(96px,5.3vw,104px)]">
                <DecodedHeroName
                  text={siteData.brand}
                  trigger={decodeTrigger}
                  reducedMotion={prefersReduced}
                />

                {!prefersReduced && glitching && (
                  <>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 -translate-x-2 text-[#ff2e88]"
                      style={{ clipPath: "inset(12% 0 48% 0)" }}
                    >
                      {siteData.brand}
                    </span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 translate-x-2 text-[#19f0ff]"
                      style={{ clipPath: "inset(54% 0 10% 0)" }}
                    >
                      {siteData.brand}
                    </span>
                  </>
                )}
              </h1>
            </button>
          </motion.div>

          {/* 4. Typing Role Line */}
          <motion.div {...staggerMotion(2)} className="w-full">
            <TypingRoleLoop
              roles={siteData.hero.roles}
              reducedMotion={prefersReduced}
            />
          </motion.div>

          {/* 5. Subtitle */}
          <motion.p
            {...staggerMotion(3)}
            className="mt-3.5 max-w-[520px] text-[15px] leading-[1.6] font-medium text-[#8a96b8] sm:text-[17px]"
          >
            {siteData.hero.subtitle}
          </motion.p>

          {/* 6. Buttons (Magnetic pull on desktop fine-pointer + shine/glitch) */}
          <motion.div
            {...staggerMotion(4)}
            className="mt-6 flex flex-wrap items-center justify-center gap-4 lg:justify-start"
          >
            <a
              href="#missions"
              onMouseMove={handleMagneticMove}
              onMouseLeave={handleMagneticLeave}
              onClick={(e) => {
                e.preventDefault();
                playSfx("tick");
                scrollToTarget("#missions");
              }}
              className="hud-parallelogram-cta relative inline-flex cursor-pointer items-center justify-center overflow-hidden bg-gradient-to-r from-[#ff2e88] to-[#7a3cff] px-6 py-3 text-[13px] font-bold tracking-[0.18em] uppercase text-[#ffffff] shadow-[0_0_26px_rgba(255,46,136,0.45)] transition-[transform,filter] duration-150 hover:scale-[1.03] hover:brightness-110 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-[#19f0ff] focus-visible:outline-none sm:text-[14px]"
            >
              {!prefersReduced && (
                <span
                  aria-hidden="true"
                  className="hud-cta-shine pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                />
              )}
              <span className="relative z-10">{siteData.hero.primaryCta}</span>
            </a>

            <button
              type="button"
              onMouseMove={handleMagneticMove}
              onMouseLeave={handleMagneticLeave}
              onClick={() => {
                playSfx("pickup");
                setResumeOpen(true);
              }}
              className="clip-tactical-sm hero-btn-glitch inline-flex cursor-pointer items-center gap-2 border border-[#19f0ff] bg-[#05060f]/75 px-5 py-3 text-[13px] font-bold tracking-[0.16em] uppercase text-[#19f0ff] transition-all duration-150 hover:bg-[#19f0ff] hover:text-[#05060f] hover:shadow-[0_0_24px_rgba(25,240,255,0.6)] focus-visible:ring-2 focus-visible:ring-[#19f0ff] focus-visible:outline-none sm:text-[14px]"
            >
              <FileText className="h-4 w-4" />
              <span>{siteData.hero.resumeCta}</span>
            </button>
          </motion.div>

          {/* 7. Three Angular Info Chips */}
          <motion.div
            {...staggerMotion(5)}
            className="mt-6 flex flex-wrap items-center justify-center gap-2.5 lg:justify-start"
          >
            {INFO_CHIPS.map((chip) => (
              <span
                key={chip}
                className="clip-tactical-sm border border-[#7a3cff]/40 bg-[rgba(15,19,46,0.85)] px-3 py-1.5 text-[11px] font-semibold tracking-wider uppercase text-[#eaf6ff] sm:text-[12px]"
              >
                {chip}
              </span>
            ))}
          </motion.div>
        </div>

        {/* RIGHT COLUMN: Character Stage (Avatar + Tilted Dashed Hexagon Platform + Hover Chips) */}
        <div className="order-1 flex justify-center lg:order-2 lg:col-span-6">
          <div className="relative mx-auto flex aspect-square w-full max-w-[340px] items-center justify-center lg:max-w-[540px]">
            {/* Tilted Glowing Hexagon Platform Behind & Beside Character (fades with flight) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-[-6%] bottom-[6%] z-[4] flex h-[240px] w-[240px] items-center justify-center sm:h-[340px] sm:w-[340px]"
              style={{
                opacity: prefersReduced ? 1 : "calc(1 - var(--hero-fade, 0))",
                translate: interactivePointerEnabled
                  ? "calc(var(--px) * 10px) calc(var(--py) * 6px)"
                  : "none",
                transition: interactivePointerEnabled
                  ? "translate 0.18s ease-out"
                  : "none",
                transform: "perspective(650px) rotateX(62deg)",
              }}
            >
              {/* Soft Pulsing Energy Glow Behind Platform/Avatar */}
              <div
                className={`absolute inset-4 rounded-full blur-2xl ${
                  prefersReduced ? "opacity-75" : "hero-avatar-glow-pulse"
                }`}
                style={{
                  background:
                    "radial-gradient(circle, rgba(25, 240, 255, 0.36) 0%, rgba(122, 60, 255, 0.45) 48%, transparent 74%)",
                }}
              />

              {/* Outer Cyan Dashed Hexagon (Clockwise 30s) */}
              <svg
                viewBox="0 0 240 240"
                className={`absolute inset-0 h-full w-full ${
                  prefersReduced ? "" : "hero-hex-cw"
                }`}
              >
                <polygon
                  points="120,10 215,65 215,175 120,230 25,175 25,65"
                  fill="rgba(25, 240, 255, 0.04)"
                  stroke="#19f0ff"
                  strokeWidth="2"
                  strokeDasharray="10 7"
                />
              </svg>

              {/* Inner Pink Dotted Hexagon (Counter-Clockwise 20s) */}
              <svg
                viewBox="0 0 240 240"
                className={`absolute inset-0 m-auto h-[72%] w-[72%] ${
                  prefersReduced ? "" : "hero-hex-ccw"
                }`}
              >
                <polygon
                  points="120,14 212,67 212,173 120,226 28,173 28,67"
                  fill="rgba(255, 46, 136, 0.05)"
                  stroke="#ff2e88"
                  strokeWidth="2"
                  strokeDasharray="3 6"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            {/* Square Avatar Slot for Shared Scroll-Linked Portal Avatar */}
            <div className="pointer-events-none relative z-10 mb-[7%] flex aspect-square w-[84%] items-end justify-center self-end">
              {/* Soft Pulsing Aura Ring Directly Behind Character Torso (fades with flight) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[12%] -z-10"
                style={{
                  opacity: prefersReduced ? 1 : "calc(1 - var(--hero-fade, 0))",
                }}
              >
                <div
                  className={`h-full w-full rounded-full blur-3xl ${
                    prefersReduced ? "opacity-65" : "hero-avatar-glow-pulse"
                  }`}
                  style={{
                    background:
                      "radial-gradient(circle, rgba(25, 240, 255, 0.28) 0%, rgba(122, 60, 255, 0.32) 48%, transparent 72%)",
                  }}
                />
              </div>

              {/* Empty Slot Target (ref: heroSlotRef); renders static fallback only in reduced-motion */}
              <div
                ref={heroSlotRef}
                className="relative h-full w-full overflow-hidden"
              >
                {prefersReduced && (
                  <CartoonGamerAvatar
                    variant="character"
                    hasCustomAvatar={hasCustomAvatar}
                    customSrc={customHeroCutout}
                    sizes="(max-width: 1024px) 340px, 520px"
                    preload={true}
                    className="h-full w-full object-contain object-bottom"
                  />
                )}

                {/* Holographic Foil Shine Moving With Cursor (Desktop Fine Pointer) */}
                {interactivePointerEnabled && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20 mix-blend-color-dodge opacity-40"
                    style={{
                      opacity: "calc((1 - var(--hero-fade, 0)) * 0.45)",
                      background:
                        "radial-gradient(240px circle at var(--mx, 50%) var(--my, 50%), rgba(25, 240, 255, 0.34), rgba(122, 60, 255, 0.22) 38%, rgba(255, 46, 136, 0.16) 62%, transparent 78%)",
                    }}
                  />
                )}

                {/* One-Time Downward Scan Beam on Load */}
                {!prefersReduced && shouldAnimateIn && (
                  <div
                    aria-hidden="true"
                    className="hero-scan-beam pointer-events-none absolute top-0 right-[8%] left-[8%] z-20 h-[2px] bg-gradient-to-r from-transparent via-[#19f0ff] to-transparent shadow-[0_0_16px_#19f0ff]"
                  />
                )}
              </div>
            </div>

            {/* Chip 1: PYTHON (Cyan outline, fades out on scroll flight) */}
            <div
              className={`group/tag absolute top-[8%] left-2 sm:left-[2%] ${
                activeTagTooltip === "PYTHON" ? "z-30" : "z-20"
              }`}
              style={{
                opacity: prefersReduced ? 1 : "calc(1 - var(--hero-fade, 0))",
                translate: interactivePointerEnabled
                  ? "calc(var(--px) * 32px) calc(var(--py) * 24px)"
                  : "none",
                transition: interactivePointerEnabled
                  ? "translate 0.14s ease-out"
                  : "none",
              }}
            >
              <motion.button
                type="button"
                onMouseEnter={() => setActiveTagTooltip("PYTHON")}
                onMouseLeave={() => setActiveTagTooltip(null)}
                onFocus={() => setActiveTagTooltip("PYTHON")}
                onBlur={() => setActiveTagTooltip(null)}
                animate={prefersReduced ? undefined : { y: [-6, 6, -6] }}
                transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
                className="clip-tactical-sm cursor-default border border-[#19f0ff] bg-[#05060f]/90 px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] uppercase text-[#19f0ff] shadow-[0_0_18px_rgba(25,240,255,0.4)] backdrop-blur-md transition-all hover:scale-105 hover:shadow-[0_0_26px_rgba(25,240,255,0.75)] focus-visible:ring-2 focus-visible:ring-[#19f0ff] focus-visible:outline-none sm:px-3.5 sm:text-[11px]"
              >
                {tags[0].label}
              </motion.button>
              {activeTagTooltip === "PYTHON" && (
                <div
                  role="tooltip"
                  className="pointer-events-none absolute top-full left-0 z-30 mt-2 w-48 border border-[#19f0ff]/60 bg-[#05060f]/95 px-2.5 py-1.5 text-[10px] font-medium tracking-normal normal-case text-[#eaf6ff] shadow-[0_10px_24px_rgba(5,6,15,0.9)] backdrop-blur-md"
                >
                  {tags[0].tooltip}
                </div>
              )}
            </div>

            {/* Chip 2: MACHINE LEARNING (Pink outline, fades out on scroll flight) */}
            <div
              className={`group/tag absolute top-[22%] right-2 sm:right-[1%] ${
                activeTagTooltip === "MACHINE LEARNING" ? "z-30" : "z-20"
              }`}
              style={{
                opacity: prefersReduced ? 1 : "calc(1 - var(--hero-fade, 0))",
                translate: interactivePointerEnabled
                  ? "calc(var(--px) * 38px) calc(var(--py) * 28px)"
                  : "none",
                transition: interactivePointerEnabled
                  ? "translate 0.14s ease-out"
                  : "none",
              }}
            >
              <motion.button
                type="button"
                onMouseEnter={() => setActiveTagTooltip("MACHINE LEARNING")}
                onMouseLeave={() => setActiveTagTooltip(null)}
                onFocus={() => setActiveTagTooltip("MACHINE LEARNING")}
                onBlur={() => setActiveTagTooltip(null)}
                animate={prefersReduced ? undefined : { y: [7, -7, 7] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
                className="clip-tactical-sm cursor-default border border-[#ff2e88] bg-[#05060f]/90 px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] uppercase text-[#ff2e88] shadow-[0_0_18px_rgba(255,46,136,0.4)] backdrop-blur-md transition-all hover:scale-105 hover:shadow-[0_0_26px_rgba(255,46,136,0.75)] focus-visible:ring-2 focus-visible:ring-[#19f0ff] focus-visible:outline-none sm:px-3.5 sm:text-[11px]"
              >
                {tags[1].label}
              </motion.button>
              {activeTagTooltip === "MACHINE LEARNING" && (
                <div
                  role="tooltip"
                  className="pointer-events-none absolute top-full right-0 z-30 mt-2 w-48 border border-[#ff2e88]/60 bg-[#05060f]/95 px-2.5 py-1.5 text-[10px] font-medium tracking-normal normal-case text-[#eaf6ff] shadow-[0_10px_24px_rgba(5,6,15,0.9)] backdrop-blur-md"
                >
                  {tags[1].tooltip}
                </div>
              )}
            </div>

            {/* Chip 3: DATA (Violet outline, fades out on scroll flight) */}
            <div
              className={`group/tag absolute bottom-[16%] left-2 sm:left-[2%] ${
                activeTagTooltip === "DATA" ? "z-30" : "z-20"
              }`}
              style={{
                opacity: prefersReduced ? 1 : "calc(1 - var(--hero-fade, 0))",
                translate: interactivePointerEnabled
                  ? "calc(var(--px) * 28px) calc(var(--py) * 22px)"
                  : "none",
                transition: interactivePointerEnabled
                  ? "translate 0.14s ease-out"
                  : "none",
              }}
            >
              <motion.button
                type="button"
                onMouseEnter={() => setActiveTagTooltip("DATA")}
                onMouseLeave={() => setActiveTagTooltip(null)}
                onFocus={() => setActiveTagTooltip("DATA")}
                onBlur={() => setActiveTagTooltip(null)}
                animate={prefersReduced ? undefined : { y: [-5, 7, -5] }}
                transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut" }}
                className="clip-tactical-sm cursor-default border border-[#7a3cff] bg-[#05060f]/90 px-3 py-1.5 text-[10px] font-bold tracking-[0.18em] uppercase text-[#eaf6ff] shadow-[0_0_18px_rgba(122,60,255,0.45)] backdrop-blur-md transition-all hover:scale-105 hover:shadow-[0_0_26px_rgba(122,60,255,0.85)] focus-visible:ring-2 focus-visible:ring-[#19f0ff] focus-visible:outline-none sm:px-3.5 sm:text-[11px]"
              >
                {tags[2].label}
              </motion.button>
              {activeTagTooltip === "DATA" && (
                <div
                  role="tooltip"
                  className="pointer-events-none absolute top-full left-0 z-30 mt-2 w-48 border border-[#7a3cff]/65 bg-[#05060f]/95 px-2.5 py-1.5 text-[10px] font-medium tracking-normal normal-case text-[#eaf6ff] shadow-[0_10px_24px_rgba(5,6,15,0.9)] backdrop-blur-md"
                >
                  {tags[2].tooltip}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
