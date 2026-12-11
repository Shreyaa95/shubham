"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useGame } from "@/components/GameContext";
import { CartoonGamerAvatar } from "@/components/CartoonGamerAvatar";

function easeInOutCubic(x) {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function ScrollAvatarBridge({
  hasCustomAvatar = false,
  customHeroCutout = "",
}) {
  const prefersReduced = useReducedMotion();
  const { deployed, heroSlotRef, aboutSlotRef, setAvatarDocked, aboutPhotoUrl } =
    useGame();
  const hasCustomAboutPhoto = Boolean(aboutPhotoUrl && aboutPhotoUrl !== "/avatar.png");

  const fixedWrapperRef = useRef(null);
  const tiltWrapperRef = useRef(null);
  const foilRef = useRef(null);
  const trailRef = useRef(null);
  const heroLayerRef = useRef(null);
  const aboutLayerRef = useRef(null);
  const rafPendingRef = useRef(false);
  const lastDockedRef = useRef(false);
  const progressRef = useRef(0);
  const pointerFineRef = useRef(false);
  const [measuredOnce, setMeasuredOnce] = useState(false);

  const updatePosition = useCallback(() => {
    rafPendingRef.current = false;
    if (prefersReduced) return;

    const heroEl = heroSlotRef.current;
    const aboutEl = aboutSlotRef.current;
    const fixedEl = fixedWrapperRef.current;
    if (!heroEl || !aboutEl || !fixedEl) return;

    const heroRect = heroEl.getBoundingClientRect();
    const aboutRect = aboutEl.getBoundingClientRect();
    if (heroRect.width === 0 || aboutRect.width === 0) return;

    const vh = window.innerHeight || 900;
    const scrollY = window.scrollY;
    const aboutCenterDocY = aboutRect.top + scrollY + aboutRect.height / 2;
    const totalFlight = Math.max(120, aboutCenterDocY - vh / 2);

    const progress = Math.min(1, Math.max(0, scrollY / totalFlight));
    progressRef.current = progress;
    const eased = easeInOutCubic(progress);

    const x = heroRect.left + (aboutRect.left - heroRect.left) * eased;
    const y = heroRect.top + (aboutRect.top - heroRect.top) * eased;
    const width = heroRect.width + (aboutRect.width - heroRect.width) * eased;

    // Subtle mid-flight tilt, slight scale bump & faint cyan/violet glow trail
    const arc = Math.sin(eased * Math.PI);
    const rotateDeg = -8 * arc;
    const scale = 1 + 0.06 * arc;

    fixedEl.style.width = `${width.toFixed(2)}px`;
    fixedEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(
      2
    )}px, 0) rotate(${rotateDeg.toFixed(2)}deg) scale(${scale.toFixed(4)})`;

    if (trailRef.current) {
      trailRef.current.style.opacity = `${(0.32 * arc).toFixed(3)}`;
      trailRef.current.style.transform = `translate3d(${(-12 * arc).toFixed(
        1
      )}px, ${(-14 * arc).toFixed(1)}px, 0)`;
    }

    // Settle interactive hero 3D tilt back to flat once scroll flight starts
    if (progress > 0.08 && tiltWrapperRef.current) {
      const weight = Math.max(0, 1 - (progress - 0.08) * 4);
      if (weight <= 0) {
        tiltWrapperRef.current.style.transform =
          "perspective(900px) rotateY(0deg) rotateX(0deg)";
        if (foilRef.current) foilRef.current.style.opacity = "0";
      }
    }

    // Drive hero fade-out & about frame glow via CSS vars (zero React scroll re-renders)
    const lobbySection = document.getElementById("lobby");
    if (lobbySection) {
      lobbySection.style.setProperty(
        "--hero-fade",
        Math.min(1, progress * 1.55).toFixed(3)
      );
    }

    const profileSection = document.getElementById("profile");
    if (profileSection) {
      profileSection.style.setProperty(
        "--card-charge",
        Math.min(1, progress * 1.1).toFixed(3)
      );
    }

    const holoOpacity =
      progress >= 0.72 ? Math.min(1, (progress - 0.72) / 0.26) : 0;
    fixedEl.style.setProperty("--holo-opacity", holoOpacity.toFixed(3));

    // Smoothly crossfade only when a custom Admin About photo override is active
    const morph = hasCustomAboutPhoto
      ? Math.min(1, Math.max(0, (progress - 0.52) / 0.42))
      : 0;
    if (heroLayerRef.current) {
      heroLayerRef.current.style.opacity = (1 - morph).toFixed(3);
    }
    if (aboutLayerRef.current) {
      aboutLayerRef.current.style.opacity = morph.toFixed(3);
    }

    const isDocked = progress >= 0.98;
    if (isDocked !== lastDockedRef.current) {
      lastDockedRef.current = isDocked;
      setAvatarDocked(isDocked);
    }

    if (!measuredOnce) {
      setMeasuredOnce(true);
    }
  }, [aboutSlotRef, heroSlotRef, measuredOnce, prefersReduced, setAvatarDocked]);

  const scheduleMeasure = useCallback(() => {
    if (rafPendingRef.current) return;
    rafPendingRef.current = true;
    requestAnimationFrame(updatePosition);
  }, [updatePosition]);

  // Restore responsive 3D mouse tilt & holographic foil inside Hero (desktop fine-pointer only)
  useEffect(() => {
    if (prefersReduced) return;
    const mq = window.matchMedia("(pointer: fine)");
    pointerFineRef.current = mq.matches;

    const onPointerMove = (e) => {
      if (!pointerFineRef.current || !tiltWrapperRef.current) return;
      if (progressRef.current > 0.2) return;

      const lobby = document.getElementById("lobby");
      if (!lobby) return;
      const rect = lobby.getBoundingClientRect();
      if (rect.bottom < 0) return;

      const px = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const py = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      const weight = Math.max(0, 1 - progressRef.current * 5);

      const ry = (px * 7 * weight).toFixed(2);
      const rx = (py * -5 * weight).toFixed(2);
      const tx = (px * 12 * weight).toFixed(1);
      const ty = (py * 8 * weight).toFixed(1);

      tiltWrapperRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0) perspective(900px) rotateY(${ry}deg) rotateX(${rx}deg)`;

      if (foilRef.current) {
        const mx = (((e.clientX - rect.left) / rect.width) * 100).toFixed(1);
        const my = (((e.clientY - rect.top) / rect.height) * 100).toFixed(1);
        foilRef.current.style.opacity = `${(0.45 * weight).toFixed(2)}`;
        foilRef.current.style.background = `radial-gradient(240px circle at ${mx}% ${my}%, rgba(25, 240, 255, 0.34), rgba(122, 60, 255, 0.22) 38%, rgba(255, 46, 136, 0.14) 62%, transparent 78%)`;
      }
    };

    const onPointerLeave = () => {
      if (tiltWrapperRef.current) {
        tiltWrapperRef.current.style.transform =
          "translate3d(0px, 0px, 0) perspective(900px) rotateY(0deg) rotateX(0deg)";
      }
      if (foilRef.current) {
        foilRef.current.style.opacity = "0";
      }
    };

    window.addEventListener("mousemove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    return () => {
      window.removeEventListener("mousemove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
    };
  }, [prefersReduced]);

  useEffect(() => {
    if (prefersReduced) return;

    const initialTimer = requestAnimationFrame(updatePosition);
    const onScroll = () => scheduleMeasure();
    const onResize = () => scheduleMeasure();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    let ro = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(scheduleMeasure);
      if (heroSlotRef.current) ro.observe(heroSlotRef.current);
      if (aboutSlotRef.current) ro.observe(aboutSlotRef.current);
    }

    if (document.fonts?.ready) {
      document.fonts.ready.then(scheduleMeasure).catch(() => {});
    }

    return () => {
      cancelAnimationFrame(initialTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      ro?.disconnect();
    };
  }, [aboutSlotRef, heroSlotRef, prefersReduced, scheduleMeasure, updatePosition]);

  if (prefersReduced) return null;

  return (
    <div
      ref={fixedWrapperRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[35] aspect-square origin-center transition-opacity duration-300"
      style={{
        willChange: "transform, width, opacity",
        opacity: deployed && measuredOnce ? 1 : 0,
      }}
    >
      {/* Subtle faint cyan/violet flight glow trail (visible ONLY mid-flight) */}
      <div
        ref={trailRef}
        className="pointer-events-none absolute inset-[8%] -z-10 rounded-full opacity-0"
        style={{
          background:
            "radial-gradient(ellipse 68% 74% at 50% 48%, rgba(25, 240, 255, 0.34) 0%, rgba(122, 60, 255, 0.28) 54%, transparent 78%)",
          willChange: "transform, opacity",
        }}
      />

      {/* Spring Landing + Gentle Floating Bob + Interactive Hero 3D Tilt */}
      <motion.div
        initial={{ opacity: 0, y: -90, scale: 0.92 }}
        animate={
          deployed
            ? { opacity: 1, y: 0, scale: 1 }
            : { opacity: 0, y: -90, scale: 0.92 }
        }
        transition={{
          type: "spring",
          stiffness: 135,
          damping: 12,
          mass: 1.05,
        }}
        className="h-full w-full"
      >
        <motion.div
          animate={{ y: [0, -9, 0] }}
          transition={{
            duration: 3.6,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="h-full w-full"
        >
          <div
            ref={tiltWrapperRef}
            className="relative h-full w-full transition-transform duration-150 ease-out"
          >
            {/* Soft radial mask on avatar edges + very faint docked scanline overlay */}
            <div
              className="holo-avatar-scanlines relative h-full w-full overflow-hidden"
              style={{
                filter:
                  "drop-shadow(-6px 0 14px rgba(25, 240, 255, 0.32)) drop-shadow(6px 0 14px rgba(122, 60, 255, 0.28))",
                maskImage:
                  "radial-gradient(ellipse 74% 78% at 50% 46%, #000000 58%, rgba(0, 0, 0, 0.55) 78%, transparent 98%)",
                WebkitMaskImage:
                  "radial-gradient(ellipse 74% 78% at 50% 46%, #000000 58%, rgba(0, 0, 0, 0.55) 78%, transparent 98%)",
              }}
            >
              <div
                ref={heroLayerRef}
                className="relative h-full w-full"
                style={{ opacity: 1 }}
              >
                <CartoonGamerAvatar
                  variant="character"
                  hasCustomAvatar={hasCustomAvatar}
                  customSrc={customHeroCutout}
                  sizes="(max-width: 1024px) 340px, 520px"
                  preload={true}
                  onLoad={scheduleMeasure}
                  className="h-full w-full object-contain object-bottom"
                />
              </div>

              {hasCustomAboutPhoto && (
                <div
                  ref={aboutLayerRef}
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                  style={{ opacity: 0 }}
                >
                  <Image
                    src={aboutPhotoUrl}
                    alt="Shubham Kumar profile portrait"
                    fill
                    sizes="(max-width: 1024px) 340px, 440px"
                    className="h-full w-full object-cover object-[50%_18%] contrast-[1.06] saturate-[1.08]"
                  />
                  {/* Subtle stylized rim lighting tint to harmonize with 3D hologram pod */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "radial-gradient(circle at 22% 35%, rgba(0, 240, 255, 0.16), transparent 52%), radial-gradient(circle at 80% 45%, rgba(139, 92, 246, 0.18), transparent 54%)",
                    }}
                  />
                </div>
              )}

              {/* Subtle Holographic Foil Shine Over Avatar in Hero */}
              <div
                ref={foilRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-0 mix-blend-color-dodge transition-opacity duration-200"
              />
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
