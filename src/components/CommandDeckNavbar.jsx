"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Volume2, VolumeX } from "lucide-react";
import { siteData } from "@/data";
import { useGame } from "@/components/GameContext";
import { CartoonGamerAvatar } from "@/components/CartoonGamerAvatar";

const HUD_TABS = [
  { id: "lobby", label: "LOBBY", hotkey: "1" },
  { id: "profile", label: "PROFILE", hotkey: "2" },
  { id: "loot", label: "LOOT", hotkey: "3" },
  { id: "rank-push", label: "RANKED", hotkey: "4" },
  { id: "missions", label: "MISSIONS", hotkey: "5" },
  { id: "squad-up", label: "SQUAD", hotkey: "6" },
];

function useReticlePosition(targetId, containerRef) {
  const [rect, setRect] = useState({ left: 0, width: 0, ready: false });

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const measure = () => {
      const el = container.querySelector(`[data-hud-tab="${targetId}"]`);
      if (!el) return;
      setRect({
        left: el.offsetLeft,
        width: el.offsetWidth,
        ready: true,
      });
    };

    const raf = requestAnimationFrame(measure);
    const ro = new ResizeObserver(measure);
    ro.observe(container);

    if (document.fonts?.ready) {
      document.fonts.ready.then(measure).catch(() => {});
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [containerRef, targetId]);

  return rect;
}

function isInputFocused(target) {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    target.isContentEditable
  );
}

