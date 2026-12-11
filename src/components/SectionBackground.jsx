"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

// Hero faint code characters behind/inside giant word (Hero stays identical)
const HERO_CODE_GLYPHS = [
  { char: "0", style: { top: "14%", left: "10%" }, delay: "0s", dur: "6.8s" },
  { char: "1", style: { top: "22%", left: "26%" }, delay: "1.3s", dur: "7.4s" },
  { char: "λ", style: { top: "17%", left: "44%" }, delay: "2.1s", dur: "6.4s" },
  { char: "Σ", style: { top: "24%", left: "62%" }, delay: "0.7s", dur: "7.8s" },
  { char: "0", style: { top: "16%", left: "80%" }, delay: "1.9s", dur: "6.9s" },
  { char: "1", style: { top: "48%", left: "16%" }, delay: "2.6s", dur: "7.2s" },
  { char: "Σ", style: { top: "54%", left: "35%" }, delay: "0.4s", dur: "6.5s" },
  { char: "λ", style: { top: "52%", left: "58%" }, delay: "1.7s", dur: "7.6s" },
  { char: "0", style: { top: "46%", left: "74%" }, delay: "2.9s", dur: "6.7s" },
  { char: "1", style: { top: "58%", left: "88%" }, delay: "1.1s", dur: "7.1s" },
];

// About/Profile calm margin-only code glyphs (<= 6, max 0.12 opacity, outside text blocks)
const PROFILE_MARGIN_GLYPHS = [
  { char: "0", style: { top: "18%", left: "1.5%" }, delay: "0s", dur: "9s" },
  { char: "λ", style: { top: "52%", left: "1.8%" }, delay: "2s", dur: "10s" },
  { char: "1", style: { bottom: "16%", left: "1.5%" }, delay: "4s", dur: "9.5s" },
  { char: "Σ", style: { top: "20%", right: "1.5%" }, delay: "1s", dur: "9.5s" },
  { char: "1", style: { top: "54%", right: "1.8%" }, delay: "3s", dur: "10s" },
  { char: "0", style: { bottom: "18%", right: "1.5%" }, delay: "5s", dur: "9s" },
];

/**
 * Page-level continuous grid, radial color glows, cursor spotlight & vignette
 * rendered once behind Hero (#lobby) and About (#profile) so there is zero seam
 * across the boundary.
 */
