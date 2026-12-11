"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Compass, Layers, Loader2 } from "lucide-react";
import { AVATAR_PATH } from "@/data";
import { getSkills } from "../../data/skills";
import { useGame } from "@/components/GameContext";
import { SectionBackground } from "@/components/SectionBackground";

const CX = 500;
const CY = 500;
const DECRYPT_CHARS = ["#", "@", "$", "%", "0", "1"];

const CHAMFER_PANEL_CLIP =
  "polygon(16px 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%, 0 16px)";
const CHAMFER_CHIP_CLIP =
  "polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)";

const ACCENTS = {
  cyan: "#00f0ff",
  blue: "#5b8cff",
  violet: "#8b5cf6",
};

const RARITY_STYLES = {
  legendary: {
    border: "rgba(255, 213, 74, 0.72)",
    bg: "rgba(255, 213, 74, 0.1)",
    text: "#ffd54a",
  },
  epic: {
    border: "rgba(139, 92, 246, 0.72)",
    bg: "rgba(139, 92, 246, 0.14)",
    text: "#c4b5fd",
  },
  rare: {
    border: "rgba(0, 240, 255, 0.65)",
    bg: "rgba(0, 240, 255, 0.1)",
    text: "#00f0ff",
  },
  common: {
    border: "rgba(138, 150, 184, 0.45)",
    bg: "rgba(138, 150, 184, 0.08)",
    text: "#cbd5f5",
  },
};

function polarToXY(r, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Number((CX + r * Math.cos(rad)).toFixed(2)),
    y: Number((CY + r * Math.sin(rad)).toFixed(2)),
  };
}

function sectorPath(rInner, rOuter, startDeg, endDeg) {
  const p1 = polarToXY(rOuter, startDeg);
  const p2 = polarToXY(rOuter, endDeg);
  const p3 = polarToXY(rInner, endDeg);
  const p4 = polarToXY(rInner, startDeg);
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  return `M ${p1.x} ${p1.y} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${p2.x} ${p2.y} L ${p3.x} ${p3.y} A ${rInner} ${rInner} 0 ${largeArc} 0 ${p4.x} ${p4.y} Z`;
}

function arcPath(r, startDeg, endDeg, reverse = false) {
  const from = reverse ? endDeg : startDeg;
  const to = reverse ? startDeg : endDeg;
  const p1 = polarToXY(r, from);
  const p2 = polarToXY(r, to);
  const sweep = reverse ? 0 : 1;
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  return `M ${p1.x} ${p1.y} A ${r} ${r} 0 ${largeArc} ${sweep} ${p2.x} ${p2.y}`;
}

function getMonogram(name) {
  if (!name || name === "?") return "?";
  const clean = name.replace(/[^a-zA-Z0-9]/g, "");
  return (clean.slice(0, 2) || name.slice(0, 2)).toUpperCase();
}

function computeUnlockedCounts(branches) {
  let unlocked = 0;
  let total = 0;
  for (const branch of branches) {
    for (const group of branch.groups) {
      if (Array.isArray(group.items)) {
        if (group.items.length === 0) {
          total += 3;
        } else {
          for (const item of group.items) {
            total += 1;
            if (item.status === "active" || item.status === "learning") {
              unlocked += 1;
            }
          }
        }
      } else {
        total += 1;
        if (group.status === "active" || group.status === "learning") {
          unlocked += 1;
        }
      }
    }
  }
  return { unlocked, total };
}

function PanelGroupWatermark({ icon, name, color }) {
  switch (icon) {
    case "code":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className="h-36 w-36" aria-hidden="true">
          <polyline points="8 6 2 12 8 18" />
          <polyline points="16 6 22 12 16 18" />
          <line x1="14" y1="4" x2="10" y2="20" />
        </svg>
      );
    case "layers":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className="h-36 w-36" aria-hidden="true">
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 12 12 17 22 12" />
          <polyline points="2 17 12 22 22 17" />
        </svg>
      );
    case "chart":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className="h-36 w-36" aria-hidden="true">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
          <line x1="2" y1="20" x2="22" y2="20" />
        </svg>
      );
    case "brain":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className="h-36 w-36" aria-hidden="true">
          <circle cx="12" cy="5" r="2.2" />
          <circle cx="5.5" cy="12" r="2.2" />
          <circle cx="18.5" cy="12" r="2.2" />
          <circle cx="12" cy="19" r="2.2" />
          <line x1="10.4" y1="6.7" x2="7.1" y2="10.3" />
          <line x1="13.6" y1="6.7" x2="16.9" y2="10.3" />
          <line x1="7.1" y1="13.7" x2="10.4" y2="17.3" />
          <line x1="16.9" y1="13.7" x2="13.6" y2="17.3" />
          <circle cx="12" cy="12" r="1.5" fill={color} stroke="none" />
        </svg>
      );
    case "pen":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className="h-36 w-36" aria-hidden="true">
          <path d="M12 19l7-7 3 3-7 7-3-3z" />
          <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
          <circle cx="11" cy="11" r="1.6" />
        </svg>
      );
    case "film":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className="h-36 w-36" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <line x1="7" y1="4" x2="7" y2="20" />
          <line x1="17" y1="4" x2="17" y2="20" />
          <polygon points="10.5 9.5 14.5 12 10.5 14.5" fill={color} stroke="none" />
        </svg>
      );
    default:
      return (
        <span
          className="font-orbitron text-[88px] leading-none font-black select-none"
          style={{ color }}
        >
          {getMonogram(name)}
        </span>
      );
  }
}

function SvgGroupGlyph({ icon, name, x, y, muted = false }) {
  const color = muted ? "rgba(138, 150, 184, 0.3)" : "#eaf6ff";
  const tx = x - 12;
  const ty = y - 12;

  switch (icon) {
    case "code":
      return (
        <g transform={`translate(${tx}, ${ty})`} stroke={color} strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="8 6 2 12 8 18" />
          <polyline points="16 6 22 12 16 18" />
          <line x1="14" y1="4" x2="10" y2="20" />
        </g>
      );
    case "layers":
      return (
        <g transform={`translate(${tx}, ${ty})`} stroke={color} strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 12 12 17 22 12" />
          <polyline points="2 17 12 22 22 17" />
        </g>
      );
    case "chart":
      return (
        <g transform={`translate(${tx}, ${ty})`} stroke={color} strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
          <line x1="2" y1="20" x2="22" y2="20" />
        </g>
      );
    case "brain":
      return (
        <g transform={`translate(${tx}, ${ty})`} stroke={color} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="5" r="2.2" />
          <circle cx="5.5" cy="12" r="2.2" />
          <circle cx="18.5" cy="12" r="2.2" />
          <circle cx="12" cy="19" r="2.2" />
          <line x1="10.4" y1="6.7" x2="7.1" y2="10.3" />
          <line x1="13.6" y1="6.7" x2="16.9" y2="10.3" />
          <line x1="7.1" y1="13.7" x2="10.4" y2="17.3" />
          <line x1="16.9" y1="13.7" x2="13.6" y2="17.3" />
          <circle cx="12" cy="12" r="1.5" fill={color} stroke="none" />
        </g>
      );
    case "pen":
      return (
        <g transform={`translate(${tx}, ${ty})`} stroke={color} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 19l7-7 3 3-7 7-3-3z" />
          <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
          <circle cx="11" cy="11" r="1.6" />
        </g>
      );
    case "film":
      return (
        <g transform={`translate(${tx}, ${ty})`} stroke={color} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <line x1="7" y1="4" x2="7" y2="20" />
          <line x1="17" y1="4" x2="17" y2="20" />
          <polygon points="10.5 9.5 14.5 12 10.5 14.5" fill={color} stroke="none" />
        </g>
      );
    default:
      return (
        <text
          x={x}
          y={y}
          textAnchor="middle"
          dominantBaseline="central"
          fill={color}
          className="font-orbitron select-none"
          fontSize="16"
          fontWeight="700"
        >
          {getMonogram(name)}
        </text>
      );
  }
}

