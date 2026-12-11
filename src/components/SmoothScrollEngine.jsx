"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useReducedMotion } from "framer-motion";
import { useGame } from "@/components/GameContext";
import {
  isScrollLocked,
  registerLenis,
  unregisterLenis,
} from "@/lib/scrollLock";

gsap.registerPlugin(ScrollTrigger);

function isTouchDevice() {
  if (typeof window === "undefined") return true;
  if (window.matchMedia?.("(pointer: coarse)")?.matches) return true;
  if (window.matchMedia?.("(hover: none)")?.matches) return true;
  if (
    navigator.maxTouchPoints > 0 &&
    !window.matchMedia?.("(pointer: fine)")?.matches
  ) {
    return true;
  }
  return false;
}

export function SmoothScrollEngine() {
  const prefersReduced = useReducedMotion();
  const pathname = usePathname();
  const { lenisRef, velocityRef } = useGame();

  useEffect(() => {
    const html = document.documentElement;
    const isAdminRoute = Boolean(pathname?.startsWith("/admin"));

    if (prefersReduced || isAdminRoute || isTouchDevice()) {
      lenisRef.current = null;
      unregisterLenis();
      html.classList.remove("lenis", "lenis-smooth", "lenis-stopped", "lenis-scrolling");
      html.style.setProperty("--scroll-skew", "0deg");
      return;
    }

    if (lenisRef.current) return;

    const lenis = new Lenis({
      lerp: 0.095,
      smoothWheel: true,
      syncTouch: false,
      wheelMultiplier: 1,
    });

    lenisRef.current = lenis;
    registerLenis(lenis);

    if (isScrollLocked()) {
      lenis.stop();
    }

    const updateVelocityCss = (vel) => {
      velocityRef.current = vel;
      const clampedSkew = Math.max(-3.5, Math.min(3.5, vel * 0.14));
      html.style.setProperty("--scroll-skew", `${clampedSkew.toFixed(2)}deg`);
    };

    lenis.on("scroll", (e) => {
      ScrollTrigger.update();
      updateVelocityCss(e.velocity || 0);
    });

    const tick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      unregisterLenis(lenis);
      lenis.destroy();
      lenisRef.current = null;
      html.classList.remove("lenis", "lenis-smooth", "lenis-stopped", "lenis-scrolling");
      html.style.setProperty("--scroll-skew", "0deg");
    };
  }, [prefersReduced, pathname, lenisRef, velocityRef]);

  return null;
}
