"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Copy, Mail, Phone } from "lucide-react";
import { siteData } from "@/data";
import { ClipRevealHeading, ScrambleText } from "@/components/TacticalPrimitives";
import { CartoonGamerAvatar } from "@/components/CartoonGamerAvatar";
import { ContactForm } from "@/components/ContactForm";
import { useGame } from "@/components/GameContext";

gsap.registerPlugin(ScrollTrigger);

const COMMS_STATUS_LABEL = "OPEN FOR COLLABS";

const CHAMFER_CARD_CLIP =
  "polygon(16px 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%, 0 16px)";
const CHAMFER_BTN_CLIP =
  "polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)";
const HEX_CLIP =
  "polygon(25% 3%, 75% 3%, 98% 50%, 75% 97%, 25% 97%, 2% 50%)";

// Max 5 slow ambient floating particles
const AMBIENT_PARTICLES = [
  { top: "16%", left: "10%", dur: "7.8s", delay: "0s", color: "#00f0ff" },
  { top: "28%", left: "88%", dur: "8.9s", delay: "1.4s", color: "#8b5cf6" },
  { top: "64%", left: "18%", dur: "7.2s", delay: "2.2s", color: "#00f0ff" },
  { top: "76%", left: "82%", dur: "9.4s", delay: "0.8s", color: "#ff2e93" },
  { top: "46%", left: "50%", dur: "8.2s", delay: "1.9s", color: "#8b5cf6" },
];

const PLAYER_TAGS = ["Python", "ML", "AI"];

