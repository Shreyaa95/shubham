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
import { Menu, Volume2, VolumeX, X } from "lucide-react";
import { siteData } from "@/data";
import { useGame } from "@/components/GameContext";
import { lockScroll } from "@/lib/scrollLock";
import { CartoonGamerAvatar } from "@/components/CartoonGamerAvatar";

const HUD_TABS = [
  { id: "lobby", label: "LOBBY", hotkey: "1" },
  { id: "profile", label: "PROFILE", hotkey: "2" },
  { id: "loot", label: "LOOT", hotkey: "3" },
  { id: "rank-push", label: "RANKED", hotkey: "4" },
  { id: "missions", label: "MISSIONS", hotkey: "5" },
  { id: "board", label: "BOARD", hotkey: "6" },
  { id: "squad-up", label: "SQUAD", hotkey: "7" },
];

const CHAMFER_MENU_CLIP =
  "polygon(12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%, 0 12px)";
const CHAMFER_BTN_CLIP =
  "polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)";

function useReticlePosition(targetId, containerRef) {
  const [rect, setRect] = useState({ left: 0, width: 0, ready: false });

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const measure = () => {
      const el = container.querySelector(`[data-hud-tab="${targetId}"]`);
      if (!el || container.offsetWidth === 0) {
        setRect((prev) => (prev.ready ? { ...prev, ready: false } : prev));
        return;
      }
      setRect({
        left: el.offsetLeft,
        width: el.offsetWidth,
        ready: true,
      });
    };

    const raf = requestAnimationFrame(measure);
    const ro = new ResizeObserver(measure);
    ro.observe(container);
    window.addEventListener("resize", measure, { passive: true });

    if (document.fonts?.ready) {
      document.fonts.ready.then(measure).catch(() => {});
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", measure);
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
  const [pingMs, setPingMs] = useState(22);
  const [ctaRippleKey, setCtaRippleKey] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const shellRef = useRef(null);
  const navRowRef = useRef(null);
  const xpFillRef = useRef(null);
  const glitchTimerRef = useRef(null);

  const mappedActiveId = useMemo(() => {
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
      setMobileMenuOpen(false);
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

  // Lock scroll via shared ref-counted helper while mobile menu drawer is open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    return lockScroll();
  }, [mobileMenuOpen]);

  // Close mobile HUD drawer on outside click, Escape key, or desktop resize (>= 900px)
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const onPointerDown = (e) => {
      if (shellRef.current && !shellRef.current.contains(e.target)) {
        setMobileMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    const onResize = () => {
      if (window.innerWidth >= 900) {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [mobileMenuOpen]);

  // Thin scroll XP bar under navbar
  useEffect(() => {
    let rafPending = false;
    const syncScroll = () => {
      rafPending = false;
      const sy = window.scrollY;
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

  // Hotkeys 1..7 to scroll to sections cleanly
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
      ref={shellRef}
      id="command-deck-navbar"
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
      className="fixed top-[10px] left-1/2 z-50 mx-auto w-[calc(100%-32px)] max-w-[1200px] -translate-x-1/2 sm:w-[calc(100%-48px)]"
    >
      {/* OUTER CLIPPED NEON GRADIENT SHELL */}
      <div className="hud-chamfer-outer hud-neon-edge relative p-[1.5px]">
        {/* Comet streak along top edge */}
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

        {/* INNER COMPACT PLATE */}
        <div className="hud-chamfer-inner relative px-4 py-[9px] backdrop-blur-xl sm:px-5">
          <div className="flex items-center justify-between gap-4 min-[900px]:gap-8">
            {/* LEFT ZONE: 42px Hex Avatar + SHUBHAM + PLAYER 01 · ONLINE */}
            <a
              href="#lobby"
              onClick={(e) => {
                e.preventDefault();
                jumpToSection("lobby");
              }}
              aria-label="Scroll to top Lobby"
              className="group flex shrink-0 items-center gap-3 focus-visible:ring-2 focus-visible:ring-[#19f0ff] focus-visible:outline-none"
            >
              <div className="relative flex h-[40px] w-[40px] shrink-0 items-center justify-center sm:h-[42px] sm:w-[42px]">
                <svg
                  viewBox="0 0 42 42"
                  aria-hidden="true"
                  className="absolute inset-0 m-auto h-full w-full transition-transform duration-200 group-hover:scale-105"
                >
                  <polygon
                    points="21,2 38,11.5 38,30.5 21,40 4,30.5 4,11.5"
                    fill="#171250"
                    stroke="#19f0ff"
                    strokeWidth="1.6"
                  />
                </svg>

                <div className="relative z-20 h-[30px] w-[30px] overflow-hidden rounded-full bg-[#171250] ring-1 ring-[#19f0ff]/45 sm:h-[32px] sm:w-[32px]">
                  <CartoonGamerAvatar
                    variant="head"
                    hasCustomAvatar={hasCustomAvatar}
                    sizes="32px"
                    preload={true}
                    className="h-full w-full scale-[1.25] object-cover object-[50%_16%]"
                  />
                </div>
              </div>

              <div className="hidden flex-col leading-none sm:flex">
                <span className="whitespace-nowrap text-[15px] font-bold tracking-[0.14em] uppercase text-[#eaf6ff]">
                  {siteData.brand}
                </span>
                <span className="mt-1 inline-flex items-center gap-1.5 whitespace-nowrap text-[10px] font-semibold tracking-[0.12em] uppercase text-[#19f0ff]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#19f0ff] shadow-[0_0_8px_#19f0ff]" />
                  <span>PLAYER 01 · ONLINE</span>
                </span>
              </div>
            </a>

            {/* CENTER ZONE: 7 Slanted Tabs With Thin Dividers (>= 900px) or HUD MENU (< 900px) */}
            <div className="flex min-w-0 items-center justify-center">
              <button
                type="button"
                onClick={() => {
                  playSfx("tick");
                  setMobileMenuOpen((v) => !v);
                }}
                aria-expanded={mobileMenuOpen}
                aria-controls="hud-mobile-drawer"
                aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap border border-[#19f0ff]/55 bg-[#070a18]/90 px-4 py-2 font-orbitron text-[11px] font-bold tracking-[0.14em] uppercase text-[#19f0ff] transition-colors hover:bg-[#19f0ff]/12 focus-visible:ring-2 focus-visible:ring-[#19f0ff] focus-visible:outline-none min-[900px]:hidden"
                style={{ clipPath: CHAMFER_BTN_CLIP }}
              >
                {mobileMenuOpen ? (
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Menu className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>MENU</span>
              </button>

              <nav
                aria-label="Main"
                className="hidden items-center justify-center min-[900px]:flex"
              >
                <div
                  ref={navRowRef}
                  onMouseLeave={() => setHoveredId(null)}
                  className="relative flex items-center gap-0.5 min-[1100px]:gap-1"
                >
                  {/* TARGETING LOCK-ON RETICLE */}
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
                    <span className="absolute top-0 left-0 h-[10px] w-[10px] border-t-2 border-l-2 border-[#19f0ff]" />
                    <span className="absolute top-0 right-0 h-[10px] w-[10px] border-t-2 border-r-2 border-[#19f0ff]" />
                    <span className="absolute bottom-0 left-0 h-[10px] w-[10px] border-b-2 border-l-2 border-[#19f0ff]" />
                    <span className="absolute right-0 bottom-0 h-[10px] w-[10px] border-r-2 border-b-2 border-[#19f0ff]" />
                  </div>

                  {/* SLIDING ACTIVE NEON UNDERLINE */}
                  {activeUnderline.ready && (
                    <span
                      aria-hidden="true"
                      style={{
                        transform: `translate3d(${activeUnderline.left + 6}px, 0, 0)`,
                        width: `${Math.max(12, activeUnderline.width - 12)}px`,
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
                      <div key={tab.id} className="flex items-center gap-0.5 min-[1100px]:gap-1">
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
                          className="relative z-10 flex shrink-0 -skew-x-[16deg] items-center justify-center px-2 py-2 transition-colors focus-visible:ring-2 focus-visible:ring-[#19f0ff] focus-visible:outline-none min-[1180px]:px-3"
                        >
                          <span
                            onAnimationEnd={() => clearTabGlitch(tab.id)}
                            style={{
                              textShadow: isGlitching ? undefined : "none",
                            }}
                            className={`relative inline-flex skew-x-[16deg] items-start gap-0.5 whitespace-nowrap text-[11px] font-bold tracking-[0.09em] uppercase transition-colors min-[1180px]:text-[12px] min-[1180px]:tracking-[0.11em] ${
                              isActive || isTargeted
                                ? "text-[#ffffff]"
                                : "text-[#8a96b8] hover:text-[#eaf6ff]"
                            } ${isGlitching ? "hud-tab-glitch" : ""}`}
                          >
                            <span>{tab.label}</span>
                            <sup
                              aria-hidden="true"
                              className={`text-[9px] leading-none font-bold tabular-nums ${
                                isActive
                                  ? `text-[#00f0ff] ${
                                      prefersReduced ? "" : "animate-pulse"
                                    }`
                                  : isTargeted
                                  ? "text-[#19f0ff]"
                                  : "text-[#8a96b8]/75"
                              }`}
                            >
                              {tab.hotkey}
                            </sup>
                          </span>
                        </a>

                        {index < HUD_TABS.length - 1 && (
                          <span
                            aria-hidden="true"
                            className="h-3.5 w-[1px] shrink-0 -skew-x-[16deg] bg-[#8a96b8]/25"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </nav>
            </div>

            {/* RIGHT ZONE: PING 22MS / FPS 144 + Mute + SQUAD UP */}
            <div className="flex shrink-0 items-center gap-3">
              {/* Telemetry Block */}
              <div
                aria-hidden="true"
                className="hidden items-center gap-3 border-x border-[#8a96b8]/25 px-3 text-[10px] font-semibold tracking-wider uppercase whitespace-nowrap min-[1100px]:flex"
              >
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <div className="flex items-end gap-[2px]">
                    <span className="h-[4px] w-[3px] bg-[#19f0ff]" />
                    <span className="h-[7px] w-[3px] bg-[#19f0ff]" />
                    <span className="h-[10px] w-[3px] bg-[#19f0ff]" />
                    <span className="h-[13px] w-[3px] animate-pulse bg-[#19f0ff] shadow-[0_0_6px_#19f0ff]" />
                  </div>
                  <span className="hidden items-center gap-1 whitespace-nowrap min-[1180px]:inline-flex">
                    <span className="text-[#8a96b8]">PING</span>
                    <span className="font-bold text-[#19f0ff] tabular-nums">
                      {pingMs}ms
                    </span>
                  </span>
                </div>

                <div className="hidden items-center gap-1 whitespace-nowrap border-l border-[#8a96b8]/25 pl-3 min-[1180px]:flex">
                  <span className="text-[#8a96b8]">FPS</span>
                  <span className="font-bold text-[#eaf6ff] tabular-nums">
                    144
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={toggleSound}
                aria-pressed={soundEnabled}
                aria-label={
                  soundEnabled ? "Mute UI sound effects" : "Unmute UI sound effects"
                }
                title={soundEnabled ? "SFX: ON" : "SFX: OFF"}
                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center border border-[#00f0ff]/35 bg-[#070a18]/90 text-[#00f0ff] transition-colors hover:border-[#00f0ff] hover:bg-[#00f0ff]/12 focus-visible:ring-2 focus-visible:ring-[#00f0ff] focus-visible:outline-none min-[900px]:h-8 min-[900px]:w-8"
              >
                {soundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-[#8a96b8]" aria-hidden="true" />
                )}
              </button>

              <a
                href="#squad-up"
                onClick={(e) => {
                  e.preventDefault();
                  if (!prefersReduced) {
                    setCtaRippleKey((k) => k + 1);
                  }
                  jumpToSection("squad-up");
                }}
                className="hud-parallelogram-cta hud-cta-pulse relative inline-flex min-h-[44px] shrink-0 items-center justify-center overflow-hidden bg-gradient-to-r from-[#ff2e93] to-[#8b5cf6] px-4 py-2 text-[11px] font-bold tracking-[0.14em] uppercase whitespace-nowrap text-[#ffffff] transition-transform hover:scale-[1.03] active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-[#00f0ff] focus-visible:outline-none min-[900px]:min-h-0 sm:px-5"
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

      {/* Collapsible HUD Menu Drawer (< 900px) */}
      {mobileMenuOpen && (
        <nav
          id="hud-mobile-drawer"
          aria-label="Mobile sections"
          className="mt-2 border border-[#19f0ff]/45 bg-[#070a18]/96 p-3 backdrop-blur-xl shadow-[0_14px_36px_rgba(0,0,0,0.8)] min-[900px]:hidden"
          style={{ clipPath: CHAMFER_MENU_CLIP }}
        >
          <div className="grid grid-cols-2 gap-2">
            {HUD_TABS.map((tab) => {
              const isActive = mappedActiveId === tab.id;
              return (
                <a
                  key={tab.id}
                  href={`#${tab.id}`}
                  aria-current={isActive ? "page" : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    jumpToSection(tab.id);
                  }}
                  className={`flex min-h-[44px] items-center justify-between gap-2 whitespace-nowrap border px-3 py-2.5 font-orbitron text-[11px] font-bold tracking-[0.14em] uppercase transition-colors ${
                    isActive
                      ? "border-[#19f0ff] bg-[#19f0ff]/14 text-[#19f0ff]"
                      : "border-[#8a96b8]/25 bg-[#05060f] text-[#cbd5f5] hover:border-[#19f0ff]/55"
                  }`}
                  style={{ clipPath: CHAMFER_BTN_CLIP }}
                >
                  <span>{tab.label}</span>
                  <span className="text-[9px] text-[#8a96b8] tabular-nums">
                    0{tab.hotkey}
                  </span>
                </a>
              );
            })}
          </div>
        </nav>
      )}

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
