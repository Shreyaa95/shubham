"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { siteData } from "@/data";
import { playTacticalSfx } from "@/lib/sound";
import { isScrollLocked } from "@/lib/scrollLock";

const GameContext = createContext(null);

export const BOOT_SEEN_KEY = "shubham_boot_seen";

const ALT_SECTIONS = new Set(["profile", "rank-push", "board", "victory"]);

export function GameProvider({ children }) {
  const [deployed, setDeployed] = useState(false);
  const [landingShake, setLandingShake] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [opsMode, setOpsMode] = useState("night");
  const [activeSection, setActiveSection] = useState("lobby");
  const [visitedSections, setVisitedSections] = useState(["lobby"]);
  const [collectedSkills, setCollectedSkills] = useState([]);
  const [checkedMissions, setCheckedMissions] = useState([]);
  const [airdropOpened, setAirdropOpened] = useState(false);
  const [killFeed, setKillFeed] = useState([]);
  const [airstrikeAlert, setAirstrikeAlert] = useState(false);
  const [targetPracticeOpen, setTargetPracticeOpen] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [zoneTransitionKey, setZoneTransitionKey] = useState(0);
  const [radarPingKey, setRadarPingKey] = useState(0);
  const [timeSpentSeconds, setTimeSpentSeconds] = useState(0);
  const [avatarDocked, setAvatarDocked] = useState(false);
  const [aboutPhotoUrl, setAboutPhotoUrl] = useState("/avatar.png");

  useEffect(() => {
    let active = true;
    fetch("/api/profile-photo", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.isCustom && data?.imageUrl) {
          setAboutPhotoUrl(data.imageUrl);
        }
      })
      .catch(() => {
        // Keep default cartoon /avatar.png on transient error
      });
    return () => {
      active = false;
    };
  }, []);

  const firedEventsRef = useRef(new Set());
  const soundRef = useRef(false);
  const lenisRef = useRef(null);
  const velocityRef = useRef(0);
  const prevSectionRef = useRef("lobby");
  const heroSlotRef = useRef(null);
  const aboutSlotRef = useRef(null);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    if (!deployed) return;
    const timer = setInterval(() => {
      if (!document.hidden) {
        setTimeSpentSeconds((s) => s + 1);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [deployed]);

  const playSfx = useCallback((kind) => {
    if (soundRef.current) {
      playTacticalSfx(kind);
    }
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        playTacticalSfx("tick");
      }
      return next;
    });
  }, []);

  const toggleOpsMode = useCallback(() => {
    setOpsMode((prev) => (prev === "day" ? "night" : "day"));
    if (soundRef.current) {
      playTacticalSfx("tick");
    }
  }, []);

  const getZoneClass = useCallback((sectionId) => {
    return ALT_SECTIONS.has(sectionId) ? "zone-graphite" : "zone-dark";
  }, []);

  const isSectionDark = useCallback(() => true, []);

  const pushKillFeed = useCallback((id, action, target) => {
    if (firedEventsRef.current.has(id)) return;
    firedEventsRef.current.add(id);

    setKillFeed((prev) => [
      ...prev.slice(-2),
      { id, actor: siteData.brand, action, target },
    ]);

    setTimeout(() => {
      setKillFeed((prev) => prev.filter((item) => item.id !== id));
    }, 3800);
  }, []);

  const triggerShake = useCallback(() => {
    setLandingShake(true);
    setTimeout(() => setLandingShake(false), 450);
  }, []);

  const triggerAirstrike = useCallback(() => {
    triggerShake();
    setAirstrikeAlert(true);
    if (soundRef.current) {
      playTacticalSfx("airdrop");
    }
    pushKillFeed(`airstrike-${Date.now()}`, "triggered", "SHOCKWAVE PROTOCOL");
    setTimeout(() => setAirstrikeAlert(false), 3200);
  }, [pushKillFeed, triggerShake]);

  const collectSkill = useCallback(
    (skillName) => {
      setCollectedSkills((prev) =>
        prev.includes(skillName) ? prev : [...prev, skillName]
      );
      pushKillFeed(`loot-${skillName}`, "equipped", skillName);
      if (soundRef.current) {
        playTacticalSfx("pickup");
      }
    },
    [pushKillFeed]
  );

  const checkMission = useCallback((missionId) => {
    setCheckedMissions((prev) =>
      prev.includes(missionId) ? prev : [...prev, missionId]
    );
  }, []);

  const openAirdrop = useCallback(() => {
    setAirdropOpened((prev) => {
      if (!prev) {
        if (soundRef.current) {
          playTacticalSfx("airdrop");
        }
        pushKillFeed("airdrop-open", "opened", "SKILL AIRDROP");
      }
      return true;
    });
  }, [pushKillFeed]);

  const scrollToTarget = useCallback((target, options = {}) => {
    const performScroll = () => {
      const navEl = document.getElementById("command-deck-navbar");
      const navHeight = navEl ? navEl.offsetHeight + 16 : 84;
      const offset = options.offset ?? -navHeight;
      const lenis = lenisRef.current;

      if (lenis) {
        lenis.scrollTo(target, {
          duration: options.duration ?? 1.05,
          offset,
        });
        return;
      }

      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
      const behavior = reduced ? "auto" : "smooth";

      if (typeof target === "number") {
        window.scrollTo({ top: Math.max(0, target), behavior });
      } else if (typeof target === "string") {
        const el = document.querySelector(target);
        if (!el) return;
        const top = el.getBoundingClientRect().top + window.scrollY + offset;
        window.scrollTo({ top: Math.max(0, top), behavior });
      }
    };

    if (isScrollLocked()) {
      requestAnimationFrame(() => requestAnimationFrame(performScroll));
    } else {
      performScroll();
    }
  }, []);

  const resetMatch = useCallback(() => {
    firedEventsRef.current.clear();
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.removeItem(BOOT_SEEN_KEY);
      } catch {
        // Ignore sessionStorage restrictions
      }
    }
    setVisitedSections(["lobby"]);
    setCollectedSkills([]);
    setCheckedMissions([]);
    setKillFeed([]);
    setAirdropOpened(false);
    setTimeSpentSeconds(0);
    setDeployed(false);
    scrollToTarget(0, { duration: 0.7 });
  }, [scrollToTarget]);

  useEffect(() => {
    const sections = siteData.navLinks
      .map((item) => document.getElementById(item.id))
      .filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible.length > 0) {
          const id = visible[0].target.id;
          setActiveSection(id);
          setVisitedSections((prev) =>
            prev.includes(id) ? prev : [...prev, id]
          );

          if (deployed && prevSectionRef.current !== id) {
            prevSectionRef.current = id;
            setZoneTransitionKey((k) => k + 1);
            setRadarPingKey((k) => k + 1);
            if (soundRef.current) {
              playTacticalSfx("whoosh");
            }
          }

          if (deployed) {
            if (id === "missions") {
              pushKillFeed("reached-missions", "entered", "Missions Zone");
            } else if (id === "board") {
              pushKillFeed("reached-board", "entered", "Squad Board");
            } else if (id === "rank-push") {
              pushKillFeed("reached-rank", "entered", "Rank Push");
            } else if (id === "squad-up") {
              pushKillFeed("reached-squad", "joined", "Squad Up");
            }
          }
        }
      },
      {
        rootMargin: "-25% 0px -45% 0px",
        threshold: [0.05, 0.15, 0.4, 0.7],
      }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, [deployed, pushKillFeed]);

  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;
      if (e.shiftKey && e.key.toLowerCase() === "a") {
        triggerAirstrike();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [triggerAirstrike]);

  return (
    <GameContext.Provider
      value={{
        deployed,
        setDeployed,
        landingShake,
        triggerShake,
        soundEnabled,
        toggleSound,
        opsMode,
        toggleOpsMode,
        getZoneClass,
        isSectionDark,
        playSfx,
        activeSection,
        setActiveSection,
        visitedSections,
        collectedSkills,
        collectSkill,
        checkedMissions,
        checkMission,
        airdropOpened,
        openAirdrop,
        killFeed,
        pushKillFeed,
        airstrikeAlert,
        triggerAirstrike,
        targetPracticeOpen,
        setTargetPracticeOpen,
        resumeOpen,
        setResumeOpen,
        resetMatch,
        scrollToTarget,
        lenisRef,
        velocityRef,
        zoneTransitionKey,
        radarPingKey,
        timeSpentSeconds,
        heroSlotRef,
        aboutSlotRef,
        avatarDocked,
        setAvatarDocked,
        aboutPhotoUrl,
        setAboutPhotoUrl,
      }}
    >
      <div className={landingShake ? "tactical-shake" : undefined}>
        {children}
      </div>
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error("useGame must be used inside GameProvider");
  }
  return ctx;
}
