"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Crown,
  Flame,
  Heart,
  Loader2,
  MessageSquarePlus,
  RotateCcw,
  Send,
  Shield,
  Sparkles,
  Star,
} from "lucide-react";
import {
  BOARD_AVATARS,
  RATING_RANKS,
  REVIEW_LIMITS,
  containsDisallowedUrl,
} from "@/lib/squadBoardConfig";
import { ClipRevealHeading, ScrambleText } from "@/components/TacticalPrimitives";
import { SectionBackground } from "@/components/SectionBackground";
import { useGame } from "@/components/GameContext";

const CHAMFER_CARD_CLIP =
  "polygon(16px 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%, 0 16px)";
const CHAMFER_BTN_CLIP =
  "polygon(9px 0, 100% 0, calc(100% - 9px) 100%, 0 100%)";

const STORAGE_REACTED_KEY = "shubham_board_reacted_v1";
const REVIEW_FETCH_TIMEOUT_MS = 5000;

const BURST_DOTS = [
  { bx: "-36px", by: "-34px", color: "#00f0ff", delay: "0ms" },
  { bx: "-14px", by: "-48px", color: "#19f5b0", delay: "30ms" },
  { bx: "16px", by: "-46px", color: "#8b5cf6", delay: "20ms" },
  { bx: "38px", by: "-32px", color: "#00f0ff", delay: "40ms" },
  { bx: "-44px", by: "-12px", color: "#ff2e93", delay: "50ms" },
  { bx: "44px", by: "-10px", color: "#ffd54a", delay: "35ms" },
];

function computeDeterministicTilt(id) {
  let hash = 0;
  const str = String(id || "0");
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) % 997;
  }
  const tilt = ((hash % 41) - 20) / 10; // -2.0deg .. +2.0deg
  return Number(tilt.toFixed(1));
}

function formatUtcDate(iso) {
  if (!iso || typeof iso !== "string") return "";
  return iso.slice(0, 10);
}

function useCountUp(target, trigger, disabled, duration = 650) {
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (disabled) {
      const t = setTimeout(() => setVal(target), 0);
      return () => clearTimeout(t);
    }
    if (!trigger) return undefined;

    const startTime = performance.now();
    let rafId = 0;
    const step = (now) => {
      const p = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(eased * target));
      if (p < 1) rafId = requestAnimationFrame(step);
      else setVal(target);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [disabled, duration, target, trigger]);

  return disabled ? target : val;
}

function GamerPresetAvatar({ avatarId, size = "md" }) {
  const preset =
    BOARD_AVATARS.find((a) => a.id === avatarId) || BOARD_AVATARS[0];
  const dim = size === "sm" ? "h-8 w-8" : "h-9 w-9";
  const iconSize = "h-4 w-4";

  const renderGlyph = () => {
    switch (preset.id) {
      case "arcade-crown":
        return <Crown className={iconSize} style={{ color: preset.accent }} />;
      case "stealth-hood":
        return <Shield className={iconSize} style={{ color: preset.accent }} />;
      case "cyber-lynx":
        return <Sparkles className={iconSize} style={{ color: preset.accent }} />;
      case "mecha-unit":
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke={preset.accent} strokeWidth="2" className={iconSize} aria-hidden="true">
            <rect x="4" y="6" width="16" height="12" rx="2" />
            <line x1="8" y1="12" x2="11" y2="12" />
            <line x1="13" y1="12" x2="16" y2="12" />
            <line x1="12" y1="3" x2="12" y2="6" />
          </svg>
        );
      case "recon-optic":
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke={preset.accent} strokeWidth="2" className={iconSize} aria-hidden="true">
            <circle cx="12" cy="12" r="7" />
            <circle cx="12" cy="12" r="2.2" />
            <line x1="12" y1="2" x2="12" y2="5" />
            <line x1="12" y1="19" x2="12" y2="22" />
            <line x1="2" y1="12" x2="5" y2="12" />
            <line x1="19" y1="12" x2="22" y2="12" />
          </svg>
        );
      case "phantom-mask":
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke={preset.accent} strokeWidth="2" className={iconSize} aria-hidden="true">
            <path d="M5 10c0-4 3-7 7-7s7 3 7 7v8l-3.5-2-3.5 2-3.5-2L5 18z" />
            <circle cx="9.5" cy="10.5" r="1" fill={preset.accent} />
            <circle cx="14.5" cy="10.5" r="1" fill={preset.accent} />
          </svg>
        );
      case "apex-crest":
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke={preset.accent} strokeWidth="2" className={iconSize} aria-hidden="true">
            <polygon points="12 2 21 12 12 22 3 12" />
            <polygon points="12 7 16 12 12 17 8 12" />
          </svg>
        );
      case "cyber-visor":
      default:
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke={preset.accent} strokeWidth="2" className={iconSize} aria-hidden="true">
            <path d="M4 10a8 8 0 0 1 16 0v3a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" />
            <line x1="7" y1="11" x2="17" y2="11" />
          </svg>
        );
    }
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center border bg-[#060916] ${dim}`}
      style={{
        clipPath: CHAMFER_BTN_CLIP,
        borderColor: `${preset.accent}77`,
      }}
    >
      {renderGlyph()}
    </span>
  );
}

