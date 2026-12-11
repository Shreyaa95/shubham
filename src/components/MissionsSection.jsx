"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  Globe,
  Lock,
  ShieldAlert,
  Sparkles,
  Trophy,
  UserCheck,
} from "lucide-react";
import { siteData } from "@/data";
import { mapFallbackMissions } from "@/lib/missionsData";
import { ClipRevealHeading, ScrambleText } from "@/components/TacticalPrimitives";
import { GitHubIcon } from "@/components/SocialIcons";
import { useGame } from "@/components/GameContext";

gsap.registerPlugin(ScrollTrigger);

const DECODE_GLYPHS = ["#", "@", "$", "%", "0", "1", "X", "/", "?"];

const CHAMFER_CARD_CLIP =
  "polygon(16px 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%, 0 16px)";
const CHAMFER_BTN_CLIP =
  "polygon(9px 0, 100% 0, calc(100% - 9px) 100%, 0 100%)";

const RARITY_BY_INDEX = [
  {
    name: "LEGENDARY",
    border: "rgba(255, 213, 74, 0.78)",
    bg: "rgba(255, 213, 74, 0.12)",
    text: "#ffd54a",
    isLegendary: true,
  },
  {
    name: "EPIC",
    border: "rgba(139, 92, 246, 0.75)",
    bg: "rgba(139, 92, 246, 0.14)",
    text: "#c4b5fd",
    isLegendary: false,
  },
  {
    name: "RARE",
    border: "rgba(0, 240, 255, 0.7)",
    bg: "rgba(0, 240, 255, 0.1)",
    text: "#00f0ff",
    isLegendary: false,
  },
];

// Deterministic minimal ambient particles (max 6)
const AMBIENT_PARTICLES = [
  { top: "18%", left: "12%", dur: "7.2s", delay: "0s", color: "#00f0ff" },
  { top: "32%", left: "84%", dur: "8.4s", delay: "1.1s", color: "#8b5cf6" },
  { top: "58%", left: "22%", dur: "6.8s", delay: "2.3s", color: "#00f0ff" },
  { top: "74%", left: "78%", dur: "9.1s", delay: "0.7s", color: "#ff2e93" },
  { top: "24%", left: "54%", dur: "7.9s", delay: "1.8s", color: "#8b5cf6" },
  { top: "82%", left: "40%", dur: "8.6s", delay: "2.9s", color: "#00f0ff" },
];

