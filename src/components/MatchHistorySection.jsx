"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useReducedMotion } from "framer-motion";
import { Award, CheckCircle2, GraduationCap, Lock } from "lucide-react";
import { siteData } from "@/data";
import {
  ClipRevealHeading,
  CountUpNumber,
  ScrambleText,
} from "@/components/TacticalPrimitives";
import { useGame } from "@/components/GameContext";

gsap.registerPlugin(ScrollTrigger);

export function MatchHistorySection() {
  const prefersReduced = useReducedMotion();
  const { getZoneClass, isSectionDark } = useGame();
  const sectionRef = useRef(null);
  const lineRef = useRef(null);
  const bgWordRef = useRef(null);

  const dark = isSectionDark("career");

  useEffect(() => {
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      if (bgWordRef.current) {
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
      }

      if (lineRef.current) {
        gsap.fromTo(
          lineRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 65%",
              end: "bottom 75%",
              scrub: true,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReduced]);

  return (
    <section
      id="career"
      ref={sectionRef}
      className={`${getZoneClass("career")} relative overflow-hidden py-16 transition-colors duration-500 sm:py-24`}
    >
      {/* Parallax Outlined Watermark */}
      <div
        ref={bgWordRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-16 right-4 select-none"
      >
        <span
          className="font-display text-[7rem] leading-none font-bold tracking-widest uppercase italic text-transparent sm:text-[13rem]"
          style={{
            WebkitTextStroke: dark
              ? "1.5px rgba(255, 255, 255, 0.1)"
              : "1.5px rgba(10, 10, 15, 0.16)",
          }}
        >
          CAREER
        </span>
      </div>

      <div className="relative z-10 mx-auto max-w-5xl px-5 sm:px-8">
        <ClipRevealHeading>
          <div className="flex items-center gap-3">
            <span className="h-1 w-8 bg-[#8b5cf6]" />
            <ScrambleText
              text="06 // CAREER HISTORY"
              className="text-xs font-bold tracking-[0.25em] uppercase text-[#00f0ff]"
            />
          </div>
          <h2 className="font-display velocity-skew mt-2 text-4xl font-bold tracking-wider uppercase italic text-[var(--zone-text)] sm:text-5xl">
            CAREER HISTORY
          </h2>
        </ClipRevealHeading>

        {/* Vertical Glowing Timeline with Alternating Left/Right Cards */}
        <div className="relative mt-14">
          {/* Track Background */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 left-4 w-[2px] bg-[var(--zone-border)] md:left-1/2 md:-translate-x-1/2"
          />
          {/* Animated Charging Connector Line Toward Squad Up */}
          <div
            ref={lineRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 left-4 w-[3px] origin-top overflow-hidden bg-gradient-to-b from-[#8b5cf6] via-[#00f0ff] to-[#19f5b0] shadow-[0_0_12px_rgba(0,240,255,0.45)] md:left-1/2 md:-translate-x-1/2"
          >
            {!prefersReduced && (
              <span className="match-line-pulse absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-transparent via-[#ffffff] to-transparent" />
            )}
          </div>

          <div className="space-y-10">
            {siteData.careerHistory.map((item, idx) => {
              const isRight = idx % 2 === 1;
              const Icon = item.isMedal ? Award : GraduationCap;
              const scoreMatch = item.organization.match(/(\d+)%/);

              return (
                <div
                  key={item.id}
                  className="relative grid grid-cols-1 items-center gap-6 pl-12 md:grid-cols-2 md:gap-12 md:pl-0"
                >
                  {/* Center Node / Spinning Medal */}
                  <motion.span
                    initial={
                      prefersReduced
                        ? undefined
                        : item.isMedal
                          ? { scale: 0.5, rotateY: 0 }
                          : { scale: 0.6, opacity: 0 }
                    }
                    whileInView={
                      item.isMedal
                        ? { scale: 1, rotateY: 360 }
                        : { scale: 1, opacity: 1 }
                    }
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.65, ease: "easeOut" }}
                    className={`absolute top-6 left-4 z-10 inline-flex h-9 w-9 -translate-x-1/2 items-center justify-center border-2 md:left-1/2 ${
                      item.isMedal
                        ? "border-[#19f0ff] bg-[#05060f] text-[#19f0ff] shadow-[0_0_16px_rgba(122,60,255,0.45)]"
                        : "border-white/30 bg-[#0b0e24] text-white shadow-[0_0_10px_rgba(122,60,255,0.25)]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </motion.span>

                  {/* Alternating Card Slot */}
                  <motion.div
                    initial={
                      prefersReduced
                        ? undefined
                        : {
                            clipPath: "inset(0 0 100% 0)",
                            x: isRight ? 24 : -24,
                            opacity: 0,
                          }
                    }
                    whileInView={{
                      clipPath: "inset(0 0 0% 0)",
                      x: 0,
                      opacity: 1,
                    }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    className={
                      isRight ? "md:col-start-2" : "md:col-start-1 md:text-right"
                    }
                  >
                    <article
                      className={`zone-panel clip-tactical p-5 sm:p-6 ${
                        item.isMedal ? "border-t-2 border-t-[#19f0ff]" : ""
                      }`}
                    >
                      <div
                        className={`flex flex-wrap items-center gap-2 ${
                          isRight ? "justify-between" : "md:flex-row-reverse md:justify-between"
                        }`}
                      >
                        <span className="border border-[var(--zone-border)] bg-[var(--zone-bg)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--zone-text)]">
                          {item.period}
                        </span>

                        {item.badge === "VICTORY" || item.badge === "COMPLETED" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#05060f] px-2.5 py-0.5 text-[9px] font-extrabold tracking-widest uppercase text-white border border-white/25">
                            <CheckCircle2 className="h-2.5 w-2.5 text-[#19f0ff]" />
                            {item.badge}
                          </span>
                        ) : item.badge === "LOCKED" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#1a1d3d] px-2.5 py-0.5 text-[9px] font-extrabold tracking-widest uppercase text-[#eaf6ff]">
                            <Lock className="h-2.5 w-2.5" />
                            {item.badge}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#19f0ff] px-2.5 py-0.5 text-[9px] font-extrabold tracking-widest uppercase text-[var(--zone-accent)]">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#19f0ff]" />
                            {item.badge}
                          </span>
                        )}
                      </div>

                      <h3 className="mt-3 text-lg font-bold text-[var(--zone-text)]">
                        {item.title}
                      </h3>

                      <p className="mt-1.5 text-sm font-medium text-[var(--zone-muted)]">
                        {scoreMatch ? (
                          <>
                            Score:{" "}
                            <CountUpNumber
                              target={Number(scoreMatch[1])}
                              suffix="%"
                              className="font-display text-2xl font-bold text-[var(--zone-accent)]"
                            />
                          </>
                        ) : (
                          item.organization
                        )}
                      </p>

                      <div className="mt-4 border-t border-[var(--zone-border)] pt-3">
                        <span className="text-xs text-[var(--zone-muted)]">
                          {item.detail}
                        </span>
                      </div>
                    </article>
                  </motion.div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
