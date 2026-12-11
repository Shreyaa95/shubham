"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useReducedMotion } from "framer-motion";
import { useGame } from "@/components/GameContext";

gsap.registerPlugin(ScrollTrigger);

export function SmoothScrollEngine() {
  const prefersReduced = useReducedMotion();
  const { lenisRef, velocityRef } = useGame();

  useEffect(() => {
    if (prefersReduced) return;

    const lenis = new Lenis({
      lerp: 0.095,
      smoothWheel: true,
      wheelMultiplier: 1,
    });

    lenisRef.current = lenis;

    const updateVelocityCss = (vel) => {
      velocityRef.current = vel;
      const clampedSkew = Math.max(-3.5, Math.min(3.5, vel * 0.14));
      document.documentElement.style.setProperty(
        "--scroll-skew",
        `${clampedSkew.toFixed(2)}deg`
      );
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
      lenis.destroy();
      lenisRef.current = null;
      document.documentElement.style.setProperty("--scroll-skew", "0deg");
    };
  }, [prefersReduced, lenisRef, velocityRef]);

  return null;
}