function useDecryptText(
  targetText,
  trigger,
  { duration = 500, delay = 0, disabled = false } = {}
) {
  const [displayText, setDisplayText] = useState(targetText);
  const playedRef = useRef(false);

  useEffect(() => {
    if (disabled || !trigger || playedRef.current) return;
    playedRef.current = true;

    let rafId = 0;
    let delayTimer = null;
    let lastSwap = 0;

    const startDecode = () => {
      const startTime = performance.now();
      const length = targetText.length;

      const tick = (now) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);

        if (progress >= 1) {
          setDisplayText(targetText);
          return;
        }

        if (now - lastSwap >= 32) {
          lastSwap = now;
          const lockedCount = Math.floor(progress * length);
          let next = "";
          for (let i = 0; i < length; i += 1) {
            const ch = targetText[i];
            if (ch === " " || ch === ".") {
              next += ch;
            } else if (i < lockedCount) {
              next += ch;
            } else {
              next +=
                DECRYPT_CHARS[
                  (i + Math.floor(elapsed / 45)) % DECRYPT_CHARS.length
                ];
            }
          }
          setDisplayText(next);
        }

        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
    };

    if (delay > 0) {
      delayTimer = setTimeout(startDecode, delay);
    } else {
      startDecode();
    }

    return () => {
      if (delayTimer) clearTimeout(delayTimer);
      cancelAnimationFrame(rafId);
    };
  }, [delay, disabled, duration, targetText, trigger]);

  return disabled ? targetText : displayText;
}