function ClapIcon({ className = "h-3.5 w-3.5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 3v3" />
      <path d="M7.5 4.5l1.5 2.5" />
      <path d="M16.5 4.5l-1.5 2.5" />
      <path d="M8 14l-2.5 2.5a2.1 2.1 0 0 0 3 3L14 14l3.5-3.5a1.5 1.5 0 0 0-2.1-2.1L12 11.8l-1.9-1.9A1.5 1.5 0 0 0 8 12l2 2z" />
    </svg>
  );
}

export function SquadBoardSection() {
  const prefersReduced = useReducedMotion();
  const { playSfx, getZoneClass } = useGame();
  const sectionRef = useRef(null);

  const [inView, setInView] = useState(false);
  const [entered, setEntered] = useState(false);

  const [boardState, setBoardState] = useState({
    loading: true,
    offline: false,
    reviews: [],
    total: 0,
    topQuotes: [],
  });
  const [loadingMore, setLoadingMore] = useState(false);

  // Form states
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [rating, setRating] = useState(5);
  const [avatar, setAvatar] = useState(BOARD_AVATARS[0].id);
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  // Browser reaction tracking: { [reviewId]: "fire" | "clap" | "heart" }
  const [reactedMap, setReactedMap] = useState({});
  const [poppedKey, setPoppedKey] = useState("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_REACTED_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object") {
          setTimeout(() => setReactedMap(parsed), 0);
        }
      }
    } catch {
      // Ignore storage failures safely
    }
  }, []);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setEntered(true);
      },
      { threshold: 0.16 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const loadReviews = useCallback(async (signal) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REVIEW_FETCH_TIMEOUT_MS);

    const onParentAbort = () => controller.abort();
    if (signal) {
      if (signal.aborted) {
        clearTimeout(timeoutId);
        return;
      }
      signal.addEventListener("abort", onParentAbort, { once: true });
    }

    try {
      const res = await fetch("/api/reviews?offset=0&limit=9", {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      if (signal?.aborted) return;
      setBoardState({
        loading: false,
        offline: Boolean(data?.offline),
        reviews: Array.isArray(data?.reviews) ? data.reviews : [],
        total: Number(data?.total) || 0,
        topQuotes: Array.isArray(data?.topQuotes) ? data.topQuotes : [],
      });
    } catch {
      if (signal?.aborted) return;
      setBoardState((prev) => ({
        ...prev,
        loading: false,
        offline: true,
      }));
    } finally {
      clearTimeout(timeoutId);
      if (signal) {
        signal.removeEventListener("abort", onParentAbort);
      }
    }
  }, []);

  // Load newest 9 reviews on mount with 5s timeout safety
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      loadReviews(controller.signal);
    }, 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [loadReviews]);

  const handleRetryBoard = useCallback(() => {
    playSfx("tick");
    setBoardState((prev) => ({ ...prev, loading: true, offline: false }));
    loadReviews();
  }, [loadReviews, playSfx]);

  const handleLoadMore = useCallback(async () => {
    if (loadingMore) return;
    playSfx("tick");
    setLoadingMore(true);
    try {
      const res = await fetch(
        `/api/reviews?offset=${boardState.reviews.length}&limit=9`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (Array.isArray(data?.reviews)) {
        setBoardState((prev) => {
          const existingIds = new Set(prev.reviews.map((r) => r.id));
          const merged = [
            ...prev.reviews,
            ...data.reviews.filter((r) => !existingIds.has(r.id)),
          ];
          return {
            ...prev,
            reviews: merged,
            total: Number(data?.total) || merged.length,
          };
        });
      }
    } catch {
      // Ignore transient load-more failure
    } finally {
      setLoadingMore(false);
    }
  }, [boardState.reviews.length, loadingMore, playSfx]);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      if (submitting) return;
      setFormError("");
      setSubmitSuccess(false);

      const cleanName = name.trim();
      const cleanRole = role.trim();
      const cleanMessage = message.trim();

      if (cleanName.length < REVIEW_LIMITS.nameMin) {
        setFormError("Enter your name (at least 2 characters).");
        return;
      }
      if (cleanMessage.length < REVIEW_LIMITS.messageMin) {
        setFormError("Write a short review (at least 3 characters).");
        return;
      }
      if (
        containsDisallowedUrl(cleanName) ||
        containsDisallowedUrl(cleanRole) ||
        containsDisallowedUrl(cleanMessage)
      ) {
        setFormError("Links and URLs are not allowed on the Squad Board.");
        return;
      }

      playSfx("tick");
      setSubmitting(true);

      try {
        const res = await fetch("/api/reviews", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: cleanName,
            role: cleanRole,
            rating,
            avatar,
            message: cleanMessage,
            website: honeypot,
          }),
        });

        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          setFormError(
            payload?.error || "Could not post your note right now. Please try again."
          );
          return;
        }

        setName("");
        setRole("");
        setMessage("");
        setRating(5);
        setSubmitSuccess(true);
        setBurstKey((n) => n + 1);
      } catch {
        setFormError("Network error — could not reach the review server.");
      } finally {
        setSubmitting(false);
      }
    },
    [avatar, honeypot, message, name, playSfx, rating, role, submitting]
  );

  const handleReact = useCallback(
    async (reviewId, reactionKey) => {
      if (reactedMap[reviewId]) return;
      playSfx("tick");

      const popId = `${reviewId}:${reactionKey}`;
      setPoppedKey(popId);
      setTimeout(() => {
        setPoppedKey((cur) => (cur === popId ? "" : cur));
      }, 280);

      const nextMap = { ...reactedMap, [reviewId]: reactionKey };
      setReactedMap(nextMap);
      try {
        window.localStorage.setItem(STORAGE_REACTED_KEY, JSON.stringify(nextMap));
      } catch {
        // Ignore storage failures
      }

      setBoardState((prev) => ({
        ...prev,
        reviews: prev.reviews.map((item) =>
          item.id === reviewId
            ? {
                ...item,
                reactions: {
                  ...item.reactions,
                  [reactionKey]: (item.reactions?.[reactionKey] || 0) + 1,
                },
              }
            : item
        ),
      }));

      try {
        const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}/react`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reaction: reactionKey }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.reactions) {
            setBoardState((prev) => ({
              ...prev,
              reviews: prev.reviews.map((item) =>
                item.id === reviewId ? { ...item, reactions: data.reactions } : item
              ),
            }));
          }
        }
      } catch {
        // Keep optimistic state on transient error
      }
    },
    [playSfx, reactedMap]
  );

  const displayedTotal = useCountUp(
    boardState.total,
    entered,
    Boolean(prefersReduced)
  );
  const formattedCount = `${String(displayedTotal).padStart(2, "0")} REVIEWS`;

  const hasMore = boardState.reviews.length < boardState.total;
  const marqueeQuotes = useMemo(() => {
    if (boardState.topQuotes.length === 0) return [];
    return [...boardState.topQuotes, ...boardState.topQuotes];
  }, [boardState.topQuotes]);

  const remainingChars = REVIEW_LIMITS.messageMax - message.length;

  return (
    <section
      id="board"
      ref={sectionRef}
      aria-labelledby="squad-board-heading"
      className={`${getZoneClass(
        "board"
      )} section-rhythm relative z-20 overflow-hidden transition-colors duration-500`}
    >
      {/* Seamless Cyan-to-Violet Divider Line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-px w-full"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(0, 240, 255, 0.65) 32%, rgba(139, 92, 246, 0.65) 68%, transparent 100%)",
        }}
      />

      <SectionBackground
        word="BOARD"
        variant="about"
        paused={!inView && !prefersReduced}
        interactiveParallax={false}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        {/* HEADER */}
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <ClipRevealHeading>
            <div className="flex items-center gap-3">
              <span className="h-1 w-8 bg-[#00f0ff]" />
              <ScrambleText
                text="06 // SQUAD BOARD"
                className="text-xs font-bold tracking-[0.25em] uppercase text-[#00f0ff]"
              />
            </div>
            <h2
              id="squad-board-heading"
              className="font-display velocity-skew mt-2 text-4xl font-bold tracking-wider uppercase italic text-[var(--zone-text)] sm:text-5xl"
            >
              DROP YOUR REVIEW.
            </h2>
            <p className="mt-2 font-rajdhani text-base font-medium text-[#b8c4e0] sm:text-lg">
              Leave feedback on my portfolio, rate your experience, or drop a quick note on the wall.
            </p>
          </ClipRevealHeading>

          {/* Animated Counter Badge */}
          <div
            className="font-orbitron inline-flex shrink-0 items-center gap-2 self-start border border-[#00f0ff]/40 bg-[#080b19]/90 px-4 py-2 backdrop-blur-md sm:self-end"
            style={{ clipPath: CHAMFER_BTN_CLIP }}
          >
            <span className="h-2 w-2 rounded-full bg-[#19f5b0]" />
            <span className="text-xs font-extrabold tracking-[0.18em] text-[#eaf6ff] tabular-nums">
              {formattedCount}
            </span>
          </div>
        </div>

        {/* Subtle Best-Rated Quotes Marquee */}
        {marqueeQuotes.length > 0 && (
          <div
            aria-label="Top rated quotes"
            className="mt-7 overflow-hidden border-y border-[#00f0ff]/18 bg-[#070a18]/70 py-2.5 backdrop-blur-sm"
          >
            <div
              className={`flex w-max items-center gap-8 ${
                !prefersReduced ? "board-marquee-track" : ""
              }`}
            >
              {marqueeQuotes.map((q, qIdx) => (
                <div
                  key={`${q.id}-${qIdx}`}
                  className="inline-flex items-center gap-2.5 whitespace-nowrap px-2 font-rajdhani text-sm text-[#cbd5f5]"
                >
                  <span className="font-orbitron text-[10px] font-bold text-[#ffd54a]">
                    {"★".repeat(Math.max(1, Math.min(5, q.rating)))}
                  </span>
                  <span className="italic">&ldquo;{q.message}&rdquo;</span>
                  <span className="font-orbitron text-[10px] font-bold tracking-wider text-[#00f0ff] uppercase">
                    — {q.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MAIN TWO-COLUMN LAYOUT: LEFT FORM / RIGHT PINBOARD */}
        <div className="mt-9 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* LEFT: POST A NOTE PANEL */}
          <div className="group/form relative lg:col-span-5">
            <div
              className="relative overflow-hidden p-[1.5px]"
              style={{ clipPath: CHAMFER_CARD_CLIP }}
            >
              {/* Rotating Conic Neon Border on Focus */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[#00f0ff]/30"
              />
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute top-1/2 left-1/2 aspect-square w-[220%] opacity-0 transition-opacity duration-300 group-focus-within/form:opacity-100 ${
                  !prefersReduced ? "missions-conic-spin-8s" : ""
                }`}
                style={{
                  background:
                    "conic-gradient(from 0deg, #00f0ff 0deg, #8b5cf6 130deg, #ff2e93 250deg, #00f0ff 360deg)",
                }}
              />

              <div
                className="relative bg-[#070a18]/94 p-6 backdrop-blur-md"
                style={{ clipPath: CHAMFER_CARD_CLIP }}
              >
                <div className="mb-5 flex items-center justify-between border-b border-[#00f0ff]/20 pb-3">
                  <span className="font-orbitron inline-flex items-center gap-2 text-xs font-extrabold tracking-[0.2em] text-[#00f0ff] uppercase">
                    <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                    POST A NOTE
                  </span>
                  <span
                    className={`font-orbitron text-[10px] font-bold tracking-wider uppercase ${
                      boardState.offline ? "text-[#ff2e93]" : "text-[#19f5b0]"
                    }`}
                  >
                    {boardState.offline ? "BOARD OFFLINE" : "MODERATION ACTIVE"}
                  </span>
                </div>

                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  {/* Honeypot Anti-Spam Hidden Input */}
                  <input
                    type="text"
                    name="website"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="sr-only"
                  />

                  <div>
                    <label
                      htmlFor="board-name"
                      className="font-orbitron mb-1.5 block text-[10px] font-bold tracking-[0.18em] text-[#cbd5f5] uppercase"
                    >
                      NAME <span className="text-[#ff2e93]">*</span>
                    </label>
                    <input
                      id="board-name"
                      type="text"
                      required
                      maxLength={REVIEW_LIMITS.nameMax}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Player One"
                      className="w-full border border-[#00f0ff]/30 bg-[#05060f] px-3.5 py-2.5 font-rajdhani text-sm font-semibold text-[#eaf6ff] placeholder-[#8a96b8]/55 focus:border-[#00f0ff] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="board-role"
                      className="font-orbitron mb-1.5 block text-[10px] font-bold tracking-[0.18em] text-[#cbd5f5] uppercase"
                    >
                      ROLE OR COMPANY{" "}
                      <span className="text-[#8a96b8]">(OPTIONAL)</span>
                    </label>
                    <input
                      id="board-role"
                      type="text"
                      maxLength={REVIEW_LIMITS.roleMax}
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="Developer / Teammate / Recruiter"
                      className="w-full border border-[#00f0ff]/30 bg-[#05060f] px-3.5 py-2.5 font-rajdhani text-sm font-semibold text-[#eaf6ff] placeholder-[#8a96b8]/55 focus:border-[#00f0ff] focus:outline-none"
                    />
                  </div>

                  {/* 1 to 5 Glowing Stars Labeled as RANK */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="font-orbitron text-[10px] font-bold tracking-[0.18em] text-[#cbd5f5] uppercase">
                        RANK RATING
                      </span>
                      <span
                        className="font-orbitron text-[10px] font-extrabold tracking-[0.18em] uppercase"
                        style={{
                          color:
                            rating === 5
                              ? "#ffd54a"
                              : rating === 4
                              ? "#c4b5fd"
                              : rating === 3
                              ? "#00f0ff"
                              : "#8a96b8",
                        }}
                      >
                        {RATING_RANKS[rating]} ({rating}/5)
                      </span>
                    </div>

                    <div
                      role="radiogroup"
                      aria-label="Rating rank from Bronze 1 to Legend 5"
                      className="flex items-center gap-2 border border-[#00f0ff]/25 bg-[#05060f] px-3 py-2"
                    >
                      {[1, 2, 3, 4, 5].map((starVal) => {
                        const litStar = starVal <= rating;
                        return (
                          <button
                            key={starVal}
                            type="button"
                            role="radio"
                            aria-checked={rating === starVal}
                            aria-label={`${starVal} stars - ${RATING_RANKS[starVal]}`}
                            onClick={() => {
                              playSfx("tick");
                              setRating(starVal);
                            }}
                            className="cursor-pointer p-1 transition-transform duration-150 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff]"
                          >
                            <Star
                              className="h-5 w-5"
                              fill={
                                litStar
                                  ? rating === 5
                                    ? "#ffd54a"
                                    : "#00f0ff"
                                  : "none"
                              }
                              stroke={
                                litStar
                                  ? rating === 5
                                    ? "#ffd54a"
                                    : "#00f0ff"
                                  : "#4b5575"
                              }
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 8 Gamer Avatar Presets */}
                  <div>
                    <span className="font-orbitron mb-2 block text-[10px] font-bold tracking-[0.18em] text-[#cbd5f5] uppercase">
                      PICK GAMER AVATAR
                    </span>
                    <div className="grid grid-cols-4 gap-2">
                      {BOARD_AVATARS.map((preset) => {
                        const active = avatar === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              playSfx("tick");
                              setAvatar(preset.id);
                            }}
                            title={preset.label}
                            aria-label={preset.label}
                            aria-pressed={active}
                            className={`flex cursor-pointer flex-col items-center justify-center gap-1 border py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff] ${
                              active
                                ? "border-[#00f0ff] bg-[#00f0ff]/12"
                                : "border-[#8a96b8]/25 bg-[#05060f] hover:border-[#00f0ff]/55"
                            }`}
                          >
                            <GamerPresetAvatar avatarId={preset.id} size="sm" />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Message + Live Char Counter */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="board-message"
                        className="font-orbitron text-[10px] font-bold tracking-[0.18em] text-[#cbd5f5] uppercase"
                      >
                        MESSAGE <span className="text-[#ff2e93]">*</span>
                      </label>
                      <span
                        className={`font-orbitron text-[10px] font-bold tabular-nums ${
                          remainingChars < 30
                            ? "text-[#ff2e93]"
                            : "text-[#8a96b8]"
                        }`}
                      >
                        {message.length} / {REVIEW_LIMITS.messageMax}
                      </span>
                    </div>
                    <textarea
                      id="board-message"
                      required
                      rows={3}
                      maxLength={REVIEW_LIMITS.messageMax}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Share feedback, thoughts on my projects, or a quick GG..."
                      className="w-full resize-none border border-[#00f0ff]/30 bg-[#05060f] px-3.5 py-2.5 font-rajdhani text-sm font-medium text-[#eaf6ff] placeholder-[#8a96b8]/55 focus:border-[#00f0ff] focus:outline-none"
                    />
                  </div>

                  {formError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 border border-[#ff2e93]/70 bg-[#ff2e93]/12 px-3 py-2.5 font-rajdhani text-sm font-semibold text-[#ffd5e6]"
                    >
                      <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#ff2e93]"
                        aria-hidden="true"
                      />
                      <span>{formError}</span>
                    </div>
                  )}

                  {submitSuccess && (
                    <div
                      role="status"
                      className="relative flex items-center gap-2 border border-[#19f5b0]/75 bg-[#19f5b0]/12 px-3 py-2.5 font-orbitron text-[11px] font-extrabold tracking-[0.14em] text-[#19f5b0] uppercase"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>NOTE SENT // AWAITING APPROVAL</span>

                      {!prefersReduced && burstKey > 0 && (
                        <div
                          key={burstKey}
                          aria-hidden="true"
                          className="pointer-events-none absolute top-1/2 left-1/2"
                        >
                          {BURST_DOTS.map((d, bIdx) => (
                            <span
                              key={bIdx}
                              className="board-burst-particle absolute h-2 w-2 rounded-full"
                              style={{
                                backgroundColor: d.color,
                                animationDelay: d.delay,
                                "--bx": d.bx,
                                "--by": d.by,
                              }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="relative pt-1">
                    {!prefersReduced && (
                      <span
                        aria-hidden="true"
                        className="missions-repo-pulse pointer-events-none absolute inset-x-0 top-1 bottom-0 -z-10 bg-gradient-to-r from-[#00f0ff]/55 to-[#8b5cf6]/55 blur-sm"
                        style={{ clipPath: CHAMFER_BTN_CLIP }}
                      />
                    )}
                    <button
                      type="submit"
                      disabled={submitting}
                      className="font-orbitron inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-gradient-to-r from-[#00f0ff] via-[#38bdf8] to-[#8b5cf6] px-5 py-3 text-xs font-black tracking-[0.18em] text-[#05060f] uppercase transition-transform duration-150 hover:brightness-110 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
                      style={{ clipPath: CHAMFER_BTN_CLIP }}
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Send className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>{submitting ? "POSTING..." : "POST TO BOARD"}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>

          {/* RIGHT: MASONRY PINBOARD OR EMPTY STATE */}
          <div className="lg:col-span-7">
            {boardState.loading ? (
              <div
                className="flex min-h-[340px] items-center justify-center border border-[#00f0ff]/25 bg-[#070a18]/80 p-8"
                style={{ clipPath: CHAMFER_CARD_CLIP }}
              >
                <div className="flex items-center gap-3 font-orbitron text-xs font-bold tracking-[0.2em] text-[#00f0ff] uppercase">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>LOADING SQUAD BOARD...</span>
                </div>
              </div>
            ) : boardState.offline ? (
              <div
                className="flex min-h-[340px] flex-col items-center justify-center border border-dashed border-[#ff2e93]/55 bg-[#070a18]/88 p-8 text-center backdrop-blur-md"
                style={{ clipPath: CHAMFER_CARD_CLIP }}
              >
                <AlertTriangle
                  className="mb-3 h-7 w-7 text-[#ff2e93]"
                  aria-hidden="true"
                />
                <h3 className="font-orbitron text-base font-extrabold tracking-[0.18em] text-[#eaf6ff] uppercase sm:text-lg">
                  BOARD OFFLINE {"//"} DATABASE PENDING
                </h3>
                <p className="mt-2 max-w-sm font-rajdhani text-base text-[#9aa8c8]">
                  Squad Board storage is not connected right now. Approved visitor notes will appear here once configured.
                </p>
                <button
                  type="button"
                  onClick={handleRetryBoard}
                  className="font-orbitron mt-5 inline-flex min-h-[44px] cursor-pointer items-center gap-2 border border-[#00f0ff]/60 bg-[#05060f] px-5 py-2.5 text-xs font-extrabold tracking-[0.18em] text-[#00f0ff] uppercase transition-colors hover:bg-[#00f0ff]/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff]"
                  style={{ clipPath: CHAMFER_BTN_CLIP }}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>RETRY CONNECTION</span>
                </button>
              </div>
            ) : boardState.reviews.length === 0 ? (
              <div
                className="flex min-h-[340px] flex-col items-center justify-center border border-dashed border-[#00f0ff]/45 bg-[#070a18]/88 p-8 text-center backdrop-blur-md"
                style={{ clipPath: CHAMFER_CARD_CLIP }}
              >
                <div
                  className={`mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-[#00f0ff]/65 bg-[#05060f] text-[#00f0ff] ${
                    !prefersReduced ? "animate-pulse" : ""
                  }`}
                >
                  <ArrowLeft className="hidden h-5 w-5 lg:block" aria-hidden="true" />
                  <ArrowUp className="h-5 w-5 lg:hidden" aria-hidden="true" />
                </div>
                <h3 className="font-orbitron text-base font-extrabold tracking-[0.18em] text-[#eaf6ff] uppercase sm:text-lg">
                  NO NOTES YET {"//"} BE THE FIRST PLAYER TO POST
                </h3>
                <p className="mt-2 max-w-sm font-rajdhani text-base text-[#9aa8c8]">
                  Visitor reviews pin straight onto this board. Drop the first note using the terminal beside it.
                </p>
              </div>
            ) : (
              <div>
                {/* Masonry Pinboard (1 col mobile, 2 cols desktop) */}
                <div className="columns-1 gap-5 space-y-5 md:columns-2">
                  {boardState.reviews.map((review, idx) => {
                    const tilt = computeDeterministicTilt(review.id);
                    const ratingVal = Math.max(1, Math.min(5, review.rating || 5));
                    const isLegendary = ratingVal === 5;
                    const isEpic = ratingVal === 4;
                    const isRare = ratingVal === 3;
                    const myReaction = reactedMap[review.id] || null;

                    const borderClass = isLegendary
                      ? "border-[#ffd54a]/80 shadow-[0_12px_28px_-12px_rgba(255,213,74,0.42)]"
                      : isEpic
                      ? "border-[#8b5cf6]/75 shadow-[0_12px_26px_-12px_rgba(139,92,246,0.38)]"
                      : isRare
                      ? "border-[#00f0ff]/65 shadow-[0_12px_24px_-12px_rgba(0,240,255,0.3)]"
                      : "border-[#8a96b8]/35";

                    const pinColor = isLegendary
                      ? "#ffd54a"
                      : isEpic
                      ? "#8b5cf6"
                      : isRare
                      ? "#00f0ff"
                      : "#8a96b8";

                    return (
                      <motion.article
                        key={review.id}
                        initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                        animate={
                          entered || prefersReduced
                            ? { opacity: 1, y: 0 }
                            : { opacity: 0, y: 18 }
                        }
                        transition={{
                          duration: prefersReduced ? 0.1 : 0.4,
                          delay: prefersReduced ? 0 : Math.min(idx, 8) * 0.05,
                        }}
                        style={{
                          transform: prefersReduced
                            ? undefined
                            : `rotate(${tilt}deg)`,
                          clipPath: CHAMFER_CARD_CLIP,
                        }}
                        className={`group/note relative break-inside-avoid overflow-hidden border bg-[#070a18]/94 p-5 backdrop-blur-md transition-transform duration-200 hover:-translate-y-1 hover:rotate-0 ${borderClass}`}
                      >
                        {/* Legendary Gold/Pink Foil Shimmer */}
                        {isLegendary && !prefersReduced && (
                          <div
                            aria-hidden="true"
                            className="missions-foil-sweep pointer-events-none absolute inset-y-0 left-0 z-10 w-1/3 bg-gradient-to-r from-transparent via-[#ff2e93]/14 to-transparent"
                          />
                        )}

                        {/* Corner Brackets on Hover */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-1 left-1 z-20 h-3 w-3 border-t-2 border-l-2 border-[#00f0ff] opacity-0 transition-opacity duration-200 group-hover/note:opacity-100"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute right-1 bottom-1 z-20 h-3 w-3 border-r-2 border-b-2 border-[#8b5cf6] opacity-0 transition-opacity duration-200 group-hover/note:opacity-100"
                        />

                        {/* Glowing Neon Pin at Top Center */}
                        <div className="mb-3 flex items-center justify-center">
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 rounded-full"
                            style={{
                              backgroundColor: pinColor,
                              boxShadow: `0 0 10px ${pinColor}`,
                            }}
                          />
                        </div>

                        {/* Author Header */}
                        <div className="relative z-10 flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <GamerPresetAvatar avatarId={review.avatar} />
                            <div className="min-w-0">
                              <h3 className="font-orbitron truncate text-sm font-extrabold tracking-wide text-[#eaf6ff] uppercase">
                                {review.name}
                              </h3>
                              {review.role && (
                                <p className="truncate font-rajdhani text-xs font-semibold text-[#8a96b8]">
                                  {review.role}
                                </p>
                              )}
                            </div>
                          </div>

                          <span className="font-orbitron shrink-0 text-[9px] font-bold tracking-wider text-[#8a96b8]">
                            {formatUtcDate(review.created_at)}
                          </span>
                        </div>

                        {/* Stars */}
                        <div className="relative z-10 mt-3 flex items-center gap-1">
                          {Array.from({ length: 5 }, (_, sIdx) => (
                            <Star
                              key={sIdx}
                              className="h-3.5 w-3.5"
                              fill={sIdx < ratingVal ? pinColor : "none"}
                              stroke={sIdx < ratingVal ? pinColor : "#4b5575"}
                            />
                          ))}
                          <span
                            className="font-orbitron ml-1.5 text-[9px] font-extrabold tracking-[0.16em]"
                            style={{ color: pinColor }}
                          >
                            {RATING_RANKS[ratingVal]}
                          </span>
                        </div>

                        {/* Plain Text Message (XSS Safe) */}
                        <p className="relative z-10 mt-3 whitespace-pre-line font-rajdhani text-sm leading-relaxed text-[#cbd5f5]">
                          {review.message}
                        </p>

                        {/* 3 Reaction Buttons */}
                        <div className="relative z-10 mt-4 flex items-center gap-2 border-t border-white/10 pt-3">
                          {[
                            { key: "fire", label: "Fire reaction", icon: Flame, activeColor: "#ffd54a" },
                            { key: "clap", label: "Clap reaction", icon: ClapIcon, activeColor: "#00f0ff" },
                            { key: "heart", label: "Heart reaction", icon: Heart, activeColor: "#ff2e93" },
                          ].map((btn) => {
                            const IconComp = btn.icon;
                            const count = review.reactions?.[btn.key] || 0;
                            const isMine = myReaction === btn.key;
                            const isPopping = poppedKey === `${review.id}:${btn.key}`;
                            return (
                              <button
                                key={btn.key}
                                type="button"
                                disabled={Boolean(myReaction)}
                                onClick={() => handleReact(review.id, btn.key)}
                                aria-label={`${btn.label}: ${count}`}
                                aria-pressed={isMine}
                                className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-orbitron text-[10px] font-bold transition-transform duration-150 ${
                                  isPopping && !prefersReduced ? "scale-125" : "scale-100"
                                } ${
                                  isMine
                                    ? "border-[#00f0ff]/80 bg-[#00f0ff]/15 text-[#eaf6ff]"
                                    : myReaction
                                    ? "cursor-default border-white/10 bg-[#05060f] text-[#8a96b8] opacity-65"
                                    : "cursor-pointer border-white/15 bg-[#05060f] text-[#b8c4e0] hover:border-[#00f0ff]/60 hover:text-[#eaf6ff]"
                                }`}
                              >
                                <IconComp
                                  className="h-3 w-3"
                                  style={{ color: isMine ? btn.activeColor : undefined }}
                                />
                                <span className="tabular-nums">{count}</span>
                              </button>
                            );
                          })}
                        </div>
                      </motion.article>
                    );
                  })}
                </div>

                {hasMore && (
                  <div className="mt-7 flex justify-center">
                    <button
                      type="button"
                      onClick={handleLoadMore}
                      disabled={loadingMore}
                      className="font-orbitron inline-flex cursor-pointer items-center gap-2 border border-[#00f0ff]/55 bg-[#070a18] px-6 py-2.5 text-xs font-extrabold tracking-[0.18em] text-[#00f0ff] uppercase transition-colors hover:bg-[#00f0ff]/12 disabled:opacity-50"
                      style={{ clipPath: CHAMFER_BTN_CLIP }}
                    >
                      {loadingMore && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      )}
                      <span>{loadingMore ? "LOADING..." : "LOAD MORE"}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
