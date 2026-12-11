"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  Backpack,
  Crosshair,
  Flame,
  PackageOpen,
  Shield,
  Sliders,
  Swords,
  Wrench,
  Zap,
} from "lucide-react";
import { siteData } from "@/data";
import {
  ClipRevealHeading,
  ScrambleText,
  TiltCard,
} from "@/components/TacticalPrimitives";
import { useGame } from "@/components/GameContext";

gsap.registerPlugin(ScrollTrigger);

const CATEGORIES = [
  "All",
  "Weapons",
  "Grenades / Abilities",
  "Attachments",
  "Gear",
  "Passives",
];

const GROUP_ICONS = {
  Weapons: Swords,
  "Grenades / Abilities": Flame,
  Attachments: Sliders,
  Gear: Wrench,
  Passives: Shield,
};

// Cool monochrome + ultramarine rarity system (zero warm/rainbow colours)
const RARITY_STYLES = {
  Common: {
    card: "border border-[#8a96b8] bg-[var(--zone-card)] text-[var(--zone-text)]",
    badge: "border border-[#8a96b8]/50 bg-[#1a1d3d] text-[#eaf6ff]",
    icon: "bg-[#05060f] text-[#eaf6ff] border-[#1a1d3d]",
    sub: "text-[var(--zone-muted)]",
    beam: "from-[#8a96b8]/25 via-transparent to-transparent",
    bar: "bg-[#8a96b8]",
    track: "bg-[#1a1d3d]",
    isHolo: false,
  },
  Uncommon: {
    card: "border border-[#19f0ff]/55 bg-[#0b0e24] text-[#eaf6ff]",
    badge: "border border-[#19f0ff]/50 bg-[#19f0ff]/15 text-[#19f0ff]",
    icon: "bg-[#19f0ff]/15 text-[#19f0ff] border-[#19f0ff]/35",
    sub: "text-[#8a96b8]",
    beam: "from-[#19f0ff]/30 via-[#7a3cff]/15 to-transparent",
    bar: "bg-[#19f0ff]",
    track: "bg-[#1a1d3d]",
    isHolo: false,
  },
  Rare: {
    card: "border-2 border-[#7a3cff] bg-[var(--zone-card)] text-[var(--zone-text)] shadow-[0_0_20px_-4px_rgba(122,60,255,0.38)]",
    badge: "bg-[#7a3cff] text-white",
    icon: "bg-[#7a3cff]/20 text-[#7a3cff] border-[#7a3cff]/45",
    sub: "text-[var(--zone-muted)]",
    beam: "from-[#7a3cff]/35 via-[#19f0ff]/12 to-transparent",
    bar: "bg-[#7a3cff]",
    track: "bg-[#1a1d3d]",
    isHolo: false,
  },
  Epic: {
    card: "border border-[#ff2e88]/75 bg-[#05060f] text-[#eaf6ff] shadow-[0_0_22px_-6px_rgba(255,79,163,0.4)]",
    badge: "border border-[#ff2e88]/50 bg-[#ff2e88]/15 text-[#ff2e88]",
    icon: "bg-[#0b0e24] text-[#ff2e88] border-[#ff2e88]/40",
    sub: "text-[#8a96b8]",
    beam: "from-[#ff2e88]/30 via-[#7a3cff]/12 to-transparent",
    bar: "bg-[#ff2e88]",
    track: "bg-[#0b0e24]",
    isHolo: false,
  },
  Legendary: {
    card: "bg-[#05060f] text-[#eaf6ff]",
    badge: "bg-gradient-to-r from-[#7a3cff] via-[#19f0ff] to-[#ff2e88] text-[#05060f]",
    icon: "bg-[#0b0e24] text-[#19f0ff] border-[#19f0ff]/60",
    sub: "text-[#8a96b8]",
    beam: "from-[#19f0ff]/45 via-[#ff2e88]/20 to-transparent",
    bar: "bg-gradient-to-r from-[#7a3cff] via-[#19f0ff] to-[#ff2e88]",
    track: "bg-[#0b0e24]",
    isHolo: true,
  },
};