function DecodingClassifiedText({ text, trigger, disabled = false }) {
  const [output, setOutput] = useState(text);

  useEffect(() => {
    if (disabled || !trigger) return undefined;
    const duration = 520;
    const start = performance.now();
    let rafId = 0;
    let lastSwap = 0;

    const tick = (now) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      if (progress >= 1) {
        setOutput(text);
        return;
      }

      if (now - lastSwap >= 34) {
        lastSwap = now;
        const settled = Math.floor(progress * text.length);
        let next = "";
        for (let i = 0; i < text.length; i += 1) {
          const ch = text[i];
          if (ch === " " || ch === "/" || ch === ".") {
            next += ch;
          } else if (i < settled) {
            next += ch;
          } else {
            next += DECODE_GLYPHS[(i + Math.floor(elapsed / 38)) % DECODE_GLYPHS.length];
          }
        }
        setOutput(next);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [disabled, text, trigger]);

  return <span>{disabled ? text : output}</span>;
}

export function MissionsSection() {
  const prefersReduced = useReducedMotion();
  const { playSfx, checkMission, getZoneClass, isSectionDark } = useGame();

  const sectionRef = useRef(null);
  const bgWordRef = useRef(null);
  const previewStageRef = useRef(null);

  const [projects, setProjects] = useState(() => mapFallbackMissions());
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [switchTick, setSwitchTick] = useState(0);
  const [entered, setEntered] = useState(false);
  const [xpFloated, setXpFloated] = useState(false);
  const [isFinePointer, setIsFinePointer] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true);
  const [imgLoadedUrl, setImgLoadedUrl] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/missions", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!active || !Array.isArray(data?.missions) || data.missions.length === 0) {
          return;
        }
        setProjects(data.missions);
        setSelectedIndex(0);
      })
      .catch(() => {
        // Keep fallback missions gracefully on network failure
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedMission = projects[selectedIndex] || projects[0] || siteData.projects[0];
  const dark = isSectionDark("missions");

  useEffect(() => {
    const mqPointer = window.matchMedia("(pointer: fine)");
    const mqDesktop = window.matchMedia("(min-width: 768px)");
    const sync = () => {
      setIsFinePointer(mqPointer.matches);
      setIsDesktop(mqDesktop.matches);
    };
    const t = setTimeout(sync, 0);
    mqPointer.addEventListener?.("change", sync);
    mqDesktop.addEventListener?.("change", sync);
    return () => {
      clearTimeout(t);
      mqPointer.removeEventListener?.("change", sync);
      mqDesktop.removeEventListener?.("change", sync);
    };
  }, []);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setEntered(true);
          setXpFloated(true);
          if (projects[0]?.id) {
            checkMission(projects[0].id);
          }
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [checkMission, projects]);

  useEffect(() => {
    if (prefersReduced || !bgWordRef.current) return;
    const ctx = gsap.context(() => {
      gsap.to(bgWordRef.current, {
        yPercent: -20,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [prefersReduced]);

  const handleSelectSlot = useCallback(
    (idx) => {
      if (idx === selectedIndex || idx < 0 || idx >= projects.length) return;
      playSfx("tick");
      setSelectedIndex(idx);
      setSwitchTick((n) => n + 1);
      if (projects[idx]?.id) {
        checkMission(projects[idx].id);
      }
    },
    [checkMission, playSfx, projects, selectedIndex]
  );

  const handleSlotKeyDown = useCallback(
    (e, idx) => {
      let next = -1;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        next = (idx + 1) % projects.length;
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        next = (idx - 1 + projects.length) % projects.length;
      } else if (e.key === "Home") {
        next = 0;
      } else if (e.key === "End") {
        next = projects.length - 1;
      }
      if (next >= 0) {
        e.preventDefault();
        handleSelectSlot(next);
        const targetBtn = sectionRef.current?.querySelector(
          `[data-mission-slot="${next}"]`
        );
        targetBtn?.focus();
      }
    },
    [handleSelectSlot, projects.length]
  );

  const handleSectionMove = useCallback(
    (e) => {
      if (prefersReduced || !isFinePointer || !sectionRef.current) return;
      const rect = sectionRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const xPct = (((e.clientX - rect.left) / rect.width) * 100).toFixed(1);
      const yPct = (((e.clientY - rect.top) / rect.height) * 100).toFixed(1);
      sectionRef.current.style.setProperty("--spot-x", `${xPct}%`);
      sectionRef.current.style.setProperty("--spot-y", `${yPct}%`);
    },
    [isFinePointer, prefersReduced]
  );

  const handlePreviewMove = useCallback(
    (e) => {
      if (prefersReduced || !isFinePointer || !isDesktop || !previewStageRef.current) {
        return;
      }
      const rect = previewStageRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      // Max 8 deg cursor tilt + subtle parallax offset for phone overlay
      const rx = ((0.5 - py) * 16).toFixed(2);
      const ry = ((px - 0.5) * 16).toFixed(2);
      const phoneX = ((0.5 - px) * 14).toFixed(1);
      const phoneY = ((0.5 - py) * 10).toFixed(1);
      previewStageRef.current.style.setProperty("--rx", `${rx}deg`);
      previewStageRef.current.style.setProperty("--ry", `${ry}deg`);
      previewStageRef.current.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      previewStageRef.current.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
      previewStageRef.current.style.setProperty("--ph-x", `${phoneX}px`);
      previewStageRef.current.style.setProperty("--ph-y", `${phoneY}px`);
    },
    [isDesktop, isFinePointer, prefersReduced]
  );

  const handlePreviewLeave = useCallback(() => {
    if (!previewStageRef.current) return;
    previewStageRef.current.style.setProperty("--rx", "0deg");
    previewStageRef.current.style.setProperty("--ry", "0deg");
    previewStageRef.current.style.setProperty("--mx", "50%");
    previewStageRef.current.style.setProperty("--my", "50%");
    previewStageRef.current.style.setProperty("--ph-x", "0px");
    previewStageRef.current.style.setProperty("--ph-y", "0px");
  }, []);

  if (!selectedMission) return null;

  const liveHref =
    selectedMission.liveUrl || "https://nyayatech-frontend.vercel.app/";
  const liveHost = (() => {
    try {
      return new URL(liveHref).hostname;
    } catch {
      return "live-deployment";
    }
  })();
  const previewSrc =
    selectedMission.previewImage || "/images/lexunveil-preview.png";
  const isRemotePreview = previewSrc.startsWith("http");
  const isPreviewLoaded = !isRemotePreview || imgLoadedUrl === previewSrc;
  const repoHref = (selectedMission.githubUrl || selectedMission.repoUrl || "").trim();
  const hasExternalRepo = Boolean(
    repoHref && repoHref !== "#" && /^https?:\/\//i.test(repoHref)
  );
  const hasMobileShot = Boolean(selectedMission.mobilePreviewImage);

  return (
    <section
      id="missions"
      ref={sectionRef}
      onPointerMove={handleSectionMove}
      style={{ "--spot-x": "55%", "--spot-y": "45%" }}
      className={`${getZoneClass(
        "missions"
      )} section-rhythm relative overflow-hidden transition-colors duration-500`}
    >
      {/* Monochrome Tactical Map Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage: dark
            ? "radial-gradient(rgba(255, 255, 255, 0.14) 1px, transparent 1px)"
            : "radial-gradient(rgba(10, 10, 15, 0.14) 1px, transparent 1px)",
          backgroundSize: "34px 34px",
        }}
      />

      {/* Mouse-Following Spotlight Behind Panel */}
      {!prefersReduced && isFinePointer && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(620px circle at var(--spot-x, 55%) var(--spot-y, 45%), rgba(0, 240, 255, 0.11), rgba(139, 92, 246, 0.06) 46%, transparent 74%)",
          }}
        />
      )}

      {/* Minimal Floating Ambient Particles (Max 6) */}
      {!prefersReduced && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {AMBIENT_PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="missions-particle-float absolute h-1.5 w-1.5 rounded-full"
              style={{
                top: p.top,
                left: p.left,
                backgroundColor: p.color,
                animationDuration: p.dur,
                animationDelay: p.delay,
              }}
            />
          ))}
        </div>
      )}

      {/* Giant Parallax Outlined Background */}
      <div
        ref={bgWordRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-14 left-6 select-none"
      >
        <span
          className="font-display text-[7rem] leading-none font-bold tracking-widest uppercase italic text-transparent sm:text-[13rem]"
          style={{
            WebkitTextStroke: dark
              ? "1.5px rgba(255, 255, 255, 0.1)"
              : "1.5px rgba(10, 10, 15, 0.16)",
          }}
        >
          MISSIONS
        </span>
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        <ClipRevealHeading>
          <div className="flex items-center gap-3">
            <span className="h-1 w-8 bg-[#8b5cf6]" />
            <ScrambleText
              text="05 // MISSIONS"
              className="text-xs font-bold tracking-[0.25em] uppercase text-[#00f0ff]"
            />
          </div>
          <h2 className="font-display velocity-skew mt-2 text-4xl font-bold tracking-wider uppercase italic text-[var(--zone-text)] sm:text-5xl">
            MISSION SELECT
          </h2>
        </ClipRevealHeading>

        {/* ================================================================
            MISSION SELECT SCREEN: LEFT 25% SLOT MENU / RIGHT 75% HERO PANEL
           ================================================================ */}
        <div className="mt-10 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* LEFT (~25% -> 3/12): Vertical Slot List (Horizontal Chip Row on Mobile) */}
          <div
            role="tablist"
            aria-label="Mission slots"
            className="flex flex-row gap-2.5 overflow-x-auto pb-2 lg:col-span-3 lg:flex-col lg:justify-center lg:gap-3 lg:overflow-visible lg:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {projects.map((proj, idx) => {
              const isSelected = idx === selectedIndex;
              const isLiveSlot = !proj.locked;
              const numLabel = `0${idx + 1}`;
              const shortTitle = isLiveSlot
                ? String(proj.title || "MISSION").toUpperCase()
                : "CLASSIFIED";

              return (
                <button
                  key={proj.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  data-mission-slot={idx}
                  onClick={() => handleSelectSlot(idx)}
                  onKeyDown={(e) => handleSlotKeyDown(e, idx)}
                  className={`group/slot relative flex shrink-0 cursor-pointer items-center justify-between gap-3 overflow-hidden border px-4 py-3.5 text-left transition-[border-color,opacity,background-color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff] lg:w-full ${
                    isSelected
                      ? "border-[#00f0ff]/85 bg-[#0a122b]/95 text-[#eaf6ff] opacity-100 shadow-[0_0_22px_-8px_rgba(0,240,255,0.45)]"
                      : isLiveSlot
                      ? "border-[#00f0ff]/35 bg-[#070a18]/85 text-[#cbd5f5] opacity-90 hover:border-[#00f0ff]/70 hover:opacity-100"
                      : "border-[#8b5cf6]/30 bg-[#070a18]/75 text-[#8a96b8] opacity-55 hover:border-[#8b5cf6]/65 hover:opacity-85"
                  }`}
                  style={{ clipPath: CHAMFER_BTN_CLIP }}
                >
                  {/* Sliding Active Highlight */}
                  {isSelected && (
                    <motion.span
                      layoutId="mission-slot-active-bg"
                      transition={
                        prefersReduced
                          ? { duration: 0.08 }
                          : { type: "spring", stiffness: 320, damping: 28 }
                      }
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[#00f0ff]/16 via-[#38bdf8]/10 to-transparent"
                    />
                  )}

                  {/* Active Neon Left Accent Bar */}
                  {isSelected && (
                    <motion.span
                      layoutId="mission-slot-left-bar"
                      transition={
                        prefersReduced
                          ? { duration: 0.08 }
                          : { type: "spring", stiffness: 340, damping: 30 }
                      }
                      aria-hidden="true"
                      className="absolute inset-y-1.5 left-0 w-1 bg-[#00f0ff] shadow-[0_0_10px_#00f0ff]"
                    />
                  )}

                  <div className="flex items-center gap-3 pl-1">
                    <span
                      className={`font-orbitron text-xs font-black tracking-wider ${
                        isSelected ? "text-[#00f0ff]" : "text-[#8a96b8]"
                      }`}
                    >
                      {numLabel}
                    </span>

                    <div className="min-w-0">
                      <span className="font-orbitron block truncate text-xs font-extrabold tracking-[0.14em] uppercase sm:text-sm">
                        {shortTitle}
                      </span>

                      {isLiveSlot ? (
                        <span className="font-orbitron mt-0.5 inline-flex items-center gap-1.5 text-[9px] font-bold tracking-[0.16em] text-[#19f5b0] uppercase">
                          <span className="relative flex h-1.5 w-1.5">
                            {!prefersReduced && (
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#19f5b0] opacity-75" />
                            )}
                            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#19f5b0]" />
                          </span>
                          LIVE DEPLOY
                        </span>
                      ) : (
                        <span
                          aria-hidden="true"
                          className="mt-1 flex items-center gap-1"
                        >
                          <span className="h-1.5 w-8 bg-[#03040a] border border-[#8a96b8]/25" />
                          <span className="h-1.5 w-5 bg-[#03040a] border border-[#8a96b8]/25" />
                        </span>
                      )}
                    </div>
                  </div>

                  {!isLiveSlot && (
                    <Lock
                      className="h-3.5 w-3.5 shrink-0 text-[#8b5cf6]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* RIGHT (~75% -> 9/12): Featured Mission Panel */}
          <div
            role="tabpanel"
            aria-label={selectedMission.title}
            className="group/panel relative lg:col-span-9"
          >
            {/* Outer Clipped Shell + Slow 8s Rotating Conic Gradient Border */}
            <div
              className="relative h-full overflow-hidden p-[1.5px]"
              style={{ clipPath: CHAMFER_CARD_CLIP }}
            >
              {/* Slow 8s Rotating Conic Neon Border */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute top-1/2 left-1/2 aspect-square w-[220%] ${
                  !prefersReduced ? "missions-conic-spin-8s" : ""
                }`}
                style={{
                  background:
                    "conic-gradient(from 0deg, #00f0ff 0deg, #8b5cf6 130deg, #ff2e93 250deg, #00f0ff 360deg)",
                }}
              />

              {/* Slide-In Corner Brackets on Hover */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1.5 left-1.5 z-40 h-5 w-5 -translate-x-2 -translate-y-2 border-t-2 border-l-2 border-[#00f0ff] opacity-0 transition-all duration-200 group-hover/panel:translate-x-0 group-hover/panel:translate-y-0 group-hover/panel:opacity-100"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1.5 right-1.5 z-40 h-5 w-5 translate-x-2 -translate-y-2 border-t-2 border-r-2 border-[#8b5cf6] opacity-0 transition-all duration-200 group-hover/panel:translate-x-0 group-hover/panel:translate-y-0 group-hover/panel:opacity-100"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1.5 left-1.5 z-40 h-5 w-5 -translate-x-2 translate-y-2 border-b-2 border-l-2 border-[#8b5cf6] opacity-0 transition-all duration-200 group-hover/panel:translate-x-0 group-hover/panel:translate-y-0 group-hover/panel:opacity-100"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-1.5 bottom-1.5 z-40 h-5 w-5 translate-x-2 translate-y-2 border-r-2 border-b-2 border-[#ff2e93] opacity-0 transition-all duration-200 group-hover/panel:translate-x-0 group-hover/panel:translate-y-0 group-hover/panel:opacity-100"
              />

              {/* Inner Glass Plate */}
              <div
                className="relative h-full min-h-[460px] overflow-hidden bg-[#070a18]/94 p-6 backdrop-blur-xl sm:p-8"
                style={{ clipPath: CHAMFER_CARD_CLIP }}
              >
                {/* Quick Glitch/Wipe Effect on Slot Switch (< 350ms) */}
                {switchTick > 0 && !prefersReduced && (
                  <div
                    key={switchTick}
                    aria-hidden="true"
                    className="skills-view-wipe pointer-events-none absolute inset-y-0 left-0 z-30 w-2/5 bg-gradient-to-r from-transparent via-[#00f0ff]/24 to-transparent"
                  />
                )}

                <AnimatePresence mode="wait">
                  {!selectedMission.locked ? (
                    /* ========================================================
                       MISSION 01: LEXUNVEIL FEATURED HERO PANEL
                       ======================================================== */
                    <motion.div
                      key={selectedMission.id}
                      initial={prefersReduced ? false : { opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: -12 }}
                      transition={{
                        duration: prefersReduced ? 0.08 : 0.24,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="grid grid-cols-1 items-center gap-8 xl:grid-cols-12"
                    >
                      {/* LEFT PREVIEW STAGE (~54% -> 7/12): Tilted 3D Browser + Offset Mobile Phone Frame */}
                      <div
                        ref={previewStageRef}
                        onPointerMove={handlePreviewMove}
                        onPointerLeave={handlePreviewLeave}
                        style={{
                          "--rx": "0deg",
                          "--ry": "0deg",
                          "--mx": "50%",
                          "--my": "50%",
                          "--ph-x": "0px",
                          "--ph-y": "0px",
                          perspective: "1100px",
                        }}
                        className="relative flex flex-col items-center justify-center py-4 xl:col-span-7"
                      >
                        {/* Glowing Hex / Grid Stage Platform Under Floating Preview */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute -bottom-2 left-1/2 h-24 w-[92%] -translate-x-1/2"
                          style={{
                            transform: "rotateX(70deg)",
                            backgroundImage:
                              "radial-gradient(ellipse at center, rgba(0, 240, 255, 0.28) 0%, rgba(139, 92, 246, 0.14) 45%, transparent 72%), repeating-linear-gradient(to right, rgba(0, 240, 255, 0.2) 0 1px, transparent 1px 22px), repeating-linear-gradient(to bottom, rgba(0, 240, 255, 0.2) 0 1px, transparent 1px 22px)",
                            borderRadius: "50%",
                          }}
                        />

                        {/* Gentle 6px Bobbing Container */}
                        <div
                          className={`relative w-full max-w-[540px] ${
                            !prefersReduced ? "missions-preview-bob" : ""
                          }`}
                        >
                          {/* 3D Tilted Browser Frame (Flat on Mobile, Tilted + Cursor-Tracking on Desktop) */}
                          <div
                            className="group/frame relative transition-transform duration-200 ease-out"
                            style={{
                              transform:
                                isDesktop && !prefersReduced
                                  ? "rotateY(calc(-8deg + var(--ry, 0deg))) rotateX(calc(3deg + var(--rx, 0deg)))"
                                  : undefined,
                              transformStyle: "preserve-3d",
                            }}
                          >
                            <a
                              href={liveHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => playSfx("tick")}
                              aria-label="Launch LexUnveil live website in a new tab"
                              className="relative block cursor-pointer overflow-hidden border border-[#00f0ff]/55 bg-[#050713] shadow-[0_22px_50px_-14px_rgba(0,240,255,0.42)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00f0ff]"
                              style={{ clipPath: CHAMFER_CARD_CLIP }}
                            >
                              {/* Moving Radial Light Reflection */}
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 z-30 opacity-0 transition-opacity duration-200 group-hover/frame:opacity-100"
                                style={{
                                  background:
                                    "radial-gradient(300px circle at var(--mx, 50%) var(--my, 50%), rgba(0, 240, 255, 0.22), rgba(139, 92, 246, 0.09) 46%, transparent 72%)",
                                }}
                              />

                              {/* Browser Chrome Top Bar */}
                              <div className="relative z-20 flex items-center justify-between gap-2 border-b border-[#00f0ff]/25 bg-[#090d1f] px-3.5 py-2">
                                <div aria-hidden="true" className="flex items-center gap-1.5">
                                  <span className="h-2 w-2 rounded-full bg-[#ff2e93]/85" />
                                  <span className="h-2 w-2 rounded-full bg-[#8b5cf6]/85" />
                                  <span className="h-2 w-2 rounded-full bg-[#00f0ff]/90" />
                                </div>
                                <span className="inline-flex min-w-0 items-center gap-1.5 truncate border border-white/10 bg-[#05060f] px-2.5 py-0.5 font-mono text-[10px] text-[#cbd5f5]">
                                  <Globe className="h-2.5 w-2.5 shrink-0 text-[#00f0ff]" aria-hidden="true" />
                                  <span className="truncate">{liveHost}</span>
                                </span>
                                <span className="font-orbitron shrink-0 text-[9px] font-bold tracking-wider text-[#19f5b0]">
                                  LIVE
                                </span>
                              </div>

                              {/* Screenshot Canvas + Skeleton Placeholder + Dark Edge Blend */}
                              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#05060f]">
                                {!isPreviewLoaded && (
                                  <div
                                    aria-hidden="true"
                                    className="absolute inset-0 animate-pulse bg-gradient-to-br from-[#0b112b] via-[#131b3f] to-[#080c1e]"
                                  />
                                )}
                                <Image
                                  src={previewSrc}
                                  alt={`${selectedMission.title} live preview`}
                                  width={1440}
                                  height={900}
                                  sizes="(max-width: 1280px) 92vw, 540px"
                                  onLoad={() => setImgLoadedUrl(previewSrc)}
                                  className={`h-full w-full object-cover object-top brightness-90 contrast-105 transition-all duration-700 group-hover/frame:scale-[1.03] ${
                                    isPreviewLoaded ? "opacity-100" : "opacity-0"
                                  }`}
                                />

                                {/* Dark Gradient Overlay Blending White Page Edges Into Dark Theme */}
                                <div
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0"
                                  style={{
                                    background:
                                      "linear-gradient(to top, rgba(5, 6, 15, 0.88) 0%, rgba(5, 6, 15, 0.25) 38%, rgba(5, 6, 15, 0.08) 100%), radial-gradient(ellipse at center, transparent 48%, rgba(5, 6, 15, 0.65) 100%)",
                                  }}
                                />

                                {/* Faint Scanlines & Neon Rim Tint */}
                                <div
                                  aria-hidden="true"
                                  className="missions-crt-scanlines pointer-events-none absolute inset-0 opacity-35"
                                />
                                <div
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-[#00f0ff]/35"
                                />

                                {/* Click to Launch Hint */}
                                <div
                                  className="pointer-events-none absolute bottom-3 left-3 z-20 flex items-center gap-1.5 border border-[#00f0ff]/75 bg-[#05060f]/92 px-2.5 py-1 font-orbitron text-[9px] font-extrabold tracking-[0.16em] text-[#00f0ff] uppercase opacity-0 transition-opacity duration-200 group-hover/frame:opacity-100"
                                  style={{ clipPath: CHAMFER_BTN_CLIP }}
                                >
                                  <span>CLICK TO LAUNCH</span>
                                  <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                                </div>
                              </div>
                            </a>
                          </div>

                          {/* Small Mobile-Screenshot Phone Frame (Bottom-Right, Offset + Parallax) */}
                          {hasMobileShot && (
                            <a
                              href={liveHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => playSfx("tick")}
                              aria-label="Open LexUnveil live site from mobile preview"
                              className="hidden sm:block absolute -right-3 -bottom-5 z-30 w-[96px] overflow-hidden rounded-xl border border-[#8b5cf6]/80 bg-[#05060f] p-1 shadow-[0_14px_34px_rgba(0,0,0,0.85),0_0_20px_-6px_rgba(139,92,246,0.55)] transition-transform duration-200 ease-out hover:border-[#00f0ff]"
                              style={{
                                transform:
                                  isDesktop && !prefersReduced
                                    ? "translate3d(var(--ph-x, 0px), var(--ph-y, 0px), 24px)"
                                    : undefined,
                              }}
                            >
                              <div className="mx-auto mb-1 h-1 w-7 rounded-full bg-white/20" />
                              <div className="relative aspect-[9/16] w-full overflow-hidden rounded-lg bg-[#05060f]">
                                <Image
                                  src={selectedMission.mobilePreviewImage}
                                  alt="LexUnveil mobile preview"
                                  width={390}
                                  height={844}
                                  sizes="96px"
                                  className="h-full w-full object-cover object-top brightness-90"
                                />
                                <div
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05060f]/75 via-transparent to-[#05060f]/20"
                                />
                              </div>
                            </a>
                          )}
                        </div>
                      </div>

                      {/* RIGHT MISSION INTEL (~46% -> 5/12) */}
                      <div className="flex flex-col justify-between xl:col-span-5">
                        <div>
                          {/* Badges Row */}
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="font-orbitron inline-flex items-center gap-1.5 border border-[#19f5b0]/60 bg-[#19f5b0]/10 px-2.5 py-0.5 text-[10px] font-extrabold tracking-[0.16em] text-[#19f5b0] uppercase"
                              style={{ clipPath: CHAMFER_BTN_CLIP }}
                            >
                              <span className="relative flex h-2 w-2">
                                {!prefersReduced && (
                                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#19f5b0] opacity-80" />
                                )}
                                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#19f5b0]" />
                              </span>
                              LIVE
                            </span>

                            <span
                              className={`font-orbitron inline-flex items-center gap-1 border border-[#19f5b0]/85 bg-[#05060f] px-2.5 py-0.5 text-[9px] font-black tracking-[0.15em] text-[#19f5b0] uppercase ${
                                entered && !prefersReduced ? "missions-stamp-slam" : ""
                              }`}
                            >
                              <CheckCircle2 className="h-3 w-3 text-[#19f5b0]" aria-hidden="true" />
                              {selectedMission.status}
                            </span>

                            <span
                              className={`font-orbitron inline-flex items-center gap-1 border border-[#ffd54a]/65 bg-[#ffd54a]/12 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-[#ffd54a] uppercase transition-transform duration-500 ${
                                xpFloated && !prefersReduced ? "-translate-y-1" : "translate-y-0"
                              }`}
                              style={{ clipPath: CHAMFER_BTN_CLIP }}
                            >
                              <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                              {selectedMission.xpReward || "+500 XP"}
                            </span>
                          </div>

                          {/* Big Title With Cyan->Violet Gradient Fill & Hover Glitch */}
                          <h3 className="missions-title-glitch font-display mt-4 bg-gradient-to-r from-[#00f0ff] via-[#bae6fd] to-[#8b5cf6] bg-clip-text text-4xl font-extrabold tracking-wider uppercase italic text-transparent sm:text-5xl">
                            {selectedMission.title}
                          </h3>
                          <p className="font-orbitron mt-1 text-xs font-bold tracking-[0.22em] text-[#00f0ff] uppercase">
                            {selectedMission.subtitle || "FEATURED MISSION"}
                          </p>

                          {/* Clean 2-line Description */}
                          <p className="mt-3 line-clamp-2 font-rajdhani text-base leading-relaxed font-medium text-[#cbd5f5]">
                            {selectedMission.description}
                          </p>

                          {/* Rarity Chips (Legendary Hackathon with 4s Foil Shimmer, Epic Legal Tech, Rare Platform) */}
                          <div className="mt-4 flex flex-wrap gap-2">
                            {selectedMission.tags.map((tag, idx) => {
                              const rarity =
                                RARITY_BY_INDEX[idx % RARITY_BY_INDEX.length];
                              return (
                                <span
                                  key={tag}
                                  className="font-orbitron relative inline-flex items-center gap-1.5 overflow-hidden border px-2.5 py-1 text-[10px] font-bold tracking-[0.14em] uppercase"
                                  style={{
                                    clipPath: CHAMFER_BTN_CLIP,
                                    borderColor: rarity.border,
                                    backgroundColor: rarity.bg,
                                    color: rarity.text,
                                  }}
                                >
                                  {rarity.isLegendary && !prefersReduced && (
                                    <span
                                      aria-hidden="true"
                                      className="missions-foil-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#fff8d6]/45 to-transparent"
                                    />
                                  )}
                                  <span className="relative z-10">{tag}</span>
                                </span>
                              );
                            })}
                          </div>

                          {/* HUD Gauge Stats Row: TYPE / ROLE / STATUS */}
                          <div className="mt-5 grid grid-cols-3 gap-2">
                            <div
                              className="border border-[#00f0ff]/25 bg-[#090d1f]/90 px-2.5 py-2"
                              style={{ clipPath: CHAMFER_BTN_CLIP }}
                            >
                              <span className="font-orbitron flex items-center gap-1 text-[9px] font-bold tracking-[0.14em] text-[#8a96b8] uppercase">
                                <Trophy className="h-3 w-3 text-[#ffd54a]" aria-hidden="true" />
                                TYPE
                              </span>
                              <span className="font-rajdhani mt-0.5 block text-sm font-bold text-[#eaf6ff]">
                                {selectedMission.projectType || "Hackathon"}
                              </span>
                            </div>

                            <div
                              className="border border-[#00f0ff]/25 bg-[#090d1f]/90 px-2.5 py-2"
                              style={{ clipPath: CHAMFER_BTN_CLIP }}
                            >
                              <span className="font-orbitron flex items-center gap-1 text-[9px] font-bold tracking-[0.14em] text-[#8a96b8] uppercase">
                                <UserCheck className="h-3 w-3 text-[#00f0ff]" aria-hidden="true" />
                                ROLE
                              </span>
                              <span className="font-rajdhani mt-0.5 block text-sm font-bold text-[#eaf6ff]">
                                {selectedMission.role || "Contributor"}
                              </span>
                            </div>

                            <div
                              className="border border-[#19f5b0]/35 bg-[#090d1f]/90 px-2.5 py-2"
                              style={{ clipPath: CHAMFER_BTN_CLIP }}
                            >
                              <span className="font-orbitron flex items-center gap-1 text-[9px] font-bold tracking-[0.14em] text-[#8a96b8] uppercase">
                                <Activity className="h-3 w-3 text-[#19f5b0]" aria-hidden="true" />
                                STATUS
                              </span>
                              <span className="font-orbitron mt-0.5 block text-xs font-extrabold text-[#19f5b0]">
                                LIVE
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Buttons: LAUNCH LIVE & VIEW REPOSITORY */}
                        <div className="mt-6 flex flex-wrap items-center gap-3">
                          <div className="relative inline-flex flex-1 sm:flex-none">
                            {!prefersReduced && (
                              <span
                                aria-hidden="true"
                                className="missions-repo-pulse pointer-events-none absolute -inset-1 -z-10 bg-gradient-to-r from-[#00f0ff]/60 to-[#8b5cf6]/60 blur-sm"
                                style={{ clipPath: CHAMFER_BTN_CLIP }}
                              />
                            )}
                            <a
                              href={liveHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => playSfx("tick")}
                              className="group/launch font-orbitron inline-flex w-full items-center justify-center gap-2 bg-gradient-to-r from-[#00f0ff] via-[#38bdf8] to-[#8b5cf6] px-5 py-3 text-xs font-black tracking-[0.18em] text-[#05060f] uppercase transition-transform duration-150 hover:brightness-110 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff]"
                              style={{ clipPath: CHAMFER_BTN_CLIP }}
                            >
                              <span>LAUNCH LIVE</span>
                              <ArrowRight
                                className="h-4 w-4 transition-transform duration-200 group-hover/launch:translate-x-1.5"
                                aria-hidden="true"
                              />
                            </a>
                          </div>

                          {hasExternalRepo && (
                            <a
                              href={repoHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => playSfx("tick")}
                              className="font-orbitron inline-flex items-center gap-2 border border-[#00f0ff]/45 bg-[#05060f]/90 px-4 py-3 text-[11px] font-bold tracking-[0.16em] text-[#eaf6ff] uppercase transition-colors hover:border-[#00f0ff] hover:text-[#00f0ff] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff]"
                              style={{ clipPath: CHAMFER_BTN_CLIP }}
                            >
                              <GitHubIcon className="h-3.5 w-3.5 text-[#00f0ff]" />
                              <span>VIEW REPOSITORY</span>
                              <ArrowUpRight className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ) : (
                    /* ========================================================
                       CLASSIFIED SLOTS (02 / 03): DECRYPTING TERMINAL PANEL
                       ======================================================== */
                    <motion.div
                      key={selectedMission.id}
                      initial={prefersReduced ? false : { opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: -12 }}
                      transition={{
                        duration: prefersReduced ? 0.08 : 0.24,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="relative flex min-h-[396px] flex-col justify-between overflow-hidden border border-dashed border-[#8b5cf6]/50 bg-[#050713]/90 p-6 sm:p-8"
                      style={{ clipPath: CHAMFER_CARD_CLIP }}
                    >
                      {/* CRT Scanlines + Slow Flicker */}
                      <div
                        aria-hidden="true"
                        className={`missions-crt-scanlines pointer-events-none absolute inset-0 opacity-75 ${
                          !prefersReduced ? "missions-crt-flicker" : ""
                        }`}
                      />

                      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
                        <span
                          className="font-orbitron inline-flex items-center gap-2 border border-[#8b5cf6]/65 bg-[#05060f] px-3 py-1 text-[11px] font-extrabold tracking-[0.2em] text-[#c4b5fd] uppercase"
                          style={{ clipPath: CHAMFER_BTN_CLIP }}
                        >
                          <ShieldAlert className="h-3.5 w-3.5 text-[#8b5cf6]" aria-hidden="true" />
                          CLASSIFIED {"//"} DECRYPTING...
                        </span>

                        <span className="font-orbitron text-xs font-bold tracking-[0.22em] text-[#8a96b8] uppercase">
                          SLOT {"//"} 0{selectedIndex + 1}
                        </span>
                      </div>

                      <div className="relative z-10 my-auto max-w-xl py-8">
                        <div className="flex items-center gap-3 text-[#00f0ff]">
                          <Lock className="h-7 w-7 text-[#8b5cf6]" aria-hidden="true" />
                          <h3 className="font-display text-3xl font-extrabold tracking-wider uppercase italic text-[#eaf6ff] sm:text-4xl">
                            <DecodingClassifiedText
                              text="CLASSIFIED // DECRYPTING..."
                              trigger={selectedIndex > 0}
                              disabled={Boolean(prefersReduced)}
                            />
                          </h3>
                        </div>

                        <p className="mt-3 font-rajdhani text-base leading-relaxed text-[#b8c4e0]">
                          {selectedMission.description}
                        </p>

                        {/* Decryption Progress Bar Stuck at ~30% */}
                        <div className="mt-6">
                          <div className="mb-2 flex items-center justify-between font-orbitron text-[10px] font-bold tracking-[0.2em] uppercase">
                            <span className="text-[#00f0ff]">PAYLOAD DECRYPTION</span>
                            <span className="text-[#c4b5fd] tabular-nums">30% // STANDBY</span>
                          </div>
                          <div
                            className="h-3 w-full -skew-x-[16deg] overflow-hidden border border-[#8b5cf6]/50 bg-[#04050c] p-[2px]"
                            role="progressbar"
                            aria-valuenow={30}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label="Classified mission decryption at 30 percent"
                          >
                            <div
                              className="h-full w-full origin-left bg-gradient-to-r from-[#8b5cf6] via-[#00f0ff] to-[#ff2e93]"
                              style={{ transform: "scaleX(0.3)" }}
                            />
                          </div>
                        </div>

                        <div className="mt-6 flex flex-wrap gap-2">
                          {selectedMission.tags.map((tag) => (
                            <span
                              key={tag}
                              className="font-orbitron border border-[#8a96b8]/35 bg-[#05060f] px-2.5 py-1 text-[10px] font-bold tracking-[0.14em] text-[#8a96b8] uppercase"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="relative z-10 flex items-center justify-between border-t border-[#8b5cf6]/25 pt-4">
                        <span className="font-orbitron text-[10px] font-bold tracking-[0.18em] text-[#8a96b8] uppercase">
                          STATUS: IN DEVELOPMENT
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSelectSlot(0)}
                          className="font-orbitron inline-flex cursor-pointer items-center gap-2 border border-[#00f0ff]/45 bg-[#05060f] px-3.5 py-1.5 text-[10px] font-bold tracking-[0.16em] text-[#00f0ff] uppercase transition-colors hover:bg-[#00f0ff]/12"
                          style={{ clipPath: CHAMFER_BTN_CLIP }}
                        >
                          <span>RETURN TO 01 LEXUNVEIL</span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