export function SeamlessBackdrop() {
  const prefersReduced = useReducedMotion();
  const rootRef = useRef(null);
  const [isFinePointer, setIsFinePointer] = useState(false);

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

  const interactive = !prefersReduced && isFinePointer;

  useEffect(() => {
    if (!interactive || !rootRef.current) return;
    const node = rootRef.current;

    const onMove = (e) => {
      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 900;
      const gpx = (e.clientX / vw - 0.5) * 2;
      const gpy = (e.clientY / vh - 0.5) * 2;
      node.style.setProperty("--gpx", gpx.toFixed(3));
      node.style.setProperty("--gpy", gpy.toFixed(3));
      node.style.setProperty("--gcx", `${e.clientX.toFixed(1)}px`);
      node.style.setProperty("--gcy", `${e.clientY.toFixed(1)}px`);
    };

    const onLeave = () => {
      node.style.setProperty("--gpx", "0");
      node.style.setProperty("--gpy", "0");
      node.style.setProperty("--gcx", "-500px");
      node.style.setProperty("--gcy", "-500px");
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [interactive]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[2] overflow-hidden bg-[#05060f]"
      style={{
        "--gpx": "0",
        "--gpy": "0",
        "--gcx": "-500px",
        "--gcy": "-500px",
      }}
    >
      {/* Continuous 56px Square Cyan Grid (~5.5% opacity) with subtle pulse */}
      <div
        className={`absolute inset-0 ${!prefersReduced ? "aaa-grid-pulse" : ""}`}
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(0, 240, 255, 0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(0, 240, 255, 0.055) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />

      {/* Soft Violet-Blue Radial Glow (shifts ~10px with pointer parallax on desktop) */}
      <div
        className="absolute top-[16%] right-[4%] h-[560px] w-[560px] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(122, 60, 255, 0.36) 0%, rgba(25, 240, 255, 0.12) 48%, transparent 74%)",
          translate: interactive
            ? "calc(var(--gpx, 0) * 10px) calc(var(--gpy, 0) * 10px)"
            : "none",
          transition: interactive ? "translate 0.22s ease-out" : "none",
        }}
      />

      {/* Secondary Faint Cyan Radial Glow (bottom-left counterweight, ~10px parallax) */}
      <div
        className="absolute bottom-[10%] left-[6%] h-[420px] w-[420px] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(25, 240, 255, 0.12) 0%, rgba(122, 60, 255, 0.08) 46%, transparent 72%)",
          translate: interactive
            ? "calc(var(--gpx, 0) * -10px) calc(var(--gpy, 0) * -10px)"
            : "none",
          transition: interactive ? "translate 0.22s ease-out" : "none",
        }}
      />

      {/* Soft Cursor Spotlight Behind Content (Desktop Fine Pointer Only) */}
      {interactive && (
        <div
          className="fixed top-0 left-0 h-[420px] w-[420px] rounded-full opacity-90"
          style={{
            transform:
              "translate3d(calc(var(--gcx, -500px) - 210px), calc(var(--gcy, -500px) - 210px), 0)",
            background:
              "radial-gradient(circle, rgba(25, 240, 255, 0.09) 0%, rgba(122, 60, 255, 0.07) 42%, transparent 72%)",
          }}
        />
      )}

      {/* Shared Edge Vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 84% 82% at 50% 50%, transparent 48%, rgba(2, 3, 10, 0.65) 100%)",
        }}
      />
    </div>
  );
}

/**
 * Shared section background layer (neon streaks, faint code chars 0 1 λ Σ,
 * and ONE giant outlined word).
 * - hero mode (`variant="hero"`): exact original Hero sizing, opacity, & parallax
 * - about mode (`variant="about"`): subtle, upper-aligned, unclipped at 1920/1440/1280/390,
 *   bottom-fading mask, margin-only <=6 glyphs, zero parallax.
 */
export function SectionBackground({
  word,
  variant = "about",
  paused = false,
  interactiveParallax = false,
}) {
  const prefersReduced = useReducedMotion();
  const [isFinePointer, setIsFinePointer] = useState(false);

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

  const isHero = variant === "hero";
  const parallaxActive = Boolean(!prefersReduced && isFinePointer && interactiveParallax);
  const pauseAnimations = Boolean(paused || prefersReduced);
  const glyphs = isHero ? HERO_CODE_GLYPHS : PROFILE_MARGIN_GLYPHS;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-0 overflow-hidden ${
        pauseAnimations ? "about-paused" : ""
      }`}
    >
      {/* Occasional Diagonal Neon Light Streaks (subtle in About too, behind everything) */}
      {!prefersReduced && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <span
            className="hero-light-streak-1 absolute top-0 left-0 h-[1.5px] w-72 bg-gradient-to-r from-transparent via-[#19f0ff] to-transparent"
            style={{
              opacity: isHero ? 1 : 0.45,
              boxShadow: "0 0 12px rgba(25, 240, 255, 0.45)",
            }}
          />
          {isHero && (
            <span
              className="hero-light-streak-2 absolute top-1/4 left-0 h-[1.5px] w-64 bg-gradient-to-r from-transparent via-[#ff2e88] to-transparent"
              style={{ boxShadow: "0 0 12px rgba(255, 46, 136, 0.4)" }}
            />
          )}
        </div>
      )}

      {/* Faint Code Characters (Hero uses full field; About <=6 in far left/right margins only) */}
      <div
        className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${
          isHero ? "" : "hidden xl:block"
        }`}
      >
        {glyphs.map((g, idx) => (
          <span
            key={idx}
            className="profile-glyph-float font-display absolute text-xs font-bold text-[#19f0ff]"
            style={{
              ...g.style,
              animationDelay: g.delay,
              animationDuration: g.dur,
              opacity: isHero ? 0.14 : 0.1,
            }}
          >
            {g.char}
          </span>
        ))}
      </div>

      {/* ONE Giant Outlined Word */}
      <div
        className={`pointer-events-none absolute inset-x-0 z-0 flex justify-center overflow-hidden select-none ${
          isHero
            ? "top-[24%] lg:top-[18%]"
            : "top-6 sm:top-8 lg:top-10"
        }`}
        style={
          isHero
            ? undefined
            : {
                maskImage:
                  "linear-gradient(to bottom, #000 35%, transparent 90%)",
                WebkitMaskImage:
                  "linear-gradient(to bottom, #000 35%, transparent 90%)",
              }
        }
      >
        <span
          data-bg-word={word}
          className="font-display leading-[0.85] font-bold tracking-[0.06em] whitespace-nowrap uppercase italic text-transparent"
          style={{
            fontSize: isHero
              ? "clamp(6rem, 25vw, 23rem)"
              : "clamp(3.3rem, 15vw, 17rem)",
            WebkitTextStroke: isHero
              ? "1.5px rgba(25, 240, 255, 0.2)"
              : "1.5px rgba(25, 240, 255, 0.09)",
            translate: parallaxActive
              ? "calc(var(--px, 0) * -20px) calc(var(--py, 0) * -14px)"
              : "none",
            transition: parallaxActive ? "translate 0.18s ease-out" : "none",
          }}
        >
          {word}
        </span>
      </div>
    </div>
  );
}
