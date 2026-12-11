"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { useGame } from "@/components/GameContext";

export function TacticalBackdrop() {
  const prefersReduced = useReducedMotion();
  const { activeSection, isSectionDark, velocityRef } = useGame();
  const canvasRef = useRef(null);
  const spotlightRef = useRef(null);
  const mouseRef = useRef({ x: -999, y: -999, active: false });
  const darkActive = isSectionDark(activeSection);
  const darkRef = useRef(darkActive);
  const activeSectionRef = useRef(activeSection);

  useEffect(() => {
    darkRef.current = darkActive;
    activeSectionRef.current = activeSection;
  }, [darkActive, activeSection]);

  useEffect(() => {
    if (prefersReduced) return;
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (!fine || window.innerWidth < 768) return;

    const onMove = (e) => {
      mouseRef.current = { x: e.clientX, y: e.clientY, active: true };
      if (spotlightRef.current) {
        spotlightRef.current.style.opacity = "1";
        spotlightRef.current.style.transform = `translate3d(${e.clientX - 220}px, ${e.clientY - 220}px, 0)`;
      }
    };

    const onLeave = () => {
      mouseRef.current.active = false;
      if (spotlightRef.current) {
        spotlightRef.current.style.opacity = "0";
      }
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [prefersReduced]);

  // 60fps monochrome + ultramarine living canvas
  useEffect(() => {
    if (prefersReduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const isMobile = width < 768;
    const count = isMobile ? 22 : 52;

    const particles = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1 + (i % 3) * 0.75,
      vx: (Math.random() - 0.5) * 0.3,
      vy: -(0.22 + Math.random() * 0.5),
      alpha: 0.25 + Math.random() * 0.5,
      isAccent: i % 5 === 0,
      isStreak: i % 6 === 0,
    }));

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);

    const render = () => {
      if (document.hidden) {
        animId = requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      if (
        activeSectionRef.current === "lobby" ||
        activeSectionRef.current === "profile" ||
        activeSectionRef.current === "loot" ||
        activeSectionRef.current === "rank-push"
      ) {
        animId = requestAnimationFrame(render);
        return;
      }

      const isDark = darkRef.current;
      const gridStep = isMobile ? 64 : 56;
      const mouse = mouseRef.current;
      const scrollBoost = Math.min(4, Math.abs(velocityRef.current || 0) * 0.08);

      ctx.strokeStyle = "rgba(154, 160, 200, 0.055)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = 0; gx < width; gx += gridStep) {
        const shift = mouse.active ? (gx - mouse.x) * 0.006 : 0;
        ctx.moveTo(gx + shift, 0);
        ctx.lineTo(gx + shift, height);
      }
      for (let gy = 0; gy < height; gy += gridStep) {
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
      }
      ctx.stroke();

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy - scrollBoost;

        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 18000 && distSq > 4) {
            const dist = Math.sqrt(distSq);
            const force = (135 - dist) / 135;
            p.x += (dx / dist) * force * 2.0;
            p.y += (dy / dist) * force * 2.0;
          }
        }

        if (p.y < -12) {
          p.y = height + 12;
          p.x = Math.random() * width;
        } else if (p.y > height + 12) {
          p.y = -12;
        }
        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;

        ctx.globalAlpha = p.alpha;
        if (isDark) {
          ctx.fillStyle = p.isAccent
            ? i % 3 === 0
              ? "#19f0ff"
              : i % 3 === 1
                ? "#7a3cff"
                : "#ff2e88"
            : i % 2 === 0
              ? "#eaf6ff"
              : "#8a96b8";
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          if (p.isStreak) {
            ctx.strokeStyle = "#19f0ff";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x, p.y + 10);
            ctx.stroke();
          } else {
            ctx.fillStyle = p.isAccent ? "#7a3cff" : "#8a96b8";
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * 0.85, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.globalAlpha = 1;

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
    };
  }, [prefersReduced, velocityRef]);

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
      >
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

        {/* Soft Ultramarine Spotlight on Dark / Subtle Blue-Grey Shadow on Light */}
        {!prefersReduced && (
          <div
            ref={spotlightRef}
            className="pointer-events-none fixed top-0 left-0 hidden h-[440px] w-[440px] rounded-full opacity-0 transition-opacity duration-300 md:block"
            style={{
              background:
                "radial-gradient(circle, rgba(122, 60, 255, 0.14) 0%, rgba(25, 240, 255, 0.06) 42%, transparent 72%)",
              willChange: "transform",
            }}
          />
        )}
      </div>

      {/* Subtle scanline + grey-tone film grain overlay (opacity <= 6%) */}
      <div
        aria-hidden="true"
        className="film-grain pointer-events-none fixed inset-0 z-30 opacity-[0.055]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(to bottom, transparent 0 3px, rgba(0, 240, 255, 0.45) 3px 4px), radial-gradient(rgba(138, 150, 184, 0.4) 1px, transparent 0)",
          backgroundSize: "100% 4px, 4px 4px",
        }}
      />
    </>
  );
}