export function CommandDeckNavbar({ hasCustomAvatar = false }) {
  const prefersReduced = useReducedMotion();
  const {
    activeSection,
    setActiveSection,
    soundEnabled,
    toggleSound,
    playSfx,
    scrollToTarget,
  } = useGame();

  const [hoveredId, setHoveredId] = useState(null);
  const [focusedId, setFocusedId] = useState(null);
  const [glitchId, setGlitchId] = useState(null);
  const [isMini, setIsMini] = useState(false);
  const [pingMs, setPingMs] = useState(24);
  const [ctaRippleKey, setCtaRippleKey] = useState(0);

  const navRowRef = useRef(null);
  const xpFillRef = useRef(null);
  const glitchTimerRef = useRef(null);

  // Map sub-sections so the lock-on reticle highlights the matching tab during scroll
  const mappedActiveId = useMemo(() => {
    if (activeSection === "career") return "missions";
    if (HUD_TABS.some((tab) => tab.id === activeSection)) {
      return activeSection;
    }
    return "lobby";
  }, [activeSection]);

  const targetId = hoveredId || focusedId || mappedActiveId;
  const reticle = useReticlePosition(targetId, navRowRef);
  const activeUnderline = useReticlePosition(mappedActiveId, navRowRef);

  const jumpToSection = useCallback(
    (id) => {
      playSfx("tick");
      setActiveSection(id);
      scrollToTarget(`#${id}`);
    },
    [playSfx, scrollToTarget, setActiveSection]
  );

  const playTabGlitch = useCallback(
    (id) => {
      if (prefersReduced) return;
      clearTimeout(glitchTimerRef.current);
      setGlitchId(id);
      glitchTimerRef.current = setTimeout(() => {
        setGlitchId(null);
      }, 370);
    },
    [prefersReduced]
  );

  const clearTabGlitch = useCallback((id) => {
    clearTimeout(glitchTimerRef.current);
    setGlitchId((cur) => (!id || cur === id ? null : cur));
  }, []);

  useEffect(() => {
    return () => clearTimeout(glitchTimerRef.current);
  }, []);

  // Scroll mini mode (> 60px) + thin scroll XP bar under navbar
  useEffect(() => {
    let rafPending = false;
    const syncScroll = () => {
      rafPending = false;
      const sy = window.scrollY;
      setIsMini(sy > 60);
      if (xpFillRef.current) {
        const docH =
          document.documentElement.scrollHeight - window.innerHeight;
        const pct = docH > 0 ? Math.min(1, Math.max(0, sy / docH)) : 0;
        xpFillRef.current.style.transform = `scaleX(${pct.toFixed(4)})`;
      }
    };
    const onScroll = () => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(syncScroll);
    };
    syncScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Decorative PING jitter between 18 and 33ms every ~1.4s
  useEffect(() => {
    const interval = setInterval(() => {
      setPingMs(18 + Math.floor(Math.random() * 16));
    }, 1400);
    return () => clearInterval(interval);
  }, []);

  // Hotkeys 1..5 to scroll to sections cleanly
  useEffect(() => {
    const onKeyDown = (e) => {
      if (isInputFocused(e.target)) return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      const tab = HUD_TABS.find((t) => t.hotkey === e.key);
      if (tab) {
        e.preventDefault();
        jumpToSection(tab.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [jumpToSection]);

  return (
    <motion.div
      initial={prefersReduced ? false : { scaleX: 0.45, opacity: 0 }}
      animate={{ scaleX: 1, opacity: 1 }}
      transition={
        prefersReduced
          ? { duration: 0 }
          : {
              duration: 0.9,
              ease: [0.22, 1.25, 0.36, 1],
            }
      }
      style={{
        transformOrigin: "center center",
        filter: "drop-shadow(0 0 18px rgba(25, 240, 255, 0.28))",
      }}
      className="fixed bottom-[max(10px,env(safe-area-inset-bottom))] left-1/2 z-50 w-[calc(100%-16px)] max-w-[1180px] -translate-x-1/2 min-[860px]:top-[10px] min-[860px]:bottom-auto"
    >
      {/* OUTER CLIPPED NEON GRADIENT SHELL (1.5px Flowing Border) */}
      <div className="hud-chamfer-outer hud-neon-edge relative p-[1.5px]">
        {/* Comet light running left -> right along the top edge every ~4.5s */}
        {!prefersReduced && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-[18px] left-[18px] z-20 h-[2px] overflow-hidden"
          >
            <div
              className="hud-comet-streak h-full w-28"
              style={{
                background:
                  "linear-gradient(90deg, transparent, #19f0ff, #ffffff, transparent)",
                boxShadow: "0 0 12px #19f0ff",
              }}
            />
          </div>
        )}

        {/* INNER DARK CHAMFERED PLATE */}
        <div
          className={`hud-chamfer-inner relative backdrop-blur-xl transition-[padding] duration-300 ${
            isMini
              ? "px-4 pt-1.5 pb-[6px] min-[860px]:px-5 min-[860px]:pt-1.5 min-[860px]:pb-[6px]"
              : "px-4 pt-1.5 pb-[6px] min-[860px]:px-6 min-[860px]:pt-2 min-[860px]:pb-[9px]"
          }`}
        >
          <div className="flex items-center justify-between gap-2 min-[860px]:gap-4">
            {/* LEFT: 46px Hexagon Emblem + SHUBHAM Tag (Desktop >= 860px) */}
            <a
              href="#lobby"
              onClick={(e) => {
                e.preventDefault();
                jumpToSection("lobby");
              }}
              aria-label="Scroll to top Lobby"
              className="group hidden shrink-0 items-center gap-3 focus-visible:ring-2 focus-visible:ring-[#19f0ff] focus-visible:outline-none min-[860px]:flex"
            >
              {/* 46px Cyan Hexagon Emblem with Cartoon/Photo Avatar */}
              <div className="relative flex h-[46px] w-[46px] shrink-0 items-center justify-center">
                <svg
                  viewBox="0 0 46 46"
                  aria-hidden="true"
                  className="absolute inset-0 m-auto h-[42px] w-[42px] transition-transform duration-200 group-hover:scale-105"
                >
                  <polygon
                    points="23,2 41,12.5 41,33.5 23,44 5,33.5 5,12.5"
                    fill="#171250"
                    stroke="#19f0ff"
                    strokeWidth="1.75"
                  />
                </svg>

                {/* Circular clipped cartoon avatar (r ≈ 17 inside 46px hex) on dark indigo (#171250) */}
                <div className="relative z-20 h-[34px] w-[34px] overflow-hidden rounded-full bg-[#171250] ring-1 ring-[#19f0ff]/45">
                  <CartoonGamerAvatar
                    variant="head"
                    hasCustomAvatar={hasCustomAvatar}
                    sizes="34px"
                    preload={true}
                    className="h-full w-full scale-[1.25] object-cover object-[50%_16%]"
                  />
                </div>
              </div>

              <div className="flex flex-col leading-none">
                <span className="text-sm font-bold tracking-[0.2em] uppercase text-[#eaf6ff]">
                  {siteData.brand}
                </span>
                {!isMini && (
                  <span className="mt-1 inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.14em] uppercase text-[#19f0ff]">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#19f0ff] shadow-[0_0_8px_#19f0ff]" />
                    <span>PLAYER 01 · ONLINE</span>
                  </span>
                )}
              </div>
            </a>

            {/* CENTRE: Slanted Parallelogram Tabs + Lock-On Reticle (Desktop & Mobile) */}
            <nav
              aria-label="Main"
              className="flex min-w-0 flex-1 items-center justify-center"
            >
              <div
                ref={navRowRef}
                onMouseLeave={() => setHoveredId(null)}
                className="relative flex w-full items-center justify-between min-[860px]:w-auto min-[860px]:justify-center"
              >
                {/* TARGETING LOCK-ON RETICLE (Skewed -16deg, 4 Cyan Corner Brackets + Faint Cyan Fill) */}
                <div
                  aria-hidden="true"
                  style={{
                    transform: `translate3d(${reticle.left}px, 0, 0) skewX(-16deg)`,
                    width: `${reticle.width}px`,
                    opacity: reticle.ready ? 1 : 0,
                    transition: prefersReduced
                      ? "none"
                      : "transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1), width 0.45s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.15s ease",
                  }}
                  className="pointer-events-none absolute top-0 bottom-0 left-0 bg-[#19f0ff]/10"
                >
                  {/* Top-Left Corner Bracket */}
                  <span className="absolute top-0 left-0 h-[13px] w-[13px] border-t-2 border-l-2 border-[#19f0ff]" />
                  {/* Top-Right Corner Bracket */}
                  <span className="absolute top-0 right-0 h-[13px] w-[13px] border-t-2 border-r-2 border-[#19f0ff]" />
                  {/* Bottom-Left Corner Bracket */}
                  <span className="absolute bottom-0 left-0 h-[13px] w-[13px] border-b-2 border-l-2 border-[#19f0ff]" />
                  {/* Bottom-Right Corner Bracket */}
                  <span className="absolute right-0 bottom-0 h-[13px] w-[13px] border-r-2 border-b-2 border-[#19f0ff]" />
                </div>

                {/* SLIDING ACTIVE NEON UNDERLINE */}
                {activeUnderline.ready && (
                  <span
                    aria-hidden="true"
                    style={{
                      transform: `translate3d(${activeUnderline.left + 8}px, 0, 0)`,
                      width: `${Math.max(14, activeUnderline.width - 16)}px`,
                      transition: prefersReduced
                        ? "none"
                        : "transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), width 0.42s cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                    className="pointer-events-none absolute bottom-0 left-0 z-20 h-[2px] bg-[#00f0ff] shadow-[0_0_12px_#00f0ff]"
                  />
                )}

                {HUD_TABS.map((tab, index) => {
                  const isActive = mappedActiveId === tab.id;
                  const isTargeted = targetId === tab.id;
                  const isGlitching = glitchId === tab.id;

                  return (
                    <div
                      key={tab.id}
                      className="flex flex-1 items-center min-[860px]:flex-initial"
                    >
                      <a
                        data-hud-tab={tab.id}
                        href={`#${tab.id}`}
                        aria-current={isActive ? "page" : undefined}
                        onMouseEnter={() => {
                          setHoveredId(tab.id);
                          playTabGlitch(tab.id);
                        }}
                        onMouseLeave={() => clearTabGlitch(tab.id)}
                        onFocus={() => {
                          setFocusedId(tab.id);
                          playTabGlitch(tab.id);
                        }}
                        onBlur={() => {
                          setFocusedId(null);
                          clearTabGlitch(tab.id);
                        }}
                        onClick={(e) => {
                          e.preventDefault();
                          setHoveredId(null);
                          setFocusedId(null);
                          clearTabGlitch(tab.id);
                          e.currentTarget.blur();
                          jumpToSection(tab.id);
                        }}
                        className="relative z-10 flex w-full -skew-x-[16deg] items-center justify-center px-1 py-2 transition-colors focus-visible:ring-2 focus-visible:ring-[#19f0ff] focus-visible:outline-none min-[860px]:w-auto min-[860px]:px-3 min-[1024px]:px-3.5 min-[1024px]:pr-4.5"
                      >
                        <span
                          onAnimationEnd={() => clearTabGlitch(tab.id)}
                          style={{
                            textShadow: isGlitching ? undefined : "none",
                          }}
                          className={`relative inline-block skew-x-[16deg] text-[9.5px] font-bold tracking-[0.04em] uppercase transition-colors min-[860px]:text-xs min-[860px]:tracking-[0.14em] ${
                            isActive || isTargeted
                              ? "text-[#ffffff]"
                              : "text-[#8a96b8] hover:text-[#eaf6ff]"
                          } ${isGlitching ? "hud-tab-glitch" : ""}`}
                        >
                          {tab.label}

                          {/* Hotkey 1..5 top-right of label (pulses on active tab) */}
                          <span
                            aria-hidden="true"
                            className={`absolute -top-1.5 -right-2.5 hidden text-[9px] leading-none font-bold tabular-nums min-[860px]:inline-block ${
                              isActive
                                ? `text-[#00f0ff] ${
                                    prefersReduced ? "" : "animate-pulse"
                                  }`
                                : isTargeted
                                ? "text-[#19f0ff]"
                                : "text-[#8a96b8]/70"
                            }`}
                          >
                            {tab.hotkey}
                          </span>
                        </span>
                      </a>

                      {/* Thin vertical divider between skewed tabs */}
                      {index < HUD_TABS.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="h-4 w-[1px] shrink-0 -skew-x-[16deg] bg-[#8a96b8]/25"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </nav>

            {/* RIGHT: Decorative PING/FPS Readouts + SQUAD UP Parallelogram CTA (Desktop >= 860px) */}
            <div className="hidden shrink-0 items-center gap-3 min-[860px]:flex">
              {!isMini && (
                <div
                  aria-hidden="true"
                  className="hidden items-center gap-3 border-r border-[#8a96b8]/25 pr-3 text-[10px] font-semibold tracking-wider uppercase min-[1024px]:flex"
                >
                  {/* Decorative PING + 4 Signal Bars (last blinking) */}
                  <div className="flex items-center gap-1.5">
                    <div className="flex items-end gap-[2px]">
                      <span className="h-[5px] w-[3px] bg-[#19f0ff]" />
                      <span className="h-[8px] w-[3px] bg-[#19f0ff]" />
                      <span className="h-[11px] w-[3px] bg-[#19f0ff]" />
                      <span className="h-[14px] w-[3px] animate-pulse bg-[#19f0ff] shadow-[0_0_6px_#19f0ff]" />
                    </div>
                    <span className="text-[#8a96b8]">PING</span>
                    <span className="font-bold text-[#19f0ff] tabular-nums">
                      {pingMs}ms
                    </span>
                  </div>

                  {/* Decorative FPS 144 */}
                  <div className="flex items-center gap-1 border-l border-[#8a96b8]/25 pl-3">
                    <span className="text-[#8a96b8]">FPS</span>
                    <span className="font-bold text-[#eaf6ff] tabular-nums">
                      144
                    </span>
                  </div>
                </div>
              )}

              {/* Mute / Unmute UI Tick Sound Toggle (Default OFF) */}
              <button
                type="button"
                onClick={toggleSound}
                aria-pressed={soundEnabled}
                aria-label={
                  soundEnabled ? "Mute UI sound effects" : "Unmute UI sound effects"
                }
                title={soundEnabled ? "SFX: ON" : "SFX: OFF"}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-[#00f0ff]/35 bg-[#070a18]/90 text-[#00f0ff] transition-colors hover:border-[#00f0ff] hover:bg-[#00f0ff]/12 focus-visible:ring-2 focus-visible:ring-[#00f0ff] focus-visible:outline-none"
              >
                {soundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-[#8a96b8]" aria-hidden="true" />
                )}
              </button>

              {/* Slanted Parallelogram SQUAD UP CTA With Click Ripple */}
              <a
                href="#squad-up"
                onClick={(e) => {
                  e.preventDefault();
                  if (!prefersReduced) {
                    setCtaRippleKey((k) => k + 1);
                  }
                  jumpToSection("squad-up");
                }}
                className="hud-parallelogram-cta hud-cta-pulse relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-r from-[#ff2e93] to-[#8b5cf6] px-5 py-2 text-xs font-bold tracking-[0.16em] uppercase text-[#ffffff] transition-transform hover:scale-[1.03] active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-[#00f0ff] focus-visible:outline-none"
              >
                {!prefersReduced && (
                  <span
                    aria-hidden="true"
                    className="hud-cta-shine pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                  />
                )}
                {!prefersReduced && ctaRippleKey > 0 && (
                  <span
                    key={ctaRippleKey}
                    aria-hidden="true"
                    className="hud-cta-ripple pointer-events-none absolute inset-0 rounded-full bg-white/40"
                  />
                )}
                <span className="relative z-10 whitespace-nowrap">
                  SQUAD UP
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Thin XP Scroll Progress Bar Directly Under Navbar */}
      <div
        aria-hidden="true"
        className="mx-auto mt-1 h-[2px] w-[calc(100%-40px)] overflow-hidden rounded-full bg-[#00f0ff]/15"
      >
        <div
          ref={xpFillRef}
          className="h-full w-full origin-left bg-gradient-to-r from-[#00f0ff] via-[#8b5cf6] to-[#ff2e93]"
          style={{
            transform: "scaleX(0)",
            boxShadow: "0 0 8px rgba(0, 240, 255, 0.6)",
          }}
        />
      </div>
    </motion.div>
  );
}