const RARITY_LEGEND = ["Common", "Uncommon", "Rare", "Epic", "Legendary"];

export function LootZoneSection() {
  const {
    airdropOpened,
    openAirdrop,
    collectSkill,
    collectedSkills,
    playSfx,
    triggerShake,
    scrollToTarget,
    getZoneClass,
    isSectionDark,
  } = useGame();
  const prefersReduced = useReducedMotion();
  const sectionRef = useRef(null);
  const bgWordRef = useRef(null);
  const crateRef = useRef(null);
  const dark = isSectionDark("loot");

  const [activeGroup, setActiveGroup] = useState("All");
  const [equippedLoot, setEquippedLoot] = useState(siteData.skills[0]);
  const [hoverTip, setHoverTip] = useState(null);
  const [equipFlash, setEquipFlash] = useState(false);

  useEffect(() => {
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      if (bgWordRef.current) {
        gsap.to(bgWordRef.current, {
          yPercent: -22,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        });
      }

      if (crateRef.current) {
        gsap.fromTo(
          crateRef.current,
          { y: -48, opacity: 0.2 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            ease: "bounce.out",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 72%",
              once: true,
              onEnter: () => {
                if (!airdropOpened) {
                  triggerShake();
                  openAirdrop();
                }
              },
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [airdropOpened, openAirdrop, prefersReduced, triggerShake]);

  const filtered =
    activeGroup === "All"
      ? siteData.skills
      : siteData.skills.filter((item) => item.group === activeGroup);

  const equippedStyle =
    RARITY_STYLES[equippedLoot.rarity] || RARITY_STYLES.Common;
  const EquippedIcon = GROUP_ICONS[equippedLoot.group] || Backpack;

  const handleEquip = (skill) => {
    setEquippedLoot(skill);
    collectSkill(skill.name);
    setEquipFlash(true);
    setTimeout(() => setEquipFlash(false), 320);
  };

  return (
    <section
      id="loot"
      ref={sectionRef}
      className={`${getZoneClass("loot")} relative z-20 overflow-hidden py-16 transition-colors duration-500 sm:py-24`}
    >
      {/* Parallax Background Outlined Watermark */}
      <div
        ref={bgWordRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-14 left-4 z-0 select-none"
      >
        <span
          className="font-display text-[7rem] leading-none font-bold tracking-widest uppercase italic text-transparent sm:text-[13rem]"
          style={{
            WebkitTextStroke: dark
              ? "2px rgba(255, 255, 255, 0.1)"
              : "2px rgba(10, 10, 15, 0.11)",
          }}
        >
          LOOT
        </span>
      </div>

      {/* Floating Cursor Tooltip on Desktop */}
      {!prefersReduced && hoverTip && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 hidden w-56 border border-[#7a3cff] bg-[#05060f]/95 p-3 text-white shadow-[0_14px_30px_rgba(10,10,15,0.4)] backdrop-blur-md lg:block"
          style={{
            left: Math.min(
              hoverTip.x + 16,
              typeof window !== "undefined" ? window.innerWidth - 240 : hoverTip.x
            ),
            top: hoverTip.y - 16,
          }}
        >
          <p className="text-xs font-bold text-white">{hoverTip.skill.name}</p>
          <p className="text-[10px] font-bold uppercase text-[#19f0ff]">
            {hoverTip.skill.rarity} {"//"} {hoverTip.skill.masteryLabel}
          </p>
          <p className="mt-1 text-[11px] leading-snug text-[#8a96b8]">
            {hoverTip.skill.description}
          </p>
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <ClipRevealHeading>
            <div className="flex items-center gap-3">
              <span className="h-1 w-8 bg-[#7a3cff]" />
              <ScrambleText
                text="SUPPLY DROP // SKILLS"
                className="text-xs font-bold tracking-[0.25em] uppercase text-[var(--zone-accent)]"
              />
            </div>
            <h2 className="font-display velocity-skew mt-2 text-4xl font-bold tracking-wider uppercase italic text-[var(--zone-text)] sm:text-5xl">
              LOOT ZONE
            </h2>
          </ClipRevealHeading>

          {/* Monochrome Airdrop Crate + Single Ultramarine Light Beam */}
          <div ref={crateRef} className="relative">
            {airdropOpened && !prefersReduced && (
              <motion.div
                initial={{ scaleY: 0, opacity: 0.75 }}
                animate={{ scaleY: 1, opacity: 0.2 }}
                transition={{ duration: 0.8 }}
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 left-1/2 h-28 w-16 -translate-x-1/2 origin-bottom bg-gradient-to-t from-[#7a3cff] via-[#19f0ff]/40 to-transparent blur-md"
              />
            )}

            <button
              type="button"
              onClick={() => {
                triggerShake();
                openAirdrop();
              }}
              className={`clip-tactical-sm relative z-10 flex cursor-pointer items-center gap-3 border px-4 py-3 text-left transition-all ${
                airdropOpened
                  ? "border-[#7a3cff] bg-[#05060f] text-[#eaf6ff]"
                  : "border-[#19f0ff] bg-[#0b0e24] text-[#eaf6ff] shadow-[0_12px_28px_-6px_rgba(25,240,255,0.35)]"
              }`}
            >
              <PackageOpen className="h-5 w-5 shrink-0 text-[#19f0ff]" />
              <div>
                <span className="block text-[9px] font-extrabold tracking-widest uppercase text-[#8a96b8]">
                  {airdropOpened ? "CRATE OPENED" : "PARACHUTE DROP"}
                </span>
                <span className="font-display text-xl leading-none font-bold tracking-wider uppercase italic">
                  {airdropOpened ? "BACKPACK UNLOCKED" : "OPEN AIRDROP"}
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Category Filter Tabs + Rarity Legend */}
        <div className="mt-7 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const active = activeGroup === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    playSfx("tick");
                    setActiveGroup(cat);
                  }}
                  className={`clip-tactical-sm cursor-pointer border px-3.5 py-2 text-xs font-bold tracking-wider uppercase transition-colors ${
                    active
                      ? "border-[#7a3cff] bg-[#7a3cff] text-white"
                      : "border-[var(--zone-border)] bg-[var(--zone-card)] text-[var(--zone-muted)] hover:border-[#7a3cff] hover:text-[var(--zone-text)]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Cool-Tone Rarity Legend */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-extrabold tracking-widest uppercase text-[var(--zone-muted)]">
              RARITY:
            </span>
            {RARITY_LEGEND.map((r) => (
              <span
                key={r}
                className={`px-2 py-0.5 text-[9px] font-extrabold tracking-wider uppercase ${RARITY_STYLES[r].badge}`}
              >
                {r}
              </span>
            ))}
          </div>
        </div>

        {/* Backpack Grid + Equipped Loadout Panel */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <motion.div
            layout={!prefersReduced}
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:col-span-8"
          >
            <AnimatePresence mode="popLayout">
              {filtered.map((skill, idx) => {
                const Icon = GROUP_ICONS[skill.group] || Backpack;
                const style = RARITY_STYLES[skill.rarity] || RARITY_STYLES.Common;
                const isEquipped = equippedLoot.name === skill.name;

                const cardInner = (
                  <TiltCard
                    onMouseEnter={(e) =>
                      setHoverTip({ x: e.clientX, y: e.clientY, skill })
                    }
                    onFocus={() => setHoverTip(null)}
                    onClick={() => handleEquip(skill)}
                    className={`clip-tactical-sm group h-full cursor-pointer p-3.5 text-left transition-colors ${style.card} ${
                      isEquipped
                        ? "ring-2 ring-[#7a3cff] ring-offset-2 ring-offset-[var(--zone-bg)]"
                        : ""
                    }`}
                  >
                    {/* Vertical Rarity Light-Beam on Hover */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-0 bottom-0 h-full bg-gradient-to-t opacity-0 transition-opacity duration-300 group-hover:opacity-100 ${style.beam}`}
                    />

                    <div
                      onMouseMove={(e) =>
                        setHoverTip({ x: e.clientX, y: e.clientY, skill })
                      }
                      onMouseLeave={() => setHoverTip(null)}
                      className="relative z-10 flex h-full flex-col justify-between"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex h-8 w-8 items-center justify-center border ${style.icon}`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span
                          className={`px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider uppercase ${style.badge}`}
                        >
                          {skill.rarity}
                        </span>
                      </div>

                      <div className="mt-3">
                        <p className="text-sm font-bold">{skill.name}</p>
                        <p className={`mt-0.5 text-[11px] ${style.sub}`}>
                          {skill.group}
                        </p>
                      </div>

                      <div className={`mt-3 h-1.5 w-full ${style.track}`}>
                        <div
                          className={`h-full ${style.bar}`}
                          style={{ width: `${skill.mastery}%` }}
                        />
                      </div>
                    </div>
                  </TiltCard>
                );

                return (
                  <motion.div
                    key={`${skill.group}-${skill.name}`}
                    layout={!prefersReduced}
                    initial={
                      prefersReduced
                        ? undefined
                        : { opacity: 0, y: -22, scale: 0.86 }
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={
                      prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.85 }
                    }
                    transition={{
                      type: "spring",
                      stiffness: 320,
                      damping: 24,
                      delay: prefersReduced ? 0 : Math.min(idx * 0.015, 0.22),
                    }}
                    className={
                      style.isHolo
                        ? "legendary-holo-border clip-tactical-sm p-[1.5px] shadow-[0_0_24px_-4px_rgba(122,60,255,0.4)]"
                        : undefined
                    }
                  >
                    {cardInner}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>

          {/* Equipped Loadout Panel */}
          <aside className="lg:col-span-4">
            <div
              className={`zone-panel clip-tactical sticky top-24 border-t-2 border-t-[#7a3cff] p-5 transition-all duration-200 sm:p-6 ${
                equipFlash ? "ring-2 ring-[#7a3cff]" : ""
              }`}
            >
              <div className="flex items-center justify-between border-b border-[var(--zone-border)] pb-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-widest uppercase text-[var(--zone-accent)]">
                  <Zap className="h-3.5 w-3.5" />
                  EQUIPPED LOADOUT
                </span>
                <span
                  className={`px-2 py-0.5 text-[10px] font-extrabold tracking-wider uppercase ${equippedStyle.badge}`}
                >
                  {equippedLoot.rarity}
                </span>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <span
                  className={`inline-flex h-12 w-12 shrink-0 items-center justify-center border ${equippedStyle.icon}`}
                >
                  <EquippedIcon className="h-6 w-6" />
                </span>
                <div>
                  <h3 className="text-lg font-bold text-[var(--zone-text)]">
                    {equippedLoot.name}
                  </h3>
                  <p className="text-xs font-semibold uppercase text-[var(--zone-muted)]">
                    {equippedLoot.group} {"//"} {equippedLoot.category}
                  </p>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[var(--zone-muted)]">
                {equippedLoot.description}
              </p>

              <div className="mt-5 border-t border-[var(--zone-border)] pt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold tracking-wider uppercase text-[var(--zone-muted)]">
                    MASTERY METER
                  </span>
                  <span className="font-bold text-[var(--zone-accent)]">
                    {equippedLoot.masteryLabel} ({equippedLoot.mastery}%)
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full bg-[#1a1d3d] p-0.5">
                  <div
                    className="h-full bg-[#7a3cff] transition-all duration-300"
                    style={{ width: `${equippedLoot.mastery}%` }}
                  />
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--zone-muted)]">
                  <span>Click any slot to equip</span>
                  <span className="font-bold text-[var(--zone-accent)]">
                    {collectedSkills.length} EQUIPPED
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* Ping Marker to Rank Push */}
        <div className="mt-10 flex justify-center">
          <a
            href="#rank-push"
            onClick={(e) => {
              e.preventDefault();
              playSfx("tick");
              scrollToTarget("#rank-push");
            }}
            className="zone-panel inline-flex items-center gap-2 px-4 py-1.5 text-xs font-bold tracking-wider uppercase text-[var(--zone-text)] transition-transform hover:-translate-y-0.5 hover:border-[#7a3cff]"
          >
            <Crosshair className="h-3.5 w-3.5 text-[#7a3cff]" />
            <span>Rank Push 140m</span>
            <ArrowDown className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}