function useCountUp(target, trigger, disabled) {
  const [val, setVal] = useState(0);
  const playedRef = useRef(false);

  useEffect(() => {
    if (disabled) {
      const t = setTimeout(() => setVal(target), 0);
      return () => clearTimeout(t);
    }
    if (!trigger || playedRef.current) return;
    playedRef.current = true;

    const startTime = performance.now();
    const duration = 760;
    let rafId = 0;

    const step = (now) => {
      const p = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(eased * target));
      if (p < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setVal(target);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [disabled, target, trigger]);

  return disabled ? target : val;
}

const OUTER_TICKS = Array.from({ length: 72 }, (_, idx) => {
  const angle = -90 + idx * 5;
  const isMajor = idx % 6 === 0;
  const p1 = polarToXY(466, angle);
  const p2 = polarToXY(isMajor ? 479 : 473, angle);
  return { id: idx, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, isMajor };
});

export function SkillReactorSection({
  skillsData: initialSkillsData = null,
  hasCustomAvatar = false,
}) {
  const prefersReduced = useReducedMotion();
  const { playSfx, scrollToTarget } = useGame();
  const rawUid = useId().replace(/:/g, "");

  const [skillsData, setSkillsData] = useState(initialSkillsData);
  const [viewMode, setViewMode] = useState("orbit");
  const [viewSwitchTick, setViewSwitchTick] = useState(0);
  const [selectedLoadoutId, setSelectedLoadoutId] = useState(null);
  const [inView, setInView] = useState(false);
  const [ignited, setIgnited] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [hasTappedMobile, setHasTappedMobile] = useState(false);
  const [hoveredGroupId, setHoveredGroupId] = useState(null);
  const [pinnedGroupId, setPinnedGroupId] = useState(null);
  const [autoScanIdx, setAutoScanIdx] = useState(0);
  const [wheelHovered, setWheelHovered] = useState(false);
  const [resumeAfterLeave, setResumeAfterLeave] = useState(true);
  const [hoveredGem, setHoveredGem] = useState(null);

  const sectionRef = useRef(null);
  const resumeTimerRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    fetch("/api/skills", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (mounted && data?.skills?.branches) {
          setSkillsData(data.skills);
        }
      })
      .catch(() => {
        if (!skillsData) {
          getSkills().then((loaded) => {
            if (mounted) setSkillsData(loaded);
          });
        }
      });
    return () => {
      mounted = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 899px)");
    const sync = () => setIsMobile(mq.matches);
    const t = setTimeout(sync, 0);
    mq.addEventListener?.("change", sync);
    return () => {
      clearTimeout(t);
      mq.removeEventListener?.("change", sync);
    };
  }, []);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setIgnited(true);
      },
      { threshold: 0.3 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const orderedBranches = useMemo(() => {
    if (!skillsData?.branches) return [];
    return [...skillsData.branches].sort((a, b) => a.order - b.order);
  }, [skillsData]);

  const counts = useMemo(
    () => computeUnlockedCounts(orderedBranches),
    [orderedBranches]
  );

  const wheelLayout = useMemo(() => {
    const branches = [];
    const groups = [];
    const totalGroups = orderedBranches.reduce(
      (sum, b) => sum + b.groups.length,
      0
    );
    const totalBranches = orderedBranches.length;
    if (totalGroups === 0 || totalBranches === 0) {
      return { branches, groups };
    }

    const branchGap = 3;
    const groupGap = 1.5;
    const gapsTotal =
      totalBranches * branchGap +
      Math.max(0, totalGroups - totalBranches) * groupGap;
    const unit = (360 - gapsTotal) / totalGroups;

    let cursorDeg = -90 + branchGap / 2;
    let gemRunningIndex = 0;

    orderedBranches.forEach((branch, bIdx) => {
      const accentHex = ACCENTS[branch.accent] || ACCENTS.cyan;
      const branchStart = cursorDeg;
      const bCount = branch.groups.length;
      const branchSpan = bCount * unit + Math.max(0, bCount - 1) * groupGap;
      const branchEnd = branchStart + branchSpan;
      const branchMid = (branchStart + branchEnd) / 2;
      const reverseText = Math.sin((branchMid * Math.PI) / 180) > 0.01;

      branches.push({
        id: branch.id,
        title: branch.title,
        accent: branch.accent,
        accentHex,
        startDeg: branchStart,
        endDeg: branchEnd,
        sweepDeg: branchSpan,
        ringAPath: sectorPath(150, 195, branchStart, branchEnd),
        textArcId: `ringA-arc-${rawUid}-${branch.id}`,
        textArcPath: arcPath(172.5, branchStart + 2, branchEnd - 2, reverseText),
        staggerMs: 120 + bIdx * 80,
      });

      branch.groups.forEach((group, gIdx) => {
        const gStart = cursorDeg;
        const gEnd = gStart + unit;
        const gMid = (gStart + gEnd) / 2;
        const rad = (gMid * Math.PI) / 180;
        const cosM = Math.cos(rad);
        const sinM = Math.sin(rad);

        const isEmptyItems =
          Array.isArray(group.items) && group.items.length === 0;
        const sourceItems = isEmptyItems
          ? [
              { name: "?", status: "locked" },
              { name: "?", status: "locked" },
              { name: "?", status: "locked" },
            ]
          : group.items || [];

        const padDeg = Math.min(5.5, unit * 0.14);
        const usableDeg = Math.max(8, unit - padDeg * 2);
        const arcLenR1 = ((usableDeg * Math.PI) / 180) * 372;
        const maxRow1 = Math.max(1, Math.floor(arcLenR1 / 38));

        const gems = [];
        const hasTwoRows = sourceItems.length > maxRow1;
        const row1 = hasTwoRows
          ? sourceItems.slice(0, maxRow1)
          : sourceItems;
        const row2 = hasTwoRows ? sourceItems.slice(maxRow1) : [];

        const placeRow = (list, radius, staggerHalf) => {
          const n = list.length;
          if (n === 0) return;
          list.forEach((item, idx) => {
            const frac =
              n === 1
                ? 0.5
                : staggerHalf
                ? (idx + 0.5) / n
                : idx / (n - 1);
            const deg = gStart + padDeg + frac * usableDeg;
            const stemStart = polarToXY(320, deg);
            const gemPos = polarToXY(radius, deg);
            const stemEnd = polarToXY(radius - 15, deg);
            gems.push({
              key: `${group.id}-gem-${gemRunningIndex}`,
              name: isEmptyItems ? "Tools coming soon" : item.name,
              status: item.status,
              icon: item.icon,
              isPlaceholder: isEmptyItems,
              monogram: isEmptyItems ? "?" : getMonogram(item.name),
              cx: gemPos.x,
              cy: gemPos.y,
              stem: {
                x1: stemStart.x,
                y1: stemStart.y,
                x2: stemEnd.x,
                y2: stemEnd.y,
              },
              popDelayMs: 680 + gemRunningIndex * 25,
            });
            gemRunningIndex += 1;
          });
        };

        placeRow(row1, 372, false);
        placeRow(row2, 410, true);

        const hasGems = gems.length > 0;
        const reverseLabelArc = sinM > 0.01;
        const curvedLabelArcId = `group-label-arc-${rawUid}-${group.id}`;
        const curvedLabelR = hasTwoRows ? 442 : 416;
        const labelPt = polarToXY(348, gMid);

        let textAnchor = "middle";
        if (cosM > 0.18) textAnchor = "start";
        else if (cosM < -0.18) textAnchor = "end";

        const progressPct = Math.max(0, Math.min(100, group.progress ?? 0));
        const chargeEndDeg = gStart + (progressPct / 100) * unit;
        const chargeDotPt = polarToXY(320, chargeEndDeg);

        groups.push({
          ...group,
          flatIndex: groups.length,
          branchId: branch.id,
          branchTitle: branch.title,
          accent: branch.accent,
          accentHex,
          startDeg: gStart,
          endDeg: gEnd,
          midDeg: gMid,
          popDx: Number((cosM * 8).toFixed(2)),
          popDy: Number((sinM * 8).toFixed(2)),
          sectorD: sectorPath(210, 320, gStart, gEnd),
          legendaryArcD:
            group.tier === "legendary"
              ? arcPath(321, gStart + 0.5, gEnd - 0.5, false)
              : null,
          chargeSectorD:
            group.status === "learning" && progressPct > 0
              ? sectorPath(210, 320, gStart, chargeEndDeg)
              : null,
          chargeDotPt,
          glyphPt: polarToXY(265, gMid),
          hasGems,
          curvedLabelArcId,
          curvedLabelPath: hasGems
            ? arcPath(curvedLabelR, gStart + 2, gEnd - 2, reverseLabelArc)
            : null,
          labelPt,
          labelTextAnchor: textAnchor,
          gems,
          isEmptyItems,
          staggerMs: 360 + groups.length * 80,
        });

        cursorDeg = gEnd + (gIdx === bCount - 1 ? branchGap : groupGap);
      });
    });

    return { branches, groups };
  }, [orderedBranches, rawUid]);

  const inspectedGroup = useMemo(() => {
    const groups = wheelLayout.groups;
    if (groups.length === 0) return null;
    if (pinnedGroupId) {
      const found = groups.find((g) => g.id === pinnedGroupId);
      if (found) return found;
    }
    if (hoveredGroupId) {
      const found = groups.find((g) => g.id === hoveredGroupId);
      if (found) return found;
    }
    return groups[autoScanIdx % groups.length];
  }, [autoScanIdx, hoveredGroupId, pinnedGroupId, wheelLayout.groups]);

  useEffect(() => {
    if (prefersReduced || !inView || wheelLayout.groups.length === 0) return;
    if (pinnedGroupId || hoveredGroupId || wheelHovered || !resumeAfterLeave) {
      return;
    }
    if (isMobile && hasTappedMobile) return;

    const intervalMs = isMobile ? 5000 : 4000;
    const id = setInterval(() => {
      setAutoScanIdx((i) => (i + 1) % wheelLayout.groups.length);
    }, intervalMs);
    return () => clearInterval(id);
  }, [
    hasTappedMobile,
    hoveredGroupId,
    inView,
    isMobile,
    pinnedGroupId,
    prefersReduced,
    resumeAfterLeave,
    wheelHovered,
    wheelLayout.groups.length,
  ]);

  useEffect(() => {
    return () => clearTimeout(resumeTimerRef.current);
  }, []);

  const handleWheelEnter = useCallback(() => {
    setWheelHovered(true);
    clearTimeout(resumeTimerRef.current);
    setResumeAfterLeave(false);
  }, []);

  const handleWheelLeave = useCallback(() => {
    setWheelHovered(false);
    setHoveredGroupId(null);
    clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      setResumeAfterLeave(true);
    }, 6000);
  }, []);

  const handleGroupSelect = useCallback(
    (e, group) => {
      e.stopPropagation();
      playSfx("tick");
      if (isMobile) setHasTappedMobile(true);
      setPinnedGroupId((cur) => (cur === group.id ? null : group.id));
      setAutoScanIdx(group.flatIndex);
    },
    [isMobile, playSfx]
  );

  const handleGroupKeyDown = useCallback(
    (e, group) => {
      const total = wheelLayout.groups.length;
      if (total === 0) return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        const nextIdx = (group.flatIndex + 1) % total;
        const nextGroup = wheelLayout.groups[nextIdx];
        setHoveredGroupId(nextGroup.id);
        setAutoScanIdx(nextIdx);
        const el = sectionRef.current?.querySelector(
          `[data-reactor-group="${nextGroup.id}"]`
        );
        el?.focus();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        const prevIdx = (group.flatIndex - 1 + total) % total;
        const prevGroup = wheelLayout.groups[prevIdx];
        setHoveredGroupId(prevGroup.id);
        setAutoScanIdx(prevIdx);
        const el = sectionRef.current?.querySelector(
          `[data-reactor-group="${prevGroup.id}"]`
        );
        el?.focus();
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleGroupSelect(e, group);
      }
    },
    [handleGroupSelect, wheelLayout.groups]
  );

  const clearPin = useCallback(() => {
    setPinnedGroupId(null);
  }, []);

  const showGemTooltip = useCallback((e, gem) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const tooltipW = 190;
    const vw = typeof window !== "undefined" ? window.innerWidth : 1440;
    const left = Math.max(
      14,
      Math.min(vw - tooltipW - 14, rect.left + rect.width / 2 - tooltipW / 2)
    );
    const showBelow = rect.top < 140;
    const top = showBelow ? rect.bottom + 8 : rect.top - 8;
    setHoveredGem({
      name: gem.name,
      status: gem.status,
      left,
      top,
      showBelow,
    });
  }, []);

  const decryptedHeadline = useDecryptText(
    skillsData?.headline || "SKILLS UNLOCKED.",
    ignited,
    { duration: 500, delay: 70, disabled: Boolean(prefersReduced) }
  );
  const displayedUnlocked = useCountUp(
    counts.unlocked,
    ignited,
    Boolean(prefersReduced)
  );

  const lit = Boolean(ignited || prefersReduced);
  const isPaused = !inView && !prefersReduced;
  const activeBranchId = inspectedGroup?.branchId || null;
  const hasExplicitFocus = Boolean(pinnedGroupId || hoveredGroupId);

  const activeLoadoutCategory = useMemo(() => {
    const list = wheelLayout.groups;
    if (list.length === 0) return null;
    if (selectedLoadoutId) {
      const found = list.find((g) => g.id === selectedLoadoutId);
      if (found) return found;
    }
    return list[0];
  }, [selectedLoadoutId, wheelLayout.groups]);

  const handleToggleView = useCallback(
    (nextMode) => {
      if (nextMode === viewMode) return;
      playSfx("tick");
      setViewMode(nextMode);
      setViewSwitchTick((n) => n + 1);
    },
    [playSfx, viewMode]
  );

  const handleLoadoutKeyDown = useCallback(
    (e, idx) => {
      const list = wheelLayout.groups;
      if (list.length === 0) return;
      let nextIdx = -1;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        nextIdx = (idx + 1) % list.length;
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        nextIdx = (idx - 1 + list.length) % list.length;
      } else if (e.key === "Home") {
        nextIdx = 0;
      } else if (e.key === "End") {
        nextIdx = list.length - 1;
      }
      if (nextIdx >= 0) {
        e.preventDefault();
        playSfx("tick");
        const nextCat = list[nextIdx];
        setSelectedLoadoutId(nextCat.id);
        const btn = sectionRef.current?.querySelector(
          `[data-loadout-tab="${nextCat.id}"]`
        );
        btn?.focus();
      }
    },
    [playSfx, wheelLayout.groups]
  );

  if (!skillsData) {
    return (
      <section
        id="loot"
        className="section-rhythm relative z-20 w-full bg-transparent"
      />
    );
  }

  return (
    <section
      id="loot"
      ref={sectionRef}
      onClick={clearPin}
      aria-labelledby="reactor-heading"
      className={`section-rhythm font-rajdhani relative z-20 flex w-full flex-col justify-center overflow-x-clip bg-transparent md:overflow-hidden ${
        isPaused ? "reactor-paused" : ""
      }`}
    >
      {/* Seamless 1px Cyan-to-Violet Boundary Divider Line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-px w-full"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(0, 240, 255, 0.72) 32%, rgba(139, 92, 246, 0.72) 68%, transparent 100%)",
        }}
      />

      {/* Shared Section Background (Word "SKILLS" faint & behind header only) */}
      <SectionBackground
        word={skillsData.backgroundWord}
        variant="about"
        paused={isPaused}
        interactiveParallax={false}
      />

      {/* Sticky HUD Segmented Switch: [ ORBIT VIEW | LOADOUT VIEW ] */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="sticky top-3 z-30 mx-auto mb-6 flex w-full max-w-[1260px] justify-center px-5 sm:px-8 md:static md:mb-5"
      >
        <div
          role="group"
          aria-label="Skills section view mode"
          className="relative grid grid-cols-2 border border-[#00f0ff]/45 bg-[#070a18]/92 p-1 backdrop-blur-md shadow-[0_10px_28px_-12px_rgba(0,240,255,0.4)]"
          style={{ clipPath: CHAMFER_CHIP_CLIP }}
        >
          {/* Sliding Neon Highlight Pill (Pure Transform) */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-4px)] border border-[#00f0ff]/75 bg-gradient-to-r from-[#00f0ff]/22 via-[#38bdf8]/16 to-[#8b5cf6]/25 ${
              prefersReduced
                ? ""
                : "transition-transform duration-200 ease-out"
            }`}
            style={{
              clipPath: CHAMFER_CHIP_CLIP,
              transform:
                viewMode === "loadout"
                  ? "translateX(100%)"
                  : "translateX(0%)",
            }}
          />

          <button
            type="button"
            onClick={() => handleToggleView("orbit")}
            aria-pressed={viewMode === "orbit"}
            className={`relative z-10 inline-flex cursor-pointer items-center justify-center gap-2 px-4 py-1.5 font-orbitron text-[11px] font-bold tracking-[0.16em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff] ${
              viewMode === "orbit"
                ? "text-[#00f0ff]"
                : "text-[#8a96b8] hover:text-[#eef5ff]"
            }`}
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>ORBIT VIEW</span>
          </button>

          <button
            type="button"
            onClick={() => handleToggleView("loadout")}
            aria-pressed={viewMode === "loadout"}
            className={`relative z-10 inline-flex cursor-pointer items-center justify-center gap-2 px-4 py-1.5 font-orbitron text-[11px] font-bold tracking-[0.16em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff] ${
              viewMode === "loadout"
                ? "text-[#00f0ff]"
                : "text-[#8a96b8] hover:text-[#eef5ff]"
            }`}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>LOADOUT VIEW</span>
          </button>
        </div>
      </div>

      {/* Short Crossfade + HUD Glitch/Wipe Wrapper (< 300ms) */}
      <div className="relative z-10 w-full">
        {viewSwitchTick > 0 && !prefersReduced && (
          <div
            key={viewSwitchTick}
            aria-hidden="true"
            className="skills-view-wipe pointer-events-none absolute inset-y-0 left-0 z-40 w-1/3 bg-gradient-to-r from-transparent via-[#00f0ff]/20 to-transparent"
          />
        )}

        <AnimatePresence mode="wait">
          {viewMode === "loadout" ? (
            <motion.div
              key="loadout-view"
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: prefersReduced ? 0.1 : 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="mx-auto w-full max-w-[1260px] px-5 sm:px-8"
            >
              {/* Loadout View Header */}
              <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3.5">
                    <span className="font-orbitron shrink-0 text-xs font-bold tracking-[0.26em] text-[#00f0ff] uppercase">
                      {skillsData.sectionLabel} {"//"} LOADOUT
                    </span>
                    <div
                      aria-hidden="true"
                      className="h-px w-36 bg-gradient-to-r from-[#00f0ff] via-[#8b5cf6]/60 to-transparent sm:w-52"
                    />
                  </div>
                  <h2
                    id="reactor-heading"
                    className="font-orbitron mt-2 text-2xl leading-[1.06] font-extrabold tracking-tight italic uppercase text-[#eef5ff] sm:text-4xl"
                  >
                    {decryptedHeadline}
                  </h2>
                </div>

                <div
                  className="font-orbitron inline-flex items-baseline gap-2 border border-[#00f0ff]/35 bg-[#080b19]/85 px-3 py-1.5 backdrop-blur-sm"
                  style={{ clipPath: CHAMFER_CHIP_CLIP }}
                >
                  <span className="text-[10px] font-bold tracking-[0.2em] text-[#8a96b8]">
                    UNLOCKED
                  </span>
                  <span className="text-base font-extrabold text-[#00f0ff] tabular-nums">
                    {displayedUnlocked}
                  </span>
                  <span className="text-[11px] font-semibold text-[#8a96b8] tabular-nums">
                    / {counts.total}
                  </span>
                </div>
              </div>

              {/* Loadout Layout: Mobile Horizontal Scroll Chips / Desktop Left Vertical Inventory + Right Detail Panel */}
              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                {/* LEFT: Category Inventory Slots */}
                <div
                  role="tablist"
                  aria-label="Skill categories"
                  className="flex flex-row gap-2.5 overflow-x-auto pb-2 lg:col-span-4 lg:flex-col lg:overflow-visible lg:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {wheelLayout.groups.map((cat, idx) => {
                    const isActive = activeLoadoutCategory?.id === cat.id;
                    const tierStyle = RARITY_STYLES[cat.tier || "common"] || RARITY_STYLES.common;

                    return (
                      <button
                        key={cat.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        data-loadout-tab={cat.id}
                        onClick={() => {
                          playSfx("tick");
                          setSelectedLoadoutId(cat.id);
                        }}
                        onKeyDown={(e) => handleLoadoutKeyDown(e, idx)}
                        className={`group/slot relative flex shrink-0 cursor-pointer items-center justify-between gap-3 border px-4 py-3 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff] lg:w-full ${
                          isActive
                            ? "border-[#00f0ff]/85 bg-[#0a1128]/95 text-[#eef5ff] shadow-[0_0_18px_-8px_rgba(0,240,255,0.45)]"
                            : "border-[#8a96b8]/25 bg-[#070a18]/85 text-[#9aa8c8] hover:border-[#00f0ff]/45 hover:text-[#eef5ff]"
                        }`}
                        style={{ clipPath: CHAMFER_CHIP_CLIP }}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor: cat.accentHex,
                              opacity: isActive ? 1 : 0.45,
                            }}
                          />
                          <div>
                            <span className="font-orbitron block text-xs font-extrabold tracking-[0.12em] uppercase sm:text-sm">
                              {cat.name}
                            </span>
                            <span className="font-orbitron hidden text-[9px] font-semibold tracking-[0.16em] text-[#8a96b8] uppercase lg:block">
                              {cat.level?.label || `LVL --`}
                            </span>
                          </div>
                        </div>

                        <span
                          className="font-orbitron shrink-0 border px-2 py-0.5 text-[9px] font-bold tracking-wider uppercase"
                          style={{
                            borderColor: tierStyle.border,
                            color: tierStyle.text,
                            backgroundColor: tierStyle.bg,
                          }}
                        >
                          {cat.tier || "common"}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* RIGHT: Selected Skill Detail Panel */}
                <div
                  role="tabpanel"
                  aria-label={activeLoadoutCategory?.name || "Skill detail"}
                  className="relative min-h-[380px] overflow-hidden border border-[#00f0ff]/35 bg-[#070a18]/92 p-5 backdrop-blur-md sm:p-7 lg:col-span-8"
                  style={{ clipPath: CHAMFER_PANEL_CLIP }}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 left-0 h-4 w-4 border-t-2 border-l-2 border-[#00f0ff]"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 right-0 h-4 w-4 border-t-2 border-r-2 border-[#00f0ff]"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 left-0 h-4 w-4 border-b-2 border-l-2 border-[#8b5cf6]"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 bottom-0 h-4 w-4 border-r-2 border-b-2 border-[#8b5cf6]"
                  />

                  {activeLoadoutCategory && (
                    <motion.div
                      key={activeLoadoutCategory.id}
                      initial={prefersReduced ? false : { opacity: 0, x: 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: prefersReduced ? 0.08 : 0.25,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="flex h-full flex-col justify-between gap-5"
                    >
                      <div>
                        {/* Title + Branch & Tier */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className="font-orbitron text-[11px] font-bold tracking-[0.22em] uppercase"
                            style={{ color: activeLoadoutCategory.accentHex }}
                          >
                            BRANCH {"//"} {activeLoadoutCategory.branchTitle}
                          </span>

                          <div className="flex items-center gap-2">
                            <span
                              className="font-orbitron border border-[#00f0ff]/45 bg-[#00f0ff]/10 px-2.5 py-0.5 text-[10px] font-bold tracking-[0.16em] text-[#eef5ff] uppercase"
                              style={{ clipPath: CHAMFER_CHIP_CLIP }}
                            >
                              {activeLoadoutCategory.status === "learning"
                                ? "LEARNING NOW"
                                : "ACTIVE"}
                            </span>
                            {activeLoadoutCategory.tier && (
                              <span
                                className="font-orbitron border px-2.5 py-0.5 text-[10px] font-bold tracking-[0.16em] uppercase"
                                style={{
                                  clipPath: CHAMFER_CHIP_CLIP,
                                  borderColor:
                                    RARITY_STYLES[activeLoadoutCategory.tier]?.border,
                                  color: RARITY_STYLES[activeLoadoutCategory.tier]?.text,
                                  backgroundColor:
                                    RARITY_STYLES[activeLoadoutCategory.tier]?.bg,
                                }}
                              >
                                {activeLoadoutCategory.tier}
                              </span>
                            )}
                          </div>
                        </div>

                        <h3 className="font-orbitron mt-2 text-2xl font-extrabold tracking-tight italic uppercase text-[#eef5ff] sm:text-3xl">
                          {activeLoadoutCategory.name}
                        </h3>

                        {/* Level Label + Animated Transform Proficiency Bar */}
                        <div className="mt-4 border border-[#00f0ff]/20 bg-[#0b1024]/85 px-4 py-3">
                          <div className="mb-2 flex items-center justify-between gap-2 font-orbitron text-xs font-bold tracking-[0.16em] uppercase">
                            <span className="text-[#00f0ff]">
                              {activeLoadoutCategory.level?.label || "LVL 1"}
                            </span>
                            <span className="text-[#eef5ff] tabular-nums">
                              {activeLoadoutCategory.level?.percent ?? 0}%
                            </span>
                          </div>
                          <div className="h-2.5 w-full -skew-x-[16deg] overflow-hidden border border-[#00f0ff]/35 bg-[#05060f] p-[2px]">
                            <motion.div
                              initial={prefersReduced ? false : { scaleX: 0 }}
                              animate={{
                                scaleX: Math.max(
                                  0.04,
                                  Math.min(
                                    1,
                                    (activeLoadoutCategory.level?.percent ?? 0) / 100
                                  )
                                ),
                              }}
                              transition={{
                                duration: prefersReduced ? 0.08 : 0.45,
                                ease: [0.22, 1, 0.36, 1],
                              }}
                              className="h-full w-full origin-left bg-gradient-to-r from-[#00f0ff] via-[#38bdf8] to-[#8b5cf6]"
                            />
                          </div>
                        </div>

                        {/* One-line Summary */}
                        <p className="mt-4 font-rajdhani text-base leading-relaxed font-medium text-[#cbd5f5]">
                          {activeLoadoutCategory.summary ||
                            activeLoadoutCategory.description}
                        </p>

                        {/* Grouped Sub-Skills or Clean "DETAILS LOADING..." Placeholder */}
                        <div className="mt-5 space-y-4">
                          {Array.isArray(activeLoadoutCategory.groups) &&
                          activeLoadoutCategory.groups.length > 0 ? (
                            (() => {
                              let chipCounter = 0;
                              return activeLoadoutCategory.groups.map((subGroup) => (
                                <div key={subGroup.title}>
                                  <h4 className="font-orbitron mb-2 text-[10px] font-bold tracking-[0.22em] text-[#8a96b8] uppercase">
                                    {subGroup.title}
                                  </h4>
                                  <div className="flex flex-wrap gap-2">
                                    {subGroup.items.map((item) => {
                                      const idxForStagger = chipCounter;
                                      chipCounter += 1;
                                      const rarity =
                                        RARITY_STYLES[item.rarity || "rare"] ||
                                        RARITY_STYLES.rare;
                                      return (
                                        <motion.span
                                          key={item.name}
                                          initial={
                                            prefersReduced
                                              ? false
                                              : { opacity: 0, scale: 0.88 }
                                          }
                                          animate={{ opacity: 1, scale: 1 }}
                                          transition={
                                            prefersReduced
                                              ? { duration: 0.05 }
                                              : {
                                                  duration: 0.2,
                                                  delay: idxForStagger * 0.04,
                                                  ease: [0.22, 1, 0.36, 1],
                                                }
                                          }
                                          className="font-orbitron inline-flex items-center gap-1.5 border px-3 py-1 text-[11px] font-bold tracking-wide"
                                          style={{
                                            clipPath: CHAMFER_CHIP_CLIP,
                                            borderColor: rarity.border,
                                            backgroundColor: rarity.bg,
                                            color: rarity.text,
                                          }}
                                        >
                                          <span>{item.name}</span>
                                        </motion.span>
                                      );
                                    })}
                                  </div>
                                </div>
                              ));
                            })()
                          ) : (
                            <div
                              className="flex flex-col items-start justify-between gap-2 border border-dashed border-[#8b5cf6]/50 bg-[#05060f]/80 px-4 py-4 sm:flex-row sm:items-center"
                              style={{ clipPath: CHAMFER_CHIP_CLIP }}
                            >
                              <div className="flex items-center gap-2.5">
                                <Loader2
                                  className="h-4 w-4 text-[#8b5cf6]"
                                  aria-hidden="true"
                                />
                                <span className="font-orbitron text-xs font-extrabold tracking-[0.2em] text-[#00f0ff] uppercase">
                                  DETAILS LOADING...
                                </span>
                              </div>
                              <span className="font-rajdhani text-sm font-medium text-[#8a96b8]">
                                Sub-skills &amp; toolkit entries queued for this category.
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Related Projects Backlink */}
                      {Array.isArray(activeLoadoutCategory.relatedProjects) &&
                        activeLoadoutCategory.relatedProjects.length > 0 && (
                          <div className="border-t border-[#00f0ff]/18 pt-4">
                            <span className="font-orbitron mb-2 block text-[10px] font-bold tracking-[0.22em] text-[#8a96b8] uppercase">
                              RELATED PROJECTS
                            </span>
                            <div className="flex flex-wrap gap-2">
                              {activeLoadoutCategory.relatedProjects.map((proj) => (
                                <a
                                  key={proj.id}
                                  href={proj.href}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    playSfx("tick");
                                    scrollToTarget(proj.href);
                                  }}
                                  className="group font-orbitron inline-flex items-center gap-2 border border-[#00f0ff]/45 bg-[#090d1e] px-3 py-1.5 text-[11px] font-bold tracking-[0.14em] text-[#eef5ff] uppercase transition-colors hover:border-[#00f0ff] hover:text-[#00f0ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff]"
                                  style={{ clipPath: CHAMFER_CHIP_CLIP }}
                                >
                                  <span>{proj.title}</span>
                                  <ArrowRight
                                    className="h-3.5 w-3.5 text-[#00f0ff] transition-transform duration-150 group-hover:translate-x-0.5"
                                    aria-hidden="true"
                                  />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                    </motion.div>
                  )}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="orbit-view"
              initial={prefersReduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReduced ? 0.1 : 0.22 }}
              className="mx-auto grid w-full max-w-[1260px] grid-cols-1 items-center gap-8 px-5 sm:px-8 min-[1100px]:grid-cols-[58fr_42fr] min-[1100px]:gap-10"
            >
        {/* RIGHT COLUMN: Section Header + Inspect Panel */}
        <div className="order-2 flex w-full flex-col items-center min-[1100px]:order-2 min-[1100px]:items-start">
          <div className="w-full max-w-[440px]">
            <div className="flex items-center gap-3.5">
              <span className="font-orbitron shrink-0 text-xs font-bold tracking-[0.26em] text-[#00f0ff] uppercase">
                {skillsData.sectionLabel}
              </span>
              <div
                aria-hidden="true"
                className="h-px flex-1 origin-left bg-gradient-to-r from-[#00f0ff] via-[#8b5cf6]/60 to-transparent transition-transform duration-[800ms] ease-out"
                style={{ transform: lit ? "scaleX(1)" : "scaleX(0)" }}
              />
            </div>

            <div className="mt-2.5 flex flex-wrap items-end justify-between gap-3">
              <h2
                id="reactor-heading"
                className="font-orbitron text-2xl leading-[1.06] font-extrabold tracking-tight italic uppercase text-[#eef5ff] sm:text-4xl"
              >
                {decryptedHeadline}
              </h2>

              <div
                className="font-orbitron inline-flex items-baseline gap-2 border border-[#00f0ff]/35 bg-[#080b19]/85 px-3 py-1.5 backdrop-blur-sm"
                style={{ clipPath: CHAMFER_CHIP_CLIP }}
              >
                <span className="text-[10px] font-bold tracking-[0.2em] text-[#8a96b8]">
                  UNLOCKED
                </span>
                <span className="text-base font-extrabold text-[#00f0ff] tabular-nums">
                  {displayedUnlocked}
                </span>
                <span className="text-[11px] font-semibold text-[#8a96b8] tabular-nums">
                  / {counts.total}
                </span>
              </div>
            </div>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative mt-6 min-h-[390px] w-full max-w-[440px] overflow-hidden border border-[#00f0ff]/35 bg-[#070a18]/92 p-5 sm:p-6 backdrop-blur-md min-[900px]:h-[420px]"
            style={{ clipPath: CHAMFER_PANEL_CLIP }}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 h-4 w-4 border-t-2 border-l-2 border-[#00f0ff]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 right-0 h-4 w-4 border-t-2 border-r-2 border-[#00f0ff]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 h-4 w-4 border-b-2 border-l-2 border-[#8b5cf6]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-0 h-4 w-4 border-r-2 border-b-2 border-[#8b5cf6]"
            />

            {inspectedGroup && (
              <div
                key={inspectedGroup.id}
                className={`relative flex h-full flex-col justify-between gap-3 ${
                  prefersReduced ? "" : "reactor-inspect-enter"
                }`}
              >
                {/* Faint Group Watermark Behind Telemetry Middle Area */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2 bottom-16 z-0 opacity-[0.06] select-none"
                >
                  <PanelGroupWatermark
                    icon={inspectedGroup.icon}
                    name={inspectedGroup.name}
                    color={inspectedGroup.accentHex}
                  />
                </div>

                {/* Top Header + Summary */}
                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-orbitron text-[11px] font-bold tracking-[0.22em] uppercase"
                      style={{ color: inspectedGroup.accentHex }}
                    >
                      BRANCH {"//"} {inspectedGroup.branchTitle}
                    </span>
                    <span className="font-orbitron text-[10px] tracking-[0.16em] text-[#8a96b8] uppercase">
                      {pinnedGroupId === inspectedGroup.id ? "PINNED" : "SCANNING"}
                    </span>
                  </div>

                  <h3 className="font-orbitron mt-1.5 text-2xl font-extrabold tracking-tight italic uppercase text-[#eef5ff] sm:text-[1.7rem]">
                    {inspectedGroup.name}
                  </h3>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <span
                      className="font-orbitron inline-flex items-center gap-1.5 border px-2.5 py-0.5 text-[10px] font-bold tracking-[0.18em] uppercase"
                      style={{
                        clipPath: CHAMFER_CHIP_CLIP,
                        borderColor:
                          inspectedGroup.status === "locked"
                            ? "rgba(138, 150, 184, 0.4)"
                            : inspectedGroup.accentHex,
                        color:
                          inspectedGroup.status === "locked"
                            ? "#8a96b8"
                            : "#eef5ff",
                        backgroundColor:
                          inspectedGroup.status === "locked"
                            ? "rgba(138, 150, 184, 0.08)"
                            : "rgba(0, 240, 255, 0.1)",
                      }}
                    >
                      {inspectedGroup.status === "learning"
                        ? "LEARNING NOW"
                        : inspectedGroup.status === "locked"
                        ? "LOCKED"
                        : "ACTIVE"}
                    </span>

                    {inspectedGroup.tier && (
                      <span
                        className="font-orbitron inline-flex items-center border px-2.5 py-0.5 text-[10px] font-bold tracking-[0.18em] uppercase"
                        style={{
                          clipPath: CHAMFER_CHIP_CLIP,
                          borderColor:
                            inspectedGroup.tier === "legendary"
                              ? "rgba(255, 213, 74, 0.75)"
                              : "rgba(139, 92, 246, 0.45)",
                          color:
                            inspectedGroup.tier === "legendary"
                              ? "#ffd54a"
                              : "#c4b5fd",
                          backgroundColor:
                            inspectedGroup.tier === "legendary"
                              ? "rgba(255, 213, 74, 0.08)"
                              : "rgba(139, 92, 246, 0.1)",
                        }}
                      >
                        {inspectedGroup.tier}
                      </span>
                    )}
                  </div>

                  <p className="mt-2.5 line-clamp-2 font-rajdhani text-base leading-snug font-medium text-[#b8c4e0]">
                    {inspectedGroup.description ||
                      `Core ${inspectedGroup.branchTitle.toLowerCase()} discipline inside player loadout.`}
                  </p>
                </div>

                {/* Middle Tactical Telemetry Readout (Fills Center Space Cleanly From Data) */}
                <div className="relative z-10 flex flex-col gap-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div
                      className="border border-[#00f0ff]/18 bg-[#0b1024]/85 px-3 py-2"
                      style={{ clipPath: CHAMFER_CHIP_CLIP }}
                    >
                      <span className="font-orbitron block text-[9px] font-semibold tracking-[0.18em] text-[#8a96b8] uppercase">
                        ROLE / FOCUS
                      </span>
                      <span className="mt-0.5 block font-rajdhani text-sm font-bold text-[#eef5ff]">
                        {inspectedGroup.focus || inspectedGroup.branchTitle}
                      </span>
                    </div>

                    <div
                      className="border border-[#00f0ff]/18 bg-[#0b1024]/85 px-3 py-2"
                      style={{ clipPath: CHAMFER_CHIP_CLIP }}
                    >
                      <span className="font-orbitron block text-[9px] font-semibold tracking-[0.18em] text-[#8a96b8] uppercase">
                        MODULE READINESS
                      </span>
                      <span
                        className="mt-0.5 block font-rajdhani text-sm font-bold"
                        style={{ color: inspectedGroup.accentHex }}
                      >
                        {inspectedGroup.status === "learning"
                          ? `Leveling Up · ${inspectedGroup.progress ?? 0}%`
                          : inspectedGroup.isEmptyItems
                          ? "0 / 3 Slots Queued"
                          : inspectedGroup.gems.length > 0
                          ? `${
                              inspectedGroup.gems.filter(
                                (g) => g.status !== "locked"
                              ).length
                            } / ${inspectedGroup.gems.length} Ready`
                          : "Core Equipped"}
                      </span>
                    </div>
                  </div>

                  {inspectedGroup.status === "learning" ? (
                    <div className="border border-[#00f0ff]/20 bg-[#0b1024]/85 px-3 py-2">
                      <div className="mb-1.5 flex items-center justify-between font-orbitron text-[10px] font-bold tracking-[0.18em] text-[#00f0ff] uppercase">
                        <span>LEVELING UP {inspectedGroup.progress ?? 0}%</span>
                        <span className="text-[#8a96b8]">ACTIVE TRACK</span>
                      </div>
                      <div className="h-2 w-full -skew-x-[16deg] overflow-hidden border border-[#00f0ff]/35 bg-[#05060f] p-[2px]">
                        <div
                          className="h-full bg-gradient-to-r from-[#00f0ff] to-[#8b5cf6] transition-[width] duration-500 ease-out"
                          style={{
                            width: `${Math.max(
                              0,
                              Math.min(100, inspectedGroup.progress ?? 0)
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div
                      className="border border-[#00f0ff]/16 bg-[#0b1024]/80 px-3 py-2"
                      style={{ clipPath: CHAMFER_CHIP_CLIP }}
                    >
                      <span className="font-orbitron block text-[9px] font-semibold tracking-[0.18em] text-[#8a96b8] uppercase">
                        PRACTICAL USE CASE
                      </span>
                      <p className="mt-0.5 line-clamp-1 font-rajdhani text-sm font-medium text-[#cbd5f5]">
                        {inspectedGroup.application ||
                          "Applied in academic builds, notebooks, and portfolio work."}
                      </p>
                    </div>
                  )}
                </div>

                {/* Bottom Equipped Tools + Quick Module Index Strip */}
                <div className="relative z-10 border-t border-[#00f0ff]/18 pt-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-orbitron text-[10px] font-bold tracking-[0.22em] text-[#8a96b8] uppercase">
                      EQUIPPED TOOLS
                    </span>
                    <span className="font-orbitron text-[9px] font-semibold tracking-[0.18em] text-[#00f0ff]/80 uppercase">
                      {inspectedGroup.isEmptyItems
                        ? "TOOLS COMING SOON"
                        : inspectedGroup.gems.length > 0
                        ? `${inspectedGroup.gems.length} TOOLS READY`
                        : "PRIMARY SKILL"}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {inspectedGroup.gems.length > 0 ? (
                      inspectedGroup.gems.map((gem) => (
                        <div
                          key={gem.key}
                          className="inline-flex items-center gap-1.5 border px-2.5 py-1"
                          style={{
                            clipPath: CHAMFER_CHIP_CLIP,
                            borderColor: gem.isPlaceholder
                              ? "rgba(138, 150, 184, 0.3)"
                              : `${inspectedGroup.accentHex}66`,
                            backgroundColor: gem.isPlaceholder
                              ? "rgba(138, 150, 184, 0.05)"
                              : "rgba(9, 13, 30, 0.9)",
                            opacity: gem.isPlaceholder ? 0.55 : 1,
                          }}
                        >
                          <span
                            className="font-orbitron text-[9px] font-bold"
                            style={{
                              color: gem.isPlaceholder
                                ? "#8a96b8"
                                : inspectedGroup.accentHex,
                            }}
                          >
                            {gem.monogram}
                          </span>
                          {!gem.isPlaceholder && (
                            <span className="font-rajdhani text-xs font-semibold text-[#eef5ff]">
                              {gem.name}
                            </span>
                          )}
                        </div>
                      ))
                    ) : (
                      <div
                        className="inline-flex items-center gap-2 border border-[#00f0ff]/25 bg-[#090d1e]/75 px-3 py-1"
                        style={{ clipPath: CHAMFER_CHIP_CLIP }}
                      >
                        <span className="font-orbitron text-[10px] font-bold text-[#00f0ff]">
                          CORE MODULE
                        </span>
                        <span className="font-rajdhani text-xs font-semibold text-[#b8c4e0]">
                          Primary skill focus
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Subtle Clickable Quick-Cycle Module Bars */}
                  <div className="mt-3 flex items-center gap-1.5">
                    {wheelLayout.groups.map((g) => {
                      const activeBar = g.id === inspectedGroup.id;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          aria-label={`Inspect ${g.name}`}
                          onClick={(e) => handleGroupSelect(e, g)}
                          className="h-1 flex-1 cursor-pointer rounded-full transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff]"
                          style={{
                            backgroundColor: activeBar
                              ? g.accentHex
                              : "rgba(138, 150, 184, 0.25)",
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* LEFT COLUMN: 3-RING WEAPON WHEEL (min(78vh, 640px) desktop, 100% max 420px mobile) */}
        <div className="order-1 flex w-full items-center justify-center min-[1100px]:order-1">
          <div
            onMouseEnter={handleWheelEnter}
            onMouseLeave={handleWheelLeave}
            className="relative aspect-square w-full max-w-[420px] min-[1100px]:w-[min(78vh,640px)] min-[1100px]:max-w-none"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[6%] overflow-hidden rounded-full"
              style={{
                maskImage:
                  "radial-gradient(circle, transparent 22%, #000 28%, #000 94%, transparent 100%)",
                WebkitMaskImage:
                  "radial-gradient(circle, transparent 22%, #000 28%, #000 94%, transparent 100%)",
              }}
            >
              <div
                className={`h-full w-full ${
                  !prefersReduced ? "reactor-sweep-spin" : ""
                }`}
                style={{
                  background:
                    "conic-gradient(from 0deg, rgba(0, 240, 255, 0.1) 0deg, rgba(0, 240, 255, 0.03) 24deg, transparent 42deg, transparent 360deg)",
                }}
              />
            </div>

            <svg
              viewBox="0 0 1000 1000"
              role="img"
              aria-label="Interactive Skill Reactor Weapon Wheel"
              className="relative z-10 h-full w-full overflow-visible select-none"
            >
              <defs>
                <clipPath id={`reactor-core-avatar-${rawUid}`}>
                  <circle cx={CX} cy={CY - 8} r="70" />
                </clipPath>

                {wheelLayout.branches.map((branch) => (
                  <path
                    key={branch.textArcId}
                    id={branch.textArcId}
                    d={branch.textArcPath}
                  />
                ))}

                {wheelLayout.groups.map((group) =>
                  group.curvedLabelPath ? (
                    <path
                      key={group.curvedLabelArcId}
                      id={group.curvedLabelArcId}
                      d={group.curvedLabelPath}
                    />
                  ) : null
                )}
              </defs>

              <g className={!prefersReduced ? "reactor-tick-spin" : ""}>
                {OUTER_TICKS.map((t) => (
                  <line
                    key={t.id}
                    x1={t.x1}
                    y1={t.y1}
                    x2={t.x2}
                    y2={t.y2}
                    stroke="#00f0ff"
                    strokeOpacity={t.isMajor ? 0.28 : 0.14}
                    strokeWidth={t.isMajor ? 1.6 : 1}
                  />
                ))}
              </g>

              <g>
                {wheelLayout.branches.map((branch) => {
                  const branchDimmed =
                    hasExplicitFocus && activeBranchId !== branch.id;
                  const hideBranchText = isMobile && branch.sweepDeg < 65;

                  return (
                    <g
                      key={branch.id}
                      style={{
                        transformOrigin: `${CX}px ${CY}px`,
                        transform: lit ? "scale(1)" : "scale(0.7)",
                        opacity: lit ? (branchDimmed ? 0.45 : 1) : 0,
                        transition: prefersReduced
                          ? "opacity 160ms ease"
                          : `transform 460ms cubic-bezier(0.22, 1, 0.36, 1) ${branch.staggerMs}ms, opacity 320ms ease ${branch.staggerMs}ms`,
                      }}
                    >
                      <path
                        d={branch.ringAPath}
                        fill={branch.accentHex}
                        fillOpacity="0.18"
                        stroke={branch.accentHex}
                        strokeWidth="1.5"
                      />

                      {!hideBranchText && (
                        <text
                          fill="#eaf6ff"
                          fontSize="14"
                          fontWeight="700"
                          letterSpacing="0.2em"
                          className="font-orbitron pointer-events-none"
                          dominantBaseline="central"
                        >
                          <textPath
                            href={`#${branch.textArcId}`}
                            startOffset="50%"
                            textAnchor="middle"
                          >
                            {branch.title}
                          </textPath>
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>

              <g>
                {wheelLayout.groups.map((group) => {
                  const isHovered = hoveredGroupId === group.id;
                  const isPinned = pinnedGroupId === group.id;
                  const isSelected = inspectedGroup?.id === group.id;
                  const dimmedByOtherBranch =
                    hasExplicitFocus && activeBranchId !== group.branchId;
                  const isLocked = group.status === "locked";
                  const popOut = !isMobile && (isHovered || isPinned);

                  return (
                    <g
                      key={group.id}
                      style={{
                        opacity: lit ? (dimmedByOtherBranch ? 0.45 : 1) : 0,
                        transition: prefersReduced
                          ? "opacity 160ms ease"
                          : `opacity 300ms ease ${group.staggerMs}ms`,
                      }}
                    >
                      {group.gems.map((gem) => {
                        const gemLocked =
                          gem.status === "locked" || gem.isPlaceholder;
                        const gemHighlighted = isHovered || isPinned;

                        return (
                          <g
                            key={gem.key}
                            style={{
                              transformOrigin: `${gem.cx}px ${gem.cy}px`,
                              transform: lit ? "scale(1)" : "scale(0)",
                              opacity: gemLocked ? (lit ? 0.3 : 0) : lit ? 1 : 0,
                              transition: prefersReduced
                                ? "none"
                                : `transform 360ms cubic-bezier(0.34, 1.56, 0.64, 1) ${gem.popDelayMs}ms, opacity 240ms ease ${gem.popDelayMs}ms`,
                            }}
                          >
                            <line
                              x1={gem.stem.x1}
                              y1={gem.stem.y1}
                              x2={gem.stem.x2}
                              y2={gem.stem.y2}
                              stroke={gemLocked ? "#8a96b8" : group.accentHex}
                              strokeWidth="1"
                              strokeOpacity={gemHighlighted ? 0.9 : 0.45}
                            />

                            <g
                              onMouseEnter={(e) => showGemTooltip(e, gem)}
                              onMouseLeave={() => setHoveredGem(null)}
                              onClick={(e) => handleGroupSelect(e, group)}
                              className="cursor-pointer"
                            >
                              <circle
                                cx={gem.cx}
                                cy={gem.cy}
                                r="15"
                                fill="#070a18"
                                stroke={
                                  gemLocked ? "#8a96b8" : group.accentHex
                                }
                                strokeWidth={gemHighlighted ? 1.8 : 1.3}
                                strokeDasharray={gemLocked ? "3 3" : undefined}
                              />
                              <text
                                x={gem.cx}
                                y={gem.cy}
                                textAnchor="middle"
                                dominantBaseline="central"
                                fill={gemLocked ? "#8a96b8" : "#eaf6ff"}
                                fontSize="9"
                                fontWeight="700"
                                className="font-orbitron pointer-events-none"
                              >
                                {gem.monogram}
                              </text>
                            </g>
                          </g>
                        );
                      })}

                      <g
                        data-reactor-group={group.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`${group.name}, ${
                          group.status === "learning"
                            ? `learning now, ${group.progress ?? 0} percent`
                            : group.status
                        }`}
                        onMouseEnter={() => {
                          if (!isMobile) setHoveredGroupId(group.id);
                        }}
                        onMouseLeave={() => {
                          if (!isMobile) setHoveredGroupId(null);
                        }}
                        onFocus={() => setHoveredGroupId(group.id)}
                        onBlur={() => setHoveredGroupId(null)}
                        onClick={(e) => handleGroupSelect(e, group)}
                        onKeyDown={(e) => handleGroupKeyDown(e, group)}
                        className="cursor-pointer focus:outline-none focus-visible:[&>path:first-child]:stroke-[3]"
                        style={{
                          transformOrigin: `${CX}px ${CY}px`,
                          transform: lit
                            ? popOut
                              ? `translate(${group.popDx}px, ${group.popDy}px) scale(1)`
                              : "translate(0px, 0px) scale(1)"
                            : "scale(0.7)",
                          transition: prefersReduced
                            ? "none"
                            : `transform 150ms ease-out`,
                        }}
                      >
                        <path
                          d={group.sectorD}
                          fill={isLocked ? "none" : group.accentHex}
                          fillOpacity={
                            isLocked
                              ? 0
                              : isHovered || isSelected
                              ? 0.3
                              : 0.14
                          }
                          stroke={
                            isPinned
                              ? "#eaf6ff"
                              : isLocked
                              ? "rgba(138, 150, 184, 0.35)"
                              : group.accentHex
                          }
                          strokeWidth={isPinned ? 2.2 : 1.5}
                          strokeDasharray={isLocked ? "6 5" : undefined}
                        />

                        {group.chargeSectorD && (
                          <>
                            <path
                              d={group.chargeSectorD}
                              fill="#00f0ff"
                              fillOpacity="0.45"
                              stroke="#00f0ff"
                              strokeWidth="1.2"
                              className="pointer-events-none"
                            />
                            <g className="pointer-events-none">
                              {!prefersReduced && (
                                <circle
                                  cx={group.chargeDotPt.x}
                                  cy={group.chargeDotPt.y}
                                  r="8"
                                  fill="#ff2e88"
                                  fillOpacity="0.4"
                                  className="animate-pulse"
                                />
                              )}
                              <circle
                                cx={group.chargeDotPt.x}
                                cy={group.chargeDotPt.y}
                                r="4.5"
                                fill="#ff2e88"
                              />
                            </g>
                          </>
                        )}

                        {group.legendaryArcD && (
                          <path
                            d={group.legendaryArcD}
                            fill="none"
                            stroke="#ffd54a"
                            strokeWidth="2"
                            strokeLinecap="round"
                            className="pointer-events-none"
                          />
                        )}

                        <SvgGroupGlyph
                          icon={group.icon}
                          name={group.name}
                          x={group.glyphPt.x}
                          y={group.glyphPt.y}
                          muted={isLocked}
                        />
                      </g>

                      {!isMobile && (
                        <g
                          className="pointer-events-none"
                          style={{
                            opacity: lit ? 1 : 0,
                            transition: prefersReduced
                              ? "none"
                              : "opacity 450ms ease 1100ms",
                          }}
                        >
                          {group.curvedLabelPath ? (
                            <text
                              fill={
                                isSelected
                                  ? "#ffffff"
                                  : "rgba(234, 246, 255, 0.88)"
                              }
                              fontSize="12"
                              fontWeight="700"
                              letterSpacing="0.1em"
                              className="font-orbitron"
                              dominantBaseline="central"
                            >
                              <textPath
                                href={`#${group.curvedLabelArcId}`}
                                startOffset="50%"
                                textAnchor="middle"
                              >
                                {group.name.toUpperCase()}
                              </textPath>
                            </text>
                          ) : (
                            <text
                              x={group.labelPt.x}
                              y={group.labelPt.y}
                              textAnchor={group.labelTextAnchor}
                              dominantBaseline="central"
                              fill={
                                isSelected
                                  ? "#ffffff"
                                  : "rgba(234, 246, 255, 0.88)"
                              }
                              fontSize="12"
                              fontWeight="700"
                              letterSpacing="0.1em"
                              className="font-orbitron"
                            >
                              {group.name.toUpperCase()}
                            </text>
                          )}

                          {group.status === "learning" && (
                            <text
                              x={group.labelPt.x}
                              y={group.labelPt.y + 16}
                              textAnchor={group.labelTextAnchor}
                              dominantBaseline="central"
                              fill="#00f0ff"
                              fontSize="9"
                              fontWeight="700"
                              letterSpacing="0.16em"
                              className="font-orbitron"
                            >
                              LEARNING NOW
                            </text>
                          )}
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>

              <g>
                <circle
                  cx={CX}
                  cy={CY}
                  r="120"
                  fill="#070a18"
                  stroke="rgba(0, 240, 255, 0.28)"
                  strokeWidth="1.5"
                />

                {lit && !prefersReduced && (
                  <circle
                    cx={CX}
                    cy={CY}
                    r="122"
                    fill="none"
                    stroke="#00f0ff"
                    strokeWidth="2.5"
                    className="reactor-core-flash pointer-events-none"
                  />
                )}

                <circle
                  cx={CX}
                  cy={CY}
                  r="112"
                  fill="none"
                  stroke="#00f0ff"
                  strokeOpacity="0.65"
                  strokeWidth="1.5"
                  strokeDasharray="24 10 8 10"
                  className={!prefersReduced ? "reactor-core-spin" : ""}
                />

                <circle cx={CX} cy={CY - 8} r="70" fill="#171250" />
                {hasCustomAvatar ? (
                  <image
                    href={AVATAR_PATH}
                    x={CX - 86}
                    y={CY - 78}
                    width="172"
                    height="172"
                    preserveAspectRatio="xMidYMin slice"
                    clipPath={`url(#reactor-core-avatar-${rawUid})`}
                  />
                ) : (
                  <text
                    x={CX}
                    y={CY - 8}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#00f0ff"
                    fontSize="28"
                    fontWeight="800"
                    className="font-orbitron"
                  >
                    SG
                  </text>
                )}

                <circle
                  cx={CX}
                  cy={CY - 8}
                  r="70"
                  fill="none"
                  stroke="#00f0ff"
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                />

                <text
                  x={CX}
                  y={CY + 84}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#00f0ff"
                  fontSize="10"
                  fontWeight="700"
                  letterSpacing="0.2em"
                  className="font-orbitron"
                >
                  {skillsData.coreLabel}
                </text>
              </g>
            </svg>
          </div>
        </div>
      </motion.div>
          )}
        </AnimatePresence>
      </div>

      {viewMode === "orbit" && !isMobile && hoveredGem && (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-40 w-[190px] border border-[#00f0ff]/65 bg-[#070a18]/95 px-3 py-1.5 backdrop-blur-md"
          style={{
            clipPath: CHAMFER_CHIP_CLIP,
            left: `${hoveredGem.left}px`,
            top: `${hoveredGem.top}px`,
            transform: hoveredGem.showBelow
              ? "translateY(0)"
              : "translateY(-100%)",
          }}
        >
          <p className="font-orbitron truncate text-[11px] font-bold tracking-wider text-[#eef5ff] uppercase">
            {hoveredGem.name}
          </p>
          <p className="font-orbitron text-[9px] font-semibold tracking-[0.16em] text-[#00f0ff] uppercase">
            {hoveredGem.status}
          </p>
        </div>
      )}

      <div className="sr-only">
        <h3>Skills Inventory</h3>
        <ul>
          {orderedBranches.map((branch) => (
            <li key={branch.id}>
              {branch.title}:
              <ul>
                {branch.groups.map((group) => (
                  <li key={group.id}>
                    {group.name} ({group.status}
                    {group.progress ? `, ${group.progress}%` : ""}
                    {group.tier ? `, ${group.tier}` : ""})
                    {group.description ? ` — ${group.description}` : ""}
                    {group.items && group.items.length > 0
                      ? `: ${group.items
                          .map((i) => `${i.name} (${i.status})`)
                          .join(", ")}`
                      : ""}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
