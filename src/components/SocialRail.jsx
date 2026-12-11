"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { FileText } from "lucide-react";
import { siteData } from "@/data";
import { useGame } from "@/components/GameContext";
import { GitHubIcon, LinkedInIcon } from "@/components/SocialIcons";

function WhatsAppLogoIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      <path d="M9.5 9.5c.3 1.4 1.6 3.1 3.2 4 .5.3 1 .4 1.4.2l.8-.5c.3-.2.7-.1.9.2l.6.9c.2.3.1.7-.2.9-.7.5-1.6.7-2.6.5-2.1-.5-4.3-2.5-5.1-4.6-.4-1-.2-2 .3-2.7.2-.3.6-.4.9-.2l.9.6c.3.2.4.6.2.9l-.4.7c-.1.4-.1.8.1 1.1z" />
    </svg>
  );
}

function isRealExternalUrl(url) {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  return trimmed !== "" && trimmed !== "#";
}

const CHAMFER_NODE_CLIP =
  "polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)";
const CHAMFER_NODE_INNER_CLIP =
  "polygon(7px 0, 100% 0, 100% calc(100% - 7px), calc(100% - 7px) 100%, 0 100%, 0 7px)";

/**
 * Editable left-rail social & quick-dossier items:
 * WhatsApp, LinkedIn, GitHub, Resume.
 */
export const SOCIAL_RAIL_CONFIG = [
  {
    id: "whatsapp",
    name: "WhatsApp",
    href: siteData.links?.whatsapp || "#",
    label: "WHATSAPP // MESSAGE",
    ariaLabel: "Message Shubham Kumar on WhatsApp",
    kind: "external",
    icon: WhatsAppLogoIcon,
    hoverBorderBg: "linear-gradient(135deg, #19f5b0, #00f0ff)",
    hoverGlow: "0 0 14px rgba(25, 245, 176, 0.58)",
    hoverIconClass:
      "group-hover/rail:text-[#19f5b0] group-focus-visible/rail:text-[#19f5b0]",
    tooltipAccentClass: "border-[#19f5b0]/65 text-[#19f5b0]",
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    href: siteData.links?.linkedin || "#",
    label: "LINKEDIN // CONNECT",
    ariaLabel: "Connect with Shubham Kumar on LinkedIn",
    kind: "external",
    icon: LinkedInIcon,
    hoverBorderBg: "linear-gradient(135deg, #3b82f6, #60a5fa)",
    hoverGlow: "0 0 14px rgba(59, 130, 246, 0.65)",
    hoverIconClass:
      "group-hover/rail:text-[#60a5fa] group-focus-visible/rail:text-[#60a5fa]",
    tooltipAccentClass: "border-[#3b82f6]/70 text-[#93c5fd]",
  },
  {
    id: "github",
    name: "GitHub",
    href: siteData.links?.github || "#",
    label: "GITHUB // OPEN",
    ariaLabel: "Open Shubham Kumar GitHub profile",
    kind: "external",
    icon: GitHubIcon,
    hoverBorderBg: "linear-gradient(135deg, #ffffff, #00f0ff)",
    hoverGlow: "0 0 14px rgba(234, 246, 255, 0.55)",
    hoverIconClass:
      "group-hover/rail:text-[#ffffff] group-focus-visible/rail:text-[#ffffff]",
    tooltipAccentClass: "border-[#eaf6ff]/60 text-[#ffffff]",
  },
  {
    id: "resume",
    name: "Resume",
    href: siteData.links?.resume || "/resume.pdf",
    label: "RESUME // DOSSIER",
    ariaLabel: "Open Shubham Kumar Resume Dossier",
    kind: "resume",
    icon: FileText,
    hoverBorderBg: "linear-gradient(135deg, #ff2e93, #8b5cf6)",
    hoverGlow: "0 0 14px rgba(255, 46, 147, 0.58)",
    hoverIconClass:
      "group-hover/rail:text-[#ff2e93] group-focus-visible/rail:text-[#ff2e93]",
    tooltipAccentClass: "border-[#ff2e93]/70 text-[#ff8ac2]",
  },
];

