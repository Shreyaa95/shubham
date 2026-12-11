"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { AVATAR_PATH, HERO_CUTOUT_PHOTO, siteData } from "@/data";
import { BOOT_SEEN_KEY, useGame } from "@/components/GameContext";
import { forceUnlockScroll, lockScroll } from "@/lib/scrollLock";
import { CartoonGamerAvatar } from "@/components/CartoonGamerAvatar";

const BOOT_TITLE = "BOOTING PLAYER 01";
const CIPHER_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$_/";
const TOTAL_SEGMENTS = 24;

const TERMINAL_LOGS = [
  { text: "> LOADING ASSETS...", startMs: 800, doneMs: 1280, mobile: true },
  { text: "> SYNCING SKILL TREE...", startMs: 1280, doneMs: 1760, mobile: true },
  { text: "> LOADING MISSIONS...", startMs: 1760, doneMs: 2240, mobile: true },
  { text: "> CONNECTING TO SQUAD...", startMs: 2240, doneMs: 2720, mobile: false },
];

const BOOT_TIPS = [
  "TIP: Click any tier on the podium to inspect it",
  "TIP: Use keys 1–7 to jump between sections",
  "TIP: Switch Orbit & Loadout views in Skill Loot",
  "TIP: Use Arrow keys to cycle Skills & Missions",
];

function markSessionSeen() {
  try {
    window.sessionStorage.setItem(BOOT_SEEN_KEY, "1");
  } catch {
    // Ignore storage restrictions
  }
}