export function SquadUpSection({ hasCustomAvatar = false }) {
  const prefersReduced = useReducedMotion();
  const { getZoneClass, isSectionDark, playSfx } = useGame();
  const dark = isSectionDark("squad-up");

  const sectionRef = useRef(null);
  const bgWordRef = useRef(null);
  const copyTimerRef = useRef(null);

  const [copiedChannel, setCopiedChannel] = useState(null);
  const [isFineDesktop, setIsFineDesktop] = useState(false);

  useEffect(() => {
    const mqPointer = window.matchMedia("(pointer: fine)");
    const mqDesktop = window.matchMedia("(min-width: 768px)");
    const sync = () => setIsFineDesktop(mqPointer.matches && mqDesktop.matches);
    const t = setTimeout(sync, 0);
    mqPointer.addEventListener?.("change", sync);
    mqDesktop.addEventListener?.("change", sync);
    return () => {
      clearTimeout(t);
      mqPointer.removeEventListener?.("change", sync);
      mqDesktop.removeEventListener?.("change", sync);
    };
  }, []);

  useEffect(() => {
    return () => clearTimeout(copyTimerRef.current);
  }, []);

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

  const handleSectionMove = useCallback(
    (e) => {
      if (prefersReduced || !isFineDesktop || !sectionRef.current) return;
      const rect = sectionRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const xPct = (((e.clientX - rect.left) / rect.width) * 100).toFixed(1);
      const yPct = (((e.clientY - rect.top) / rect.height) * 100).toFixed(1);
      sectionRef.current.style.setProperty("--spot-x", `${xPct}%`);
      sectionRef.current.style.setProperty("--spot-y", `${yPct}%`);
    },
    [isFineDesktop, prefersReduced]
  );

  const handleCopy = useCallback(
    async (channelKey, textValue) => {
      playSfx("tick");
      try {
        await navigator.clipboard.writeText(textValue);
        setCopiedChannel(channelKey);
        clearTimeout(copyTimerRef.current);
        copyTimerRef.current = setTimeout(() => setCopiedChannel(null), 2000);
      } catch {
        setCopiedChannel(channelKey);
        clearTimeout(copyTimerRef.current);
        copyTimerRef.current = setTimeout(() => setCopiedChannel(null), 2000);
      }
    },
    [playSfx]
  );

  const channels = [
    {
      key: "email",
      label: "COMMS // EMAIL",
      value: siteData.email,
      href: `mailto:${siteData.email}`,
      icon: Mail,
    },
    {
      key: "phone",
      label: "COMMS // PHONE",
      value: siteData.phone,
      href: `tel:${siteData.phone.replace(/\s+/g, "")}`,
      icon: Phone,
    },
  ];

  return (
    <section
      id="squad-up"
      ref={sectionRef}
      onPointerMove={handleSectionMove}
      style={{ "--spot-x": "70%", "--spot-y": "48%" }}
      className={`${getZoneClass(
        "squad-up"
      )} section-rhythm relative overflow-hidden transition-colors duration-500`}
    >
      {/* Seamless Neon Section Boundary Divider */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-px w-full"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(0, 240, 255, 0.65) 32%, rgba(139, 92, 246, 0.65) 68%, transparent 100%)",
        }}
      />

      {/* Mouse-Following Spotlight Behind Form (Desktop Fine Pointer Only) */}
      {!prefersReduced && isFineDesktop && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(560px circle at var(--spot-x, 70%) var(--spot-y, 48%), rgba(0, 240, 255, 0.1), rgba(139, 92, 246, 0.06) 45%, transparent 74%)",
          }}
        />
      )}

      {/* Max 5 Slow Floating Ambient Particles */}
      {!prefersReduced && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {AMBIENT_PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="missions-particle-float absolute h-1.5 w-1.5 rounded-full"
              style={{
                top: p.top,
                left: p.left,
                backgroundColor: p.color,
                animationDuration: p.dur,
                animationDelay: p.delay,
              }}
            />
          ))}
        </div>
      )}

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

      <div className="relative z-10 mx-auto grid max-w-6xl grid-cols-1 items-start gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-12">
        {/* ================================================================
            LEFT SIDE: COMMS CHANNELS + PLAYER CARD
           ================================================================ */}
        <div className="relative lg:col-span-5">
          {/* Status Chip: Green Pulsing Dot + Editable Constant Label */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 border border-[#00f0ff]/45 bg-[#00f0ff]/10 px-3 py-1 text-[11px] font-extrabold tracking-widest uppercase text-[#00f0ff]">
              <ScrambleText text="07 // SQUAD UP" />
            </div>

            <div
              className="font-orbitron inline-flex items-center gap-2 border border-[#19f5b0]/60 bg-[#19f5b0]/10 px-3 py-1 text-[10px] font-extrabold tracking-[0.16em] text-[#19f5b0] uppercase"
              style={{ clipPath: CHAMFER_BTN_CLIP }}
            >
              <span className="relative flex h-2 w-2">
                {!prefersReduced && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#19f5b0] opacity-75" />
                )}
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#19f5b0]" />
              </span>
              <span>{COMMS_STATUS_LABEL}</span>
            </div>
          </div>

          <ClipRevealHeading>
            <h2 className="font-display velocity-skew mt-4 text-4xl leading-none font-bold tracking-wider uppercase italic text-[var(--zone-text)] sm:text-5xl">
              {siteData.contact.heading}
            </h2>
          </ClipRevealHeading>

          <p className="mt-3 text-xl font-bold text-[#00f0ff] sm:text-2xl">
            {siteData.contact.subHeading}
          </p>

          <p className="mt-2 font-rajdhani text-sm font-medium text-[#b8c4e0] sm:text-base">
            {siteData.tagline}
          </p>

          {/* Comms Channel Cards (Slide-In on Scroll + Click + COPY Toast + Sliding Brackets) */}
          <div className="mt-7 space-y-4">
            {channels.map((ch, idx) => {
              const IconComp = ch.icon;
              const isCopied = copiedChannel === ch.key;

              return (
                <motion.div
                  key={ch.key}
                  initial={prefersReduced ? false : { opacity: 0, x: -24 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{
                    duration: prefersReduced ? 0.1 : 0.45,
                    delay: prefersReduced ? 0 : idx * 0.1,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="group/chan relative flex items-center justify-between gap-3 border border-[#00f0ff]/35 bg-[#070a18]/90 p-4 backdrop-blur-md transition-colors duration-200 hover:border-[#00f0ff] hover:shadow-[0_0_24px_-8px_rgba(0,240,255,0.45)]"
                  style={{ clipPath: CHAMFER_CARD_CLIP }}
                >
                  {/* Slide-In Corner Brackets */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0.5 left-0.5 h-3 w-3 -translate-x-1 -translate-y-1 border-t-2 border-l-2 border-[#00f0ff] opacity-0 transition-all duration-200 group-hover/chan:translate-x-0 group-hover/chan:translate-y-0 group-hover/chan:opacity-100"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0.5 bottom-0.5 h-3 w-3 translate-x-1 translate-y-1 border-r-2 border-b-2 border-[#8b5cf6] opacity-0 transition-all duration-200 group-hover/chan:translate-x-0 group-hover/chan:translate-y-0 group-hover/chan:opacity-100"
                  />

                  <a
                    href={ch.href}
                    onClick={() => playSfx("tick")}
                    className="flex min-w-0 flex-1 items-center gap-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff]"
                  >
                    <span
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-[#00f0ff]/45 bg-[#05060f] text-[#00f0ff]"
                      style={{ clipPath: CHAMFER_BTN_CLIP }}
                    >
                      <IconComp className="h-4 w-4" aria-hidden="true" />
                    </span>

                    <div className="min-w-0">
                      <span className="font-orbitron block text-[9px] font-bold tracking-[0.2em] text-[#8a96b8] uppercase">
                        {ch.label}
                      </span>
                      <span className="mt-0.5 block truncate font-rajdhani text-base font-bold text-[#eaf6ff]">
                        {ch.value}
                      </span>
                    </div>
                  </a>

                  <button
                    type="button"
                    onClick={() => handleCopy(ch.key, ch.value)}
                    aria-label={`Copy ${ch.value}`}
                    className={`font-orbitron inline-flex shrink-0 cursor-pointer items-center gap-1.5 border px-2.5 py-1.5 text-[10px] font-extrabold tracking-wider uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff] ${
                      isCopied
                        ? "border-[#19f5b0] bg-[#19f5b0]/14 text-[#19f5b0]"
                        : "border-[#8b5cf6]/50 bg-[#05060f] text-[#cbd5f5] hover:border-[#00f0ff] hover:text-[#00f0ff]"
                    }`}
                    style={{ clipPath: CHAMFER_BTN_CLIP }}
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3 w-3" aria-hidden="true" />
                        <span>COPIED // GG</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        <span>COPY</span>
                      </>
                    )}
                  </button>
                </motion.div>
              );
            })}
          </div>

          {/* Small PLAYER CARD (Hex Avatar + Name + Tagline + Python/ML/AI Tags + Subtle Shimmer) */}
          <div
            className="relative mt-5 overflow-hidden border border-[#8b5cf6]/45 bg-[#070a18]/92 p-4 backdrop-blur-md"
            style={{ clipPath: CHAMFER_CARD_CLIP }}
          >
            {!prefersReduced && (
              <div
                aria-hidden="true"
                className="missions-foil-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#00f0ff]/12 to-transparent"
              />
            )}

            <div className="relative z-10 flex items-center gap-4">
              {/* Hexagon Avatar Frame */}
              <div className="relative h-14 w-14 shrink-0 bg-gradient-to-br from-[#00f0ff] to-[#8b5cf6] p-[1.5px]" style={{ clipPath: HEX_CLIP }}>
                <div
                  className="h-full w-full overflow-hidden bg-[#171250]"
                  style={{ clipPath: HEX_CLIP }}
                >
                  <CartoonGamerAvatar
                    variant="head"
                    hasCustomAvatar={hasCustomAvatar}
                    sizes="56px"
                    className="h-full w-full scale-[1.22] object-cover object-[50%_16%]"
                  />
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <span className="font-orbitron block text-[9px] font-bold tracking-[0.22em] text-[#00f0ff] uppercase">
                  PLAYER CARD
                </span>
                <p className="font-orbitron truncate text-base font-extrabold tracking-wide text-[#eaf6ff] uppercase">
                  {siteData.name}
                </p>
                <p className="truncate font-rajdhani text-xs font-medium text-[#9aa8c8]">
                  {siteData.tagline}
                </p>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {PLAYER_TAGS.map((tag) => (
                    <span
                      key={tag}
                      className="font-orbitron border border-[#00f0ff]/35 bg-[#05060f] px-2 py-0.5 text-[9px] font-bold tracking-wider text-[#00f0ff] uppercase"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ================================================================
            RIGHT SIDE: SEND SQUAD INVITE FORM
           ================================================================ */}
        <div className="lg:col-span-7">
          <ContactForm />
        </div>
      </div>
    </section>
  );
}