export function SocialRail() {
  const { deployed, playSfx, scrollToTarget, setResumeOpen } = useGame();
  const prefersReduced = useReducedMotion();
  const [entered, setEntered] = useState(false);
  const [footerInView, setFooterInView] = useState(false);

  // Trigger left slide-in after the intro loader clears
  useEffect(() => {
    if (!deployed) {
      const resetTick = setTimeout(() => setEntered(false), 0);
      return () => clearTimeout(resetTick);
    }

    const enterTick = setTimeout(() => setEntered(true), prefersReduced ? 0 : 90);
    return () => clearTimeout(enterTick);
  }, [deployed, prefersReduced]);

  // Fade out smoothly whenever the Victory Footer ("Match Results") enters view
  useEffect(() => {
    const footerEl = document.querySelector("footer");
    if (!footerEl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setFooterInView(entry.isIntersecting && entry.intersectionRatio >= 0.05);
      },
      { threshold: [0, 0.05, 0.2] }
    );

    observer.observe(footerEl);
    return () => observer.disconnect();
  }, []);

  if (!deployed) return null;

  const isRailVisible = entered && !footerInView;

  return (
    <aside
      aria-label="Social links rail"
      aria-hidden={footerInView ? "true" : undefined}
      style={{ top: "max(50%, 240px)" }}
      className={`pointer-events-none fixed left-[12px] z-40 hidden -translate-y-1/2 flex-col items-center transition-opacity duration-300 min-[1100px]:flex min-[1400px]:left-[24px] ${
        footerInView ? "opacity-0" : "opacity-100"
      }`}
    >
      {/* Top Vertical Mono Label */}
      <div
        aria-hidden="true"
        className={`pointer-events-none mb-5 flex h-12 items-center justify-center select-none transition-all duration-300 ${
          isRailVisible ? "translate-x-0 opacity-100" : "-translate-x-3 opacity-0"
        }`}
      >
        <span className="rotate-90 font-mono text-[10px] font-semibold tracking-[0.28em] text-[#8a96b8]/65 uppercase whitespace-nowrap">
          SOCIALS
        </span>
      </div>

      {/* Stacked Angled HUD Icon Buttons */}
      <nav
        aria-label="Quick social links"
        className="pointer-events-none flex flex-col items-center gap-[14px]"
      >
        {SOCIAL_RAIL_CONFIG.map((item, idx) => {
          const IconComponent = item.icon;
          const isResume = item.kind === "resume";
          const hasRealUrl = !isResume && isRealExternalUrl(item.href);
          const staggerDelay = prefersReduced ? "0ms" : `${idx * 70}ms`;

          const buttonClasses = `group/rail relative flex h-[36px] w-[36px] cursor-pointer items-center justify-center transition-all duration-200 hover:-translate-y-0.5 focus-visible:-translate-y-0.5 focus-visible:outline-none min-[1400px]:h-[44px] min-[1400px]:w-[44px] ${
            footerInView ? "pointer-events-none" : "pointer-events-auto"
          }`;

          const innerContent = (
            <>
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 transition-opacity duration-200 ${
                  prefersReduced ? "opacity-50" : "social-rail-idle-breathe"
                } group-hover/rail:opacity-0 group-focus-visible/rail:opacity-0`}
                style={{
                  boxShadow: "0 0 12px rgba(0, 240, 255, 0.42)",
                }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover/rail:opacity-100 group-focus-visible/rail:opacity-100"
                style={{
                  boxShadow: item.hoverGlow,
                }}
              />

              {/* Outer 1px Neon Chamfer Border Shell */}
              <span
                aria-hidden="true"
                className="relative flex h-full w-full items-center justify-center p-[1px] transition-opacity duration-200"
                style={{
                  clipPath: CHAMFER_NODE_CLIP,
                  background: "rgba(0, 240, 255, 0.52)",
                }}
              >
                {!prefersReduced && (
                  <span
                    aria-hidden="true"
                    className="social-rail-idle-breathe pointer-events-none absolute inset-0 bg-[#00f0ff]"
                  />
                )}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover/rail:opacity-100 group-focus-visible/rail:opacity-100"
                  style={{
                    background: item.hoverBorderBg,
                  }}
                />

                {/* Inner Dark Glass Chamfer Plate */}
                <span
                  className="relative z-10 flex h-full w-full items-center justify-center overflow-hidden bg-[rgba(8,12,32,0.88)] text-[#8a96b8] backdrop-blur-md transition-colors duration-200"
                  style={{ clipPath: CHAMFER_NODE_INNER_CLIP }}
                >
                  {!prefersReduced && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 -left-full w-3/4 -skew-x-12 bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-0 transition-all duration-500 group-hover/rail:translate-x-[280%] group-hover/rail:opacity-100 group-focus-visible/rail:translate-x-[280%] group-focus-visible/rail:opacity-100"
                    />
                  )}

                  <IconComponent
                    className={`relative z-10 h-4 w-4 transition-colors duration-200 min-[1400px]:h-[18px] min-[1400px]:w-[18px] ${item.hoverIconClass}`}
                  />
                </span>
              </span>

              {/* Corner Brackets Sliding In on Hover / Keyboard Focus */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-1 -left-1 h-2 w-2 -translate-x-1 -translate-y-1 border-t-[1.5px] border-l-[1.5px] border-[#00f0ff] opacity-0 transition-all duration-200 group-hover/rail:translate-x-0 group-hover/rail:translate-y-0 group-hover/rail:opacity-100 group-focus-visible/rail:translate-x-0 group-focus-visible/rail:translate-y-0 group-focus-visible/rail:opacity-100"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-1 -bottom-1 h-2 w-2 translate-x-1 translate-y-1 border-r-[1.5px] border-b-[1.5px] border-[#00f0ff] opacity-0 transition-all duration-200 group-hover/rail:translate-x-0 group-hover/rail:translate-y-0 group-hover/rail:opacity-100 group-focus-visible/rail:translate-x-0 group-focus-visible/rail:translate-y-0 group-focus-visible/rail:opacity-100"
              />

              {/* Right Slide-Out HUD Tooltip */}
              <span
                role="tooltip"
                className={`clip-tactical-sm pointer-events-none absolute top-1/2 left-[calc(100%+12px)] z-50 -translate-x-2 -translate-y-1/2 border bg-[rgba(7,10,28,0.94)] px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.16em] whitespace-nowrap uppercase opacity-0 shadow-[0_8px_24px_rgba(0,0,0,0.85)] backdrop-blur-md transition-all duration-200 group-hover/rail:translate-x-0 group-hover/rail:opacity-100 group-focus-visible/rail:translate-x-0 group-focus-visible/rail:opacity-100 ${item.tooltipAccentClass}`}
              >
                {item.label}
              </span>
            </>
          );

          return (
            <div
              key={item.id}
              style={{ transitionDelay: isRailVisible ? staggerDelay : "0ms" }}
              className={`pointer-events-none transition-all duration-300 ${
                isRailVisible
                  ? "translate-x-0 opacity-100"
                  : "-translate-x-6 opacity-0"
              }`}
            >
              {isResume ? (
                <button
                  type="button"
                  aria-label={item.ariaLabel}
                  tabIndex={footerInView ? -1 : 0}
                  onClick={() => {
                    playSfx("pickup");
                    setResumeOpen(true);
                  }}
                  className={buttonClasses}
                >
                  {innerContent}
                </button>
              ) : (
                <a
                  href={hasRealUrl ? item.href : "#squad-up"}
                  target={hasRealUrl ? "_blank" : undefined}
                  rel={hasRealUrl ? "noopener noreferrer" : undefined}
                  aria-label={item.ariaLabel}
                  tabIndex={footerInView ? -1 : 0}
                  onClick={(e) => {
                    playSfx("tick");
                    if (!hasRealUrl) {
                      e.preventDefault();
                      scrollToTarget("#squad-up");
                    }
                  }}
                  className={buttonClasses}
                >
                  {innerContent}
                </a>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Thin Vertical Cyan-to-Transparent Line + Slow Downward Pulse */}
      <div
        aria-hidden="true"
        className={`pointer-events-none relative mt-4 h-[72px] w-[1.5px] overflow-hidden transition-all duration-500 ${
          isRailVisible ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
        }`}
        style={{
          background:
            "linear-gradient(180deg, rgba(0, 240, 255, 0.72) 0%, rgba(139, 92, 246, 0.35) 58%, transparent 100%)",
        }}
      >
        {!prefersReduced && (
          <span
            className="social-rail-line-pulse absolute top-0 left-0 h-5 w-full"
            style={{
              background:
                "linear-gradient(180deg, transparent, #00f0ff, #ffffff, transparent)",
            }}
          />
        )}
      </div>
    </aside>
  );
}