export function DropInIntro({ hasCustomAvatar = false }) {
  const { deployed, setDeployed, playSfx } = useGame();
  const prefersReduced = useReducedMotion();

  // "checking" | "booting" | "ready" | "exiting" | "done"
  const [phase, setPhase] = useState("checking");
  const [progress, setProgress] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [decodedTitle, setDecodedTitle] = useState(BOOT_TITLE);
  const [chromaticOn, setChromaticOn] = useState(false);
  const [avatarGlitch, setAvatarGlitch] = useState(false);
  const [panelFlash, setPanelFlash] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const [isDesktop, setIsDesktop] = useState(false);

  const canvasRef = useRef(null);
  const readinessRef = useRef({ fonts: false, doc: false, avatar: false });
  const phaseRef = useRef("checking");
  const blipPlayedRef = useRef(false);
  const autoExitTimerRef = useRef(null);

  const updatePhase = useCallback((next) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const triggerExit = useCallback(
    (instant = false) => {
      if (phaseRef.current === "exiting" || phaseRef.current === "done") return;

      clearTimeout(autoExitTimerRef.current);
      markSessionSeen();

      if (instant) {
        updatePhase("done");
        setDeployed(true);
        return;
      }

      updatePhase("exiting");
      playSfx("bootStart");
      // Reveal Hero underneath right as the iris opens; a dedicated effect finalizes "done"
      setDeployed(true);
    },
    [playSfx, setDeployed, updatePhase]
  );

  // Dedicated transition from "exiting" -> "done" so setDeployed(true) never cancels it
  useEffect(() => {
    if (phase !== "exiting") return;
    const exitMs = prefersReduced ? 280 : 560;
    const timer = setTimeout(() => {
      updatePhase("done");
    }, exitMs);
    return () => clearTimeout(timer);
  }, [phase, prefersReduced, updatePhase]);

  // Hard 6-second safety net: always finish loader, unlock scroll, and remove overlay
  useEffect(() => {
    if (phase === "done") return;
    const safetyTimer = setTimeout(() => {
      clearTimeout(autoExitTimerRef.current);
      markSessionSeen();
      updatePhase("done");
      setDeployed(true);
      forceUnlockScroll();
    }, 6000);
    return () => clearTimeout(safetyTimer);
  }, [phase, setDeployed, updatePhase]);

  // Track viewport width so mobile skips heavy canvas cleanly
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setIsDesktop(mq.matches);
    const t = setTimeout(sync, 0);
    mq.addEventListener?.("change", sync);
    return () => {
      clearTimeout(t);
      mq.removeEventListener?.("change", sync);
    };
  }, []);

  // Lock document + Lenis scroll via shared ref-counted helper; always restores on exit/unmount
  const isOverlayOpen = phase !== "done" && (!deployed || phase === "exiting");
  useEffect(() => {
    if (!isOverlayOpen) return;
    return lockScroll();
  }, [isOverlayOpen]);

  // Main boot controller + session gate + real readiness progress
  useEffect(() => {
    if (deployed) return;

    let sessionSeen = false;
    try {
      sessionSeen = window.sessionStorage.getItem(BOOT_SEEN_KEY) === "1";
    } catch {
      sessionSeen = false;
    }

    if (sessionSeen) {
      const skipTick = setTimeout(() => {
        updatePhase("done");
        setDeployed(true);
      }, 0);
      return () => clearTimeout(skipTick);
    }

    let cancelled = false;
    blipPlayedRef.current = false;
    readinessRef.current = {
      fonts: false,
      doc: document.readyState === "complete",
      avatar: !hasCustomAvatar && !HERO_CUTOUT_PHOTO,
    };

    const resetTick = setTimeout(() => {
      if (cancelled) return;
      updatePhase("booting");
      setProgress(0);
      setElapsedMs(0);
      setTipIndex(0);
      setDecodedTitle(BOOT_TITLE);
      startTimeRef.current = performance.now();
      rafId = requestAnimationFrame(tick);
    }, 0);

    // Real readiness listeners: fonts, document load, and hero avatar asset
    if (document.fonts?.ready) {
      document.fonts.ready
        .then(() => {
          readinessRef.current.fonts = true;
        })
        .catch(() => {
          readinessRef.current.fonts = true;
        });
    } else {
      readinessRef.current.fonts = true;
    }

    const onDocReady = () => {
      readinessRef.current.doc = true;
    };
    if (!readinessRef.current.doc) {
      window.addEventListener("load", onDocReady, { once: true });
    }

    const assetToPreload = HERO_CUTOUT_PHOTO || (hasCustomAvatar ? AVATAR_PATH : "");
    if (assetToPreload) {
      const img = new window.Image();
      img.onload = () => {
        readinessRef.current.avatar = true;
      };
      img.onerror = () => {
        readinessRef.current.avatar = true;
      };
      img.src = assetToPreload;
    }

    const startTimeRef = { current: performance.now() };
    const minDurationMs = prefersReduced ? 820 : 2850;
    const maxCapMs = prefersReduced ? 950 : 3150;
    let rafId = 0;

    const tick = (now) => {
      if (cancelled || phaseRef.current !== "booting") return;
      const ms = now - startTimeRef.current;
      setElapsedMs(ms);

      // Boot blip once avatar pops in at ~550ms
      if (!prefersReduced && !blipPlayedRef.current && ms >= 550) {
        blipPlayedRef.current = true;
        playSfx("bootBlip");
        setAvatarGlitch(true);
        setTimeout(() => {
          if (!cancelled) setAvatarGlitch(false);
        }, 150);
      }

      // Left-to-right title decode from 600ms -> 1180ms
      if (!prefersReduced) {
        if (ms < 600) {
          setDecodedTitle(BOOT_TITLE);
        } else if (ms < 1180) {
          const ratio = (ms - 600) / 580;
          const locked = Math.floor(ratio * BOOT_TITLE.length);
          const nextTitle = BOOT_TITLE.split("")
            .map((ch, idx) => {
              if (ch === " " || idx < locked) return BOOT_TITLE[idx];
              return CIPHER_CHARS[Math.floor(Math.random() * CIPHER_CHARS.length)];
            })
            .join("");
          setDecodedTitle(nextTitle);
        } else {
          setDecodedTitle(BOOT_TITLE);
        }
      }

      const r = readinessRef.current;
      const realReadyCount = (r.fonts ? 1 : 0) + (r.doc ? 1 : 0) + (r.avatar ? 1 : 0);
      const allReady = realReadyCount === 3 || ms >= maxCapMs;

      const timelineRatio = Math.min(1, ms / minDurationMs);
      const easedTime = 1 - Math.pow(1 - timelineRatio, 2.2);
      const readyFloor = allReady ? 100 : 88 + (realReadyCount / 3) * 8;
      const computedPct = Math.min(readyFloor, Math.round(easedTime * 100));
      setProgress(computedPct);

      if (ms >= minDurationMs && allReady) {
        setProgress(100);
        if (prefersReduced) {
          triggerExit(false);
          return;
        }
        updatePhase("ready");
        setPanelFlash(true);
        setTimeout(() => {
          if (!cancelled) setPanelFlash(false);
        }, 240);
        autoExitTimerRef.current = setTimeout(() => {
          if (!cancelled) triggerExit(false);
        }, 800);
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    return () => {
      cancelled = true;
      clearTimeout(resetTick);
      clearTimeout(autoExitTimerRef.current);
      cancelAnimationFrame(rafId);
      window.removeEventListener("load", onDocReady);
    };
  }, [deployed, hasCustomAvatar, playSfx, prefersReduced, setDeployed, triggerExit, updatePhase]);

  // Chromatic aberration pulse every 1.2s & TIP rotation every 1.2s
  useEffect(() => {
    if (!isOverlayOpen || prefersReduced) return;

    const tipTimer = setInterval(() => {
      setTipIndex((i) => (i + 1) % BOOT_TIPS.length);
    }, 1200);

    const glitchTimer = setInterval(() => {
      setChromaticOn(true);
      setTimeout(() => setChromaticOn(false), 180);
    }, 1200);

    return () => {
      clearInterval(tipTimer);
      clearInterval(glitchTimer);
    };
  }, [isOverlayOpen, prefersReduced]);

  // Keyboard support: Enter / Esc skips anytime; any key starts once READY
  useEffect(() => {
    if (!isOverlayOpen) return;

    const onKeyDown = (e) => {
      if (phaseRef.current === "exiting" || phaseRef.current === "done") return;

      if (e.key === "Escape" || e.key === "Enter") {
        e.preventDefault();
        triggerExit(Boolean(prefersReduced));
        return;
      }

      if (
        phaseRef.current === "ready" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        e.key !== "Shift" &&
        e.key !== "Tab"
      ) {
        e.preventDefault();
        triggerExit(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOverlayOpen, prefersReduced, triggerExit]);

  // Faint desktop-only particle field canvas
  useEffect(() => {
    if (!isOverlayOpen || !isDesktop || prefersReduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    const colors = ["rgba(25,240,255,0.45)", "rgba(139,92,246,0.42)", "rgba(255,46,136,0.32)"];
    const particles = Array.from({ length: 26 }, (_, idx) => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -0.18 - Math.random() * 0.34,
      r: 1 + Math.random() * 1.4,
      color: colors[idx % colors.length],
    }));

    const draw = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) p.y = window.innerHeight + 10;
        if (p.x < -10) p.x = window.innerWidth + 10;
        if (p.x > window.innerWidth + 10) p.x = -10;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      animId = requestAnimationFrame(draw);
    };
    animId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, [isDesktop, isOverlayOpen, prefersReduced]);

  if (!isOverlayOpen) return null;

  // Before client checks sessionStorage, keep a clean dark veil so revisits don't flash the card
  if (phase === "checking") {
    return <div className="fixed inset-0 z-[100] bg-[#05060f]" aria-hidden="true" />;
  }

  const isExiting = phase === "exiting";
  const isReady = phase === "ready";
  const hexVisible = prefersReduced || elapsedMs >= 300 || isReady || isExiting;
  const avatarVisible = prefersReduced || elapsedMs >= 550 || isReady || isExiting;
  const titleVisible = prefersReduced || elapsedMs >= 600 || isReady || isExiting;
  const filledSegments = Math.round((progress / 100) * TOTAL_SEGMENTS);
  const leadingSegmentIdx = Math.max(0, filledSegments - 1);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Booting Player 01"
      onClick={() => {
        if (isReady) triggerExit(false);
      }}
      className={`fixed inset-0 z-[100] flex items-center justify-center select-none transition-opacity duration-300 ${
        isExiting ? "pointer-events-none" : ""
      } ${prefersReduced && isExiting ? "opacity-0" : "opacity-100"}`}
    >
      {/* Inline SVG iris backdrop (solid #05060f until exit, then hexagon shutter iris mask) */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full"
      >
        <defs>
          <mask id="boot-hex-iris-mask">
            <rect width="100" height="100" fill="white" />
            <polygon
              points="50,25 71.65,37.5 71.65,62.5 50,75 28.35,62.5 28.35,37.5"
              fill="black"
              className={isExiting && !prefersReduced ? "boot-iris-open" : ""}
              style={
                isExiting && !prefersReduced
                  ? undefined
                  : { transform: "scale(0)", transformOrigin: "50% 50%" }
              }
            />
          </mask>
        </defs>
        <rect
          width="100"
          height="100"
          fill="#05060f"
          mask={isExiting && !prefersReduced ? "url(#boot-hex-iris-mask)" : undefined}
        />
        {isExiting && !prefersReduced && (
          <polygon
            points="50,25 71.65,37.5 71.65,62.5 50,75 28.35,62.5 28.35,37.5"
            fill="none"
            stroke="#19f0ff"
            strokeWidth="0.65"
            className="boot-iris-ring"
            style={{ transformOrigin: "50% 50%" }}
          />
        )}
      </svg>

      {/* Ambient Layers (hidden cleanly once iris wipe begins) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 overflow-hidden transition-opacity duration-200 ${
          isExiting ? "opacity-0" : "opacity-100"
        }`}
      >
        {/* Slow-moving aurora glow */}
        <div
          className={`absolute -inset-[12%] opacity-60 blur-3xl ${
            prefersReduced ? "" : "boot-aurora-float"
          }`}
          style={{
            background:
              "radial-gradient(circle at 28% 35%, rgba(25,240,255,0.16), transparent 44%), radial-gradient(circle at 72% 40%, rgba(139,92,246,0.2), transparent 46%), radial-gradient(circle at 52% 78%, rgba(255,46,136,0.13), transparent 42%)",
          }}
        />

        {/* Faint tactical grid with 0.0s CRT flicker */}
        <div
          className={`absolute inset-0 ${prefersReduced ? "opacity-100" : "boot-crt-flicker"}`}
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(25,240,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(25,240,255,0.06) 1px, transparent 1px)",
            backgroundSize: "52px 52px",
          }}
        />

        {/* Desktop-only subtle particle canvas */}
        {isDesktop && !prefersReduced && (
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
        )}

        {/* Subtle CRT scanline texture <= 4% opacity */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(234,246,255,0.6) 2px, rgba(234,246,255,0.6) 3px)",
          }}
        />

        {/* 0.0s Single top-to-bottom cyan scanline sweep */}
        {!prefersReduced && (
          <div
            className="boot-scanline-sweep absolute right-0 left-0 h-[2px]"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(25,240,255,0.9), #ffffff, rgba(25,240,255,0.9), transparent)",
              boxShadow: "0 0 18px rgba(25,240,255,0.85)",
            }}
          />
        )}
      </div>

      {/* Persistent Accessible SKIP button */}
      {!isExiting && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            triggerExit(Boolean(prefersReduced));
          }}
          aria-label="Skip boot sequence"
          className="clip-tactical-sm fixed top-4 right-4 z-30 inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center border border-[#19f0ff]/45 bg-[rgba(11,15,38,0.9)] px-4 py-2 font-mono text-[11px] font-bold tracking-[0.18em] text-[#9fb2d4] uppercase backdrop-blur-md transition-colors hover:border-[#19f0ff] hover:text-[#19f0ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#19f0ff] sm:top-5 sm:right-6"
        >
          SKIP &gt;&gt;
        </button>
      )}

      {/* Main Boot HUD Panel */}
      <div
        className={`relative z-20 w-[90vw] max-w-[590px] transition-all duration-300 ${
          isExiting
            ? prefersReduced
              ? "opacity-0"
              : "scale-[1.06] opacity-0"
            : "scale-100 opacity-100"
        }`}
      >
        <div
          className="relative overflow-hidden border border-[#19f0ff]/35 border-t-2 border-t-[#19f0ff] bg-[rgba(9,13,34,0.92)] p-5 shadow-[0_24px_70px_rgba(0,0,0,0.92),0_0_32px_rgba(25,240,255,0.14)] backdrop-blur-xl sm:p-7"
          style={{
            clipPath:
              "polygon(16px 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%, 0 16px)",
          }}
        >
          {/* Ready flash overlay */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 bg-[#19f0ff]/25 transition-opacity duration-200 ${
              panelFlash ? "opacity-100" : "opacity-0"
            }`}
          />

          {/* Top Status Row */}
          <div className="flex items-center justify-between border-b border-[#19f0ff]/15 pb-3 font-mono text-[10px] font-bold tracking-[0.2em] uppercase">
            <span className="inline-flex items-center gap-2 text-[#19f0ff]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#19f0ff] shadow-[0_0_8px_#19f0ff]" />
              <span>{isReady ? "SYS.ONLINE" : "SYS.BOOT // P01"}</span>
            </span>
            <span
              role="status"
              aria-live="polite"
              className="tabular-nums text-[#eaf6ff]"
            >
              SYNC {String(progress).padStart(3, "0")}%
            </span>
          </div>

          {/* 0.3s Hex Avatar Emblem + Slow Orbital Ring */}
          <div className="mt-5 flex justify-center">
            <div className="relative flex h-[96px] w-[96px] items-center justify-center sm:h-[108px] sm:w-[108px]">
              {/* Slow rotating orbital ring */}
              <svg
                viewBox="0 0 108 108"
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-300 ${
                  hexVisible ? "opacity-90" : "opacity-0"
                } ${prefersReduced ? "" : "boot-ring-spin"}`}
              >
                <circle
                  cx="54"
                  cy="54"
                  r="49"
                  fill="none"
                  stroke="#19f0ff"
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                  strokeDasharray="10 7 3 7"
                />
                <circle
                  cx="54"
                  cy="54"
                  r="43"
                  fill="none"
                  stroke="#8b5cf6"
                  strokeOpacity="0.5"
                  strokeWidth="1"
                  strokeDasharray="20 14"
                />
              </svg>

              {/* Same hex polygon as navbar logo frame */}
              <svg
                viewBox="0 0 42 42"
                aria-hidden="true"
                className={`relative z-10 h-[76px] w-[76px] transition-opacity duration-200 sm:h-[84px] sm:w-[84px] ${
                  hexVisible ? "opacity-100" : "opacity-0"
                }`}
              >
                <polygon
                  points="21,2 38,11.5 38,30.5 21,40 4,30.5 4,11.5"
                  fill="#171250"
                  stroke="#19f0ff"
                  strokeWidth="1.4"
                  className={hexVisible && !prefersReduced ? "boot-hex-draw" : ""}
                />
              </svg>

              {/* Pop-in avatar inside hex */}
              <div
                className={`absolute z-20 h-[56px] w-[56px] overflow-hidden rounded-full bg-[#171250] ring-1 ring-[#19f0ff]/60 sm:h-[62px] sm:w-[62px] ${
                  avatarVisible
                    ? prefersReduced
                      ? "opacity-100"
                      : "boot-avatar-pop"
                    : "opacity-0"
                }`}
              >
                <CartoonGamerAvatar
                  variant="head"
                  hasCustomAvatar={hasCustomAvatar}
                  sizes="64px"
                  preload={true}
                  className="h-full w-full scale-[1.25] object-cover object-[50%_16%]"
                />
                {avatarGlitch && !prefersReduced && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[#19f0ff]/45 mix-blend-screen"
                  />
                )}
              </div>
            </div>
          </div>

          {/* 0.6s Single-Line Title + Chromatic Aberration Glitch */}
          <div
            className={`mt-4 text-center transition-opacity duration-200 ${
              titleVisible ? "opacity-100" : "opacity-0"
            }`}
          >
            <h2
              className="font-[family-name:var(--font-orbitron)] relative mx-auto inline-block whitespace-nowrap font-bold tracking-[0.06em] uppercase sm:tracking-[0.12em]"
              style={{ fontSize: "clamp(22px, 4vw, 40px)" }}
            >
              <span className="bg-gradient-to-r from-[#eaf6ff] via-[#19f0ff] to-[#a78bfa] bg-clip-text text-transparent">
                {decodedTitle}
              </span>

              {!prefersReduced && chromaticOn && (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -translate-x-[2px] text-[#ff2e88]/75 mix-blend-screen"
                  >
                    {decodedTitle}
                  </span>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 translate-x-[2px] text-[#19f0ff]/80 mix-blend-screen"
                  >
                    {decodedTitle}
                  </span>
                </>
              )}
            </h2>
          </div>

          {/* 0.8s Sequential Mono Terminal Log (3 lines mobile, 4 lines desktop) */}
          <div className="mt-4 space-y-1.5 border border-[#19f0ff]/15 bg-[#050714]/85 px-3.5 py-3 font-mono text-[11px] sm:text-xs">
            {TERMINAL_LOGS.map((line) => {
              const started = prefersReduced || elapsedMs >= line.startMs || isReady;
              const completed = prefersReduced || elapsedMs >= line.doneMs || isReady;
              const charRatio = prefersReduced
                ? 1
                : Math.min(1, Math.max(0, (elapsedMs - line.startMs) / 280));
              const visibleText = started
                ? line.text.slice(0, Math.ceil(charRatio * line.text.length))
                : "";

              return (
                <div
                  key={line.text}
                  className={`${line.mobile ? "flex" : "hidden sm:flex"} min-h-[18px] items-center justify-between gap-2 transition-opacity duration-150 ${
                    started ? "opacity-100" : "opacity-25"
                  }`}
                >
                  <span className="truncate text-[#9fb2d4]">
                    {started ? visibleText : line.text}
                    {started && !completed && !prefersReduced && (
                      <span
                        aria-hidden="true"
                        className="ml-1 inline-block h-3 w-1.5 animate-pulse bg-[#19f0ff] align-middle"
                      />
                    )}
                  </span>
                  <span
                    className={`shrink-0 text-[10px] font-bold tracking-[0.14em] transition-opacity duration-150 ${
                      completed ? "text-[#19f5b0] opacity-100" : "text-[#8a96b8] opacity-40"
                    }`}
                  >
                    {completed ? "OK" : "..."}
                  </span>
                </div>
              );
            })}
          </div>

          {/* 24-Segment HP Progress Bar + Big Count-Up % */}
          <div className="mt-4">
            <div className="mb-1.5 flex items-baseline justify-between">
              <span className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#8a96b8] uppercase">
                TACTICAL LINK // {siteData.brand}
              </span>
              <span className="font-[family-name:var(--font-orbitron)] text-xl font-bold tracking-wider tabular-nums text-[#19f0ff] sm:text-2xl">
                {progress}%
              </span>
            </div>

            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              aria-label="System boot progress"
              className="grid gap-1 border border-[#19f0ff]/25 bg-[#05060f] p-1"
              style={{ gridTemplateColumns: "repeat(24, minmax(0, 1fr))" }}
            >
              {Array.from({ length: TOTAL_SEGMENTS }).map((_, idx) => {
                const isFilled = idx < filledSegments;
                const isLeading = isFilled && idx === leadingSegmentIdx && progress < 100;
                const segColor =
                  idx < 10
                    ? "bg-[#19f0ff]"
                    : idx < 18
                      ? "bg-[#60a5fa]"
                      : "bg-[#8b5cf6]";

                return (
                  <span
                    key={idx}
                    className={`h-2.5 transition-opacity duration-100 sm:h-3 ${
                      isFilled ? segColor : "bg-[#141a38]"
                    } ${
                      isLeading
                        ? "opacity-100 shadow-[0_0_10px_#19f0ff]"
                        : isFilled
                          ? "opacity-90"
                          : "opacity-45"
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Rotating Tip Line OR Ready Stamp Prompt */}
          <div className="mt-4 flex min-h-[42px] flex-col items-center justify-center text-center">
            {isReady ? (
              <div className="flex flex-col items-center gap-1.5">
                <span
                  className={`clip-tactical-sm inline-flex items-center gap-2 border border-[#19f5b0]/75 bg-[#19f5b0]/15 px-3.5 py-1 font-[family-name:var(--font-orbitron)] text-xs font-bold tracking-[0.18em] text-[#19f5b0] uppercase shadow-[0_0_18px_rgba(25,245,176,0.35)] ${
                    prefersReduced ? "" : "boot-ready-slam"
                  }`}
                >
                  PLAYER 01 READY
                </span>
                <span className="animate-pulse font-mono text-[10px] font-bold tracking-[0.2em] text-[#eaf6ff]/90 uppercase">
                  PRESS ANY KEY // CLICK TO START
                </span>
              </div>
            ) : (
              <p className="font-mono text-[11px] tracking-[0.06em] text-[#8a96b8] transition-opacity duration-200">
                {BOOT_TIPS[tipIndex]}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
