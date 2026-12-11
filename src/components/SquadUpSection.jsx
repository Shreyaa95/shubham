"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useReducedMotion } from "framer-motion";
import { Mail, Phone } from "lucide-react";
import { siteData } from "@/data";
import { ClipRevealHeading, ScrambleText } from "@/components/TacticalPrimitives";
import { ContactForm } from "@/components/ContactForm";
import { useGame } from "@/components/GameContext";

gsap.registerPlugin(ScrollTrigger);

export function SquadUpSection() {
  const prefersReduced = useReducedMotion();
  const { getZoneClass, isSectionDark } = useGame();
  const dark = isSectionDark("squad-up");
  const sectionRef = useRef(null);
  const bgWordRef = useRef(null);

  useEffect(() => {
    if (prefersReduced || !bgWordRef.current) return;
    const ctx = gsap.context(() => {
      gsap.to(bgWordRef.current, {
        yPercent: -18,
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

  return (
    <section
      id="squad-up"
      ref={sectionRef}
      className={`${getZoneClass("squad-up")} relative overflow-hidden py-16 transition-colors duration-500 sm:py-24`}
    >
      {/* Giant Parallax Watermark */}
      <div
        ref={bgWordRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-10 left-4 select-none"
      >
        <span
          className="font-display text-[7rem] leading-none font-bold tracking-widest uppercase italic text-transparent sm:text-[13rem]"
          style={{
            WebkitTextStroke: dark
              ? "1.5px rgba(255, 255, 255, 0.1)"
              : "1.5px rgba(10, 10, 15, 0.16)",
          }}
        >
          SQUAD UP
        </span>
      </div>

      <div className="relative z-10 mx-auto grid max-w-6xl grid-cols-1 items-start gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:gap-14">
        {/* Left: Giant SQUAD UP? with Looping Radar Pulse & Ping Rings */}
        <div className="relative lg:col-span-6">
          {/* Expanding Radar Ping Rings Behind Heading */}
          {!prefersReduced && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 -left-10 h-64 w-64"
            >
              {[0, 1.1].map((delay) => (
                <motion.span
                  key={delay}
                  initial={{ scale: 0.3, opacity: 0.45 }}
                  animate={{ scale: 1.5, opacity: 0 }}
                  transition={{
                    duration: 2.6,
                    delay,
                    repeat: Infinity,
                    ease: "easeOut",
                  }}
                  className="absolute inset-0 rounded-full border border-[#7a3cff]/40"
                />
              ))}
            </div>
          )}

          <div className="inline-flex items-center gap-2 border border-[#00f0ff]/45 bg-[#00f0ff]/10 px-3 py-1 text-[11px] font-extrabold tracking-widest uppercase text-[#00f0ff]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#19f5b0] shadow-[0_0_8px_rgba(25,245,176,0.65)]" />
            <ScrambleText text="07 // SQUAD UP" />
          </div>

          <ClipRevealHeading>
            <h2 className="font-display velocity-skew mt-4 text-5xl leading-none font-bold tracking-wider uppercase italic text-[var(--zone-text)] sm:text-6xl">
              {siteData.contact.heading}
            </h2>
          </ClipRevealHeading>

          <p className="mt-3 text-xl font-bold text-[var(--zone-accent)] sm:text-2xl">
            {siteData.contact.subHeading}
          </p>

          <p className="mt-3 text-sm text-[var(--zone-muted)] sm:text-base">
            {siteData.tagline}
          </p>

          <div className="mt-8 space-y-4">
            <motion.a
              href={`mailto:${siteData.email}`}
              animate={prefersReduced ? undefined : { y: [-2, 2, -2] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="zone-panel clip-tactical-sm flex items-center gap-4 p-4 transition-colors hover:border-[#7a3cff]"
            >
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-[#7a3cff]/40 bg-[#7a3cff]/20 text-[#19f0ff]">
                <Mail className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <span className="flex items-center gap-2 text-[10px] font-extrabold tracking-widest uppercase text-[var(--zone-muted)]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#7a3cff]" />
                  ONLINE {"//"} EMAIL
                </span>
                <span className="mt-0.5 block truncate text-sm font-bold text-[var(--zone-text)] sm:text-base">
                  {siteData.email}
                </span>
              </div>
            </motion.a>

            <motion.a
              href={`tel:${siteData.phone}`}
              animate={prefersReduced ? undefined : { y: [2, -2, 2] }}
              transition={{ duration: 4.4, repeat: Infinity, ease: "easeInOut" }}
              className="zone-panel clip-tactical-sm flex items-center gap-4 p-4 transition-colors hover:border-[#7a3cff]"
            >
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-[#7a3cff]/40 bg-[#7a3cff]/20 text-[#19f0ff]">
                <Phone className="h-5 w-5" />
              </span>
              <div>
                <span className="flex items-center gap-2 text-[10px] font-extrabold tracking-widest uppercase text-[var(--zone-muted)]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#7a3cff]" />
                  ONLINE {"//"} PHONE
                </span>
                <span className="mt-0.5 block text-sm font-bold text-[var(--zone-text)] sm:text-base">
                  {siteData.phone}
                </span>
              </div>
            </motion.a>
          </div>
        </div>

        {/* Right: SEND SQUAD INVITE Form */}
        <div className="lg:col-span-6">
          <ContactForm />
        </div>
      </div>
    </section>
  );
}
