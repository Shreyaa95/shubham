"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Code2,
  MessageCircle,
  Users,
} from "lucide-react";
import { siteData } from "@/data";
import { useGame } from "@/components/GameContext";

const CHAMFER_CARD_CLIP =
  "polygon(16px 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%, 0 16px)";
const CHAMFER_BTN_CLIP =
  "polygon(9px 0, 100% 0, calc(100% - 9px) 100%, 0 100%)";

const MESSAGE_MAX_LEN = 500;

const MISSION_TYPES = [
  { id: "COLLAB", label: "COLLAB", icon: Users },
  { id: "HIRE ME", label: "HIRE ME", icon: Briefcase },
  { id: "PROJECT", label: "PROJECT", icon: Code2 },
  { id: "SAY HI", label: "SAY HI", icon: MessageCircle },
];

const SPARK_BURST = Array.from({ length: 12 }, (_, idx) => {
  const angle = (idx * 360) / 12;
  const dist = 42 + (idx % 3) * 18;
  const rad = (angle * Math.PI) / 180;
  return {
    id: idx,
    bx: `${Math.round(Math.cos(rad) * dist)}px`,
    by: `${Math.round(Math.sin(rad) * dist)}px`,
    color: idx % 3 === 0 ? "#00f0ff" : idx % 3 === 1 ? "#8b5cf6" : "#ff2e93",
    delay: `${(idx % 4) * 25}ms`,
  };
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactForm() {
  const { playSfx, pushKillFeed } = useGame();
  const prefersReduced = useReducedMotion();

  const [missionType, setMissionType] = useState("COLLAB");
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    message: "",
  });
  const [honeypot, setHoneypot] = useState("");

  const [isTyping, setIsTyping] = useState(false);
  const [sending, setSending] = useState(false);
  const [connectStep, setConnectStep] = useState(0);
  const [inviteSent, setInviteSent] = useState(false);
  const [flashTick, setFlashTick] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");
  const [shakeTick, setShakeTick] = useState(0);

  const sendTimersRef = useRef([]);

  useEffect(() => {
    const timers = sendTimersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, []);

  const hasTypedContent = Boolean(
    formData.firstName || formData.lastName || formData.email || formData.message
  );
  const statusLabel = sending
    ? "SENDING"
    : inviteSent
    ? "SENT"
    : isTyping || hasTypedContent
    ? "TYPING..."
    : "READY";

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "message" ? value.slice(0, MESSAGE_MAX_LEN) : value,
    }));
    if (errorMsg) setErrorMsg("");
    if (inviteSent) setInviteSent(false);
  };

  const triggerValidationError = (msg) => {
    setErrorMsg(msg);
    setShakeTick((n) => n + 1);
    playSfx("tick");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (sending) return;

    // Silent anti-spam trap if honeypot is populated
    if (honeypot.trim().length > 0) {
      setFormData({ firstName: "", lastName: "", email: "", message: "" });
      setInviteSent(true);
      setFlashTick((n) => n + 1);
      return;
    }

    const first = formData.firstName.trim();
    const last = formData.lastName.trim();
    const email = formData.email.trim();
    const message = formData.message.trim();

    if (!first || !last || !email || !message) {
      triggerValidationError("Complete all squad invite fields before deploying.");
      return;
    }
    if (!EMAIL_RE.test(email)) {
      triggerValidationError("Enter a valid player email address.");
      return;
    }

    const fullName = `${first} ${last}`.trim();
    const taggedMessage = `[Type: ${missionType}] ${message}`;
    const subject = encodeURIComponent(
      `[${missionType}] Squad Invite from ${fullName || "Teammate"}`
    );
    const body = encodeURIComponent(
      `Name: ${fullName}\nEmail: ${email}\n\nMessage:\n${taggedMessage}`
    );

    setErrorMsg("");
    setInviteSent(false);
    setSending(true);
    setConnectStep(1);
    playSfx("tick");

    sendTimersRef.current.forEach((t) => clearTimeout(t));
    sendTimersRef.current = [];

    const stepDelay = prefersReduced ? 40 : 110;
    for (let s = 2; s <= 5; s += 1) {
      sendTimersRef.current.push(
        setTimeout(() => setConnectStep(s), (s - 1) * stepDelay)
      );
    }

    const finishDelay = prefersReduced ? 120 : 580;
    sendTimersRef.current.push(
      setTimeout(() => {
        try {
          window.location.href = `mailto:${siteData.email}?subject=${subject}&body=${body}`;
          playSfx("victory");
          pushKillFeed("invite-sent", "sent a", "SQUAD INVITE", "#7a3cff");
          setSending(false);
          setConnectStep(0);
          setInviteSent(true);
          setFlashTick((n) => n + 1);
          setFormData({ firstName: "", lastName: "", email: "", message: "" });
        } catch {
          setSending(false);
          setConnectStep(0);
          triggerValidationError("CONNECTION LOST // TRY AGAIN");
        }
      }, finishDelay)
    );
  };

  const remainingChars = MESSAGE_MAX_LEN - formData.message.length;

  return (
    <div
      key={shakeTick > 0 ? `shake-${shakeTick}` : "form-shell"}
      className={`group/invite relative p-[1.5px] ${
        shakeTick > 0 && !prefersReduced ? "squad-glitch-shake" : ""
      }`}
      style={{ clipPath: CHAMFER_CARD_CLIP }}
    >
      {/* Animated Conic Neon Border (Cyan -> Violet -> Pink) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 left-1/2 aspect-square w-[220%] ${
          !prefersReduced ? "missions-conic-spin-8s" : ""
        }`}
        style={{
          background:
            "conic-gradient(from 0deg, #00f0ff 0deg, #8b5cf6 130deg, #ff2e93 250deg, #00f0ff 360deg)",
        }}
      />

      {/* Slide-In Corner Brackets */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 left-1.5 z-30 h-4 w-4 -translate-x-1.5 -translate-y-1.5 border-t-2 border-l-2 border-[#00f0ff] opacity-75 transition-all duration-200 group-hover/invite:translate-x-0 group-hover/invite:translate-y-0 group-hover/invite:opacity-100"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 right-1.5 z-30 h-4 w-4 translate-x-1.5 -translate-y-1.5 border-t-2 border-r-2 border-[#8b5cf6] opacity-75 transition-all duration-200 group-hover/invite:translate-x-0 group-hover/invite:translate-y-0 group-hover/invite:opacity-100"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1.5 left-1.5 z-30 h-4 w-4 -translate-x-1.5 translate-y-1.5 border-b-2 border-l-2 border-[#8b5cf6] opacity-75 transition-all duration-200 group-hover/invite:translate-x-0 group-hover/invite:translate-y-0 group-hover/invite:opacity-100"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-1.5 bottom-1.5 z-30 h-4 w-4 translate-x-1.5 translate-y-1.5 border-r-2 border-b-2 border-[#ff2e93] opacity-75 transition-all duration-200 group-hover/invite:translate-x-0 group-hover/invite:translate-y-0 group-hover/invite:opacity-100"
      />

      {/* Inner Glass Lobby Panel */}
      <div
        className="relative overflow-hidden bg-[#070a18]/95 p-6 backdrop-blur-xl sm:p-7"
        style={{ clipPath: CHAMFER_CARD_CLIP }}
      >
        {/* Success Panel Flash Overlay */}
        {flashTick > 0 && !prefersReduced && (
          <div
            key={flashTick}
            aria-hidden="true"
            className="squad-panel-flash pointer-events-none absolute inset-0 z-30 bg-[#00f0ff]/25"
          />
        )}

        {/* Header + Dynamic Status Chip */}
        <div className="flex items-center justify-between gap-3 border-b border-[#00f0ff]/20 pb-3.5">
          <h3 className="font-display text-2xl font-bold tracking-wider uppercase italic text-[#eaf6ff] sm:text-3xl">
            {siteData.contact.formTitle}
          </h3>
          <span
            className={`font-orbitron inline-flex shrink-0 items-center gap-1.5 border px-2.5 py-1 text-[10px] font-extrabold tracking-[0.18em] uppercase ${
              statusLabel === "SENT"
                ? "border-[#19f5b0]/75 bg-[#19f5b0]/12 text-[#19f5b0]"
                : statusLabel === "SENDING"
                ? "border-[#ffd54a]/75 bg-[#ffd54a]/12 text-[#ffd54a]"
                : statusLabel === "TYPING..."
                ? "border-[#00f0ff]/75 bg-[#00f0ff]/12 text-[#00f0ff]"
                : "border-[#8b5cf6]/60 bg-[#8b5cf6]/12 text-[#c4b5fd]"
            }`}
            style={{ clipPath: CHAMFER_BTN_CLIP }}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                statusLabel === "SENT"
                  ? "bg-[#19f5b0]"
                  : statusLabel === "SENDING"
                  ? "bg-[#ffd54a] animate-ping"
                  : statusLabel === "TYPING..."
                  ? "bg-[#00f0ff] animate-pulse"
                  : "bg-[#8b5cf6]"
              }`}
            />
            {statusLabel}
          </span>
        </div>

        <form
          onSubmit={handleSubmit}
          onFocus={() => setIsTyping(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) {
              setIsTyping(false);
            }
          }}
          noValidate
          className="mt-5 space-y-5"
        >
          {/* Hidden Honeypot Anti-Spam Field */}
          <input
            type="text"
            name="botTrap"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="sr-only"
          />

          {/* SELECT MISSION TYPE (2x2 Mobile, 4-col Desktop) */}
          <div>
            <span className="font-orbitron mb-2 block text-[10px] font-bold tracking-[0.2em] text-[#8a96b8] uppercase">
              SELECT MISSION TYPE
            </span>
            <div
              role="radiogroup"
              aria-label="Select mission type"
              className="grid grid-cols-2 gap-2 sm:grid-cols-4"
            >
              {MISSION_TYPES.map((m) => {
                const IconComp = m.icon;
                const active = missionType === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      playSfx("tick");
                      setMissionType(m.id);
                    }}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 border px-2.5 py-2 font-orbitron text-[10px] font-extrabold tracking-[0.12em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00f0ff] ${
                      active
                        ? "border-[#00f0ff] bg-[#00f0ff]/14 text-[#00f0ff] shadow-[0_0_16px_-6px_rgba(0,240,255,0.6)]"
                        : "border-[#8a96b8]/30 bg-[#05060f] text-[#9aa8c8] hover:border-[#00f0ff]/55 hover:text-[#eaf6ff]"
                    }`}
                    style={{ clipPath: CHAMFER_BTN_CLIP }}
                  >
                    <IconComp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* First Name + Last Name (Empty initial state, generic placeholders) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="group/field relative">
              <label
                htmlFor="firstName"
                className="font-orbitron block text-[10px] font-bold tracking-[0.18em] text-[#8a96b8] uppercase transition-colors group-focus-within/field:text-[#00f0ff]"
              >
                FIRST NAME <span className="text-[#ff2e93]">*</span>
              </label>
              <input
                id="firstName"
                name="firstName"
                type="text"
                required
                value={formData.firstName}
                onChange={handleChange}
                placeholder="Player One"
                className="mt-1.5 w-full border border-[#00f0ff]/25 bg-[#05060f] px-3.5 py-2.5 font-rajdhani text-sm font-semibold text-[#eaf6ff] placeholder:text-[#8a96b8]/50 transition-colors focus:border-[#00f0ff] focus:outline-none"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-left scale-x-0 bg-gradient-to-r from-[#00f0ff] to-[#8b5cf6] transition-transform duration-300 group-focus-within/field:scale-x-100"
              />
            </div>

            <div className="group/field relative">
              <label
                htmlFor="lastName"
                className="font-orbitron block text-[10px] font-bold tracking-[0.18em] text-[#8a96b8] uppercase transition-colors group-focus-within/field:text-[#00f0ff]"
              >
                LAST NAME <span className="text-[#ff2e93]">*</span>
              </label>
              <input
                id="lastName"
                name="lastName"
                type="text"
                required
                value={formData.lastName}
                onChange={handleChange}
                placeholder="Callsign"
                className="mt-1.5 w-full border border-[#00f0ff]/25 bg-[#05060f] px-3.5 py-2.5 font-rajdhani text-sm font-semibold text-[#eaf6ff] placeholder:text-[#8a96b8]/50 transition-colors focus:border-[#00f0ff] focus:outline-none"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-left scale-x-0 bg-gradient-to-r from-[#00f0ff] to-[#8b5cf6] transition-transform duration-300 group-focus-within/field:scale-x-100"
              />
            </div>
          </div>

          {/* Email */}
          <div className="group/field relative">
            <label
              htmlFor="email"
              className="font-orbitron block text-[10px] font-bold tracking-[0.18em] text-[#8a96b8] uppercase transition-colors group-focus-within/field:text-[#00f0ff]"
            >
              PLAYER EMAIL <span className="text-[#ff2e93]">*</span>
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              value={formData.email}
              onChange={handleChange}
              placeholder="teammate@squad.gg"
              className="mt-1.5 w-full border border-[#00f0ff]/25 bg-[#05060f] px-3.5 py-2.5 font-rajdhani text-sm font-semibold text-[#eaf6ff] placeholder:text-[#8a96b8]/50 transition-colors focus:border-[#00f0ff] focus:outline-none"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-left scale-x-0 bg-gradient-to-r from-[#00f0ff] to-[#8b5cf6] transition-transform duration-300 group-focus-within/field:scale-x-100"
            />
          </div>

          {/* Message + Live Char Counter (max 500) */}
          <div className="group/field relative">
            <div className="flex items-center justify-between">
              <label
                htmlFor="message"
                className="font-orbitron block text-[10px] font-bold tracking-[0.18em] text-[#8a96b8] uppercase transition-colors group-focus-within/field:text-[#00f0ff]"
              >
                MISSION BRIEF <span className="text-[#ff2e93]">*</span>
              </label>
              <span
                className={`font-orbitron text-[10px] font-bold tabular-nums ${
                  remainingChars < 50 ? "text-[#ff2e93]" : "text-[#8a96b8]"
                }`}
              >
                {formData.message.length} / {MESSAGE_MAX_LEN}
              </span>
            </div>
            <textarea
              id="message"
              name="message"
              rows={4}
              required
              maxLength={MESSAGE_MAX_LEN}
              value={formData.message}
              onChange={handleChange}
              placeholder="Share your idea, collaboration role, or project brief..."
              className="mt-1.5 w-full resize-none border border-[#00f0ff]/25 bg-[#05060f] px-3.5 py-2.5 font-rajdhani text-sm font-medium text-[#eaf6ff] placeholder:text-[#8a96b8]/50 transition-colors focus:border-[#00f0ff] focus:outline-none"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-1.5 left-0 h-[2px] origin-left scale-x-0 bg-gradient-to-r from-[#00f0ff] to-[#8b5cf6] transition-transform duration-300 group-focus-within/field:scale-x-100"
            />
          </div>

          {/* Red-Pink HUD Inline Error */}
          {errorMsg && (
            <div
              role="alert"
              className="flex items-center gap-2 border border-[#ff2e93]/75 bg-[#ff2e93]/14 px-3.5 py-2.5 font-orbitron text-[11px] font-bold tracking-wider text-[#ffd5e6] uppercase"
            >
              <AlertTriangle
                className="h-4 w-4 shrink-0 text-[#ff2e93]"
                aria-hidden="true"
              />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Connecting Segmented Progress Bar When Sending */}
          {sending && (
            <div
              aria-live="polite"
              className="border border-[#00f0ff]/35 bg-[#05060f]/90 px-3.5 py-2.5"
            >
              <div className="mb-1.5 flex items-center justify-between font-orbitron text-[10px] font-bold tracking-[0.2em] text-[#00f0ff] uppercase">
                <span>CONNECTING...</span>
                <span className="tabular-nums">{connectStep * 20}%</span>
              </div>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((seg) => (
                  <span
                    key={seg}
                    className={`h-2 flex-1 -skew-x-[16deg] transition-opacity duration-150 ${
                      seg <= connectStep
                        ? "bg-gradient-to-r from-[#00f0ff] to-[#8b5cf6] opacity-100"
                        : "bg-[#1a203d] opacity-40"
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* DEPLOY INVITE Button */}
          <div className="relative inline-flex w-full sm:w-auto">
            {!prefersReduced && !sending && (
              <span
                aria-hidden="true"
                className="missions-repo-pulse pointer-events-none absolute -inset-1 -z-10 bg-gradient-to-r from-[#00f0ff]/60 to-[#8b5cf6]/60 blur-sm"
                style={{ clipPath: CHAMFER_BTN_CLIP }}
              />
            )}
            <button
              type="submit"
              disabled={sending}
              className="group/deploy font-orbitron inline-flex w-full cursor-pointer items-center justify-center gap-2.5 bg-gradient-to-r from-[#00f0ff] via-[#38bdf8] to-[#8b5cf6] px-6 py-3.5 text-xs font-black tracking-[0.18em] text-[#05060f] uppercase transition-transform duration-150 hover:brightness-110 active:scale-[0.97] disabled:cursor-wait disabled:opacity-65 sm:w-auto"
              style={{ clipPath: CHAMFER_BTN_CLIP }}
            >
              <span>{sending ? "CONNECTING..." : "DEPLOY INVITE"}</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover/deploy:translate-x-1.5"
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Success Stamp Slam + Particle Burst */}
          {inviteSent && (
            <div className="relative overflow-hidden border border-[#19f5b0]/80 bg-[#19f5b0]/12 px-4 py-3.5 text-[#eaf6ff]">
              {!prefersReduced &&
                SPARK_BURST.map((s) => (
                  <span
                    key={s.id}
                    aria-hidden="true"
                    className="board-burst-particle pointer-events-none absolute top-1/2 left-10 h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: s.color,
                      animationDelay: s.delay,
                      "--bx": s.bx,
                      "--by": s.by,
                    }}
                  />
                ))}

              <motion.div
                initial={prefersReduced ? false : { scale: 1.35, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 320, damping: 18 }}
                role="status"
                className="flex items-center gap-3"
              >
                <CheckCircle2
                  className="h-5 w-5 shrink-0 text-[#19f5b0]"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-orbitron text-xs font-black tracking-[0.18em] text-[#19f5b0] uppercase sm:text-sm">
                    INVITE SENT {"//"} PLAYER 2 JOINED
                  </p>
                  <p className="mt-1 font-rajdhani text-xs font-medium text-[#cbd5f5]">
                    Opening your default mail client addressed to {siteData.email}.
                  </p>
                </div>
              </motion.div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
