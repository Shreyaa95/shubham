"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Send } from "lucide-react";
import { siteData } from "@/data";
import { useGame } from "@/components/GameContext";
import { MagneticButton } from "@/components/TacticalPrimitives";

const SPARKS = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  angle: (i * 360) / 14,
  color: i % 3 === 0 ? "#7a3cff" : i % 3 === 1 ? "#19f0ff" : "#ffffff",
}));

export function ContactForm() {
  const { playSfx, pushKillFeed } = useGame();
  const prefersReduced = useReducedMotion();
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    message: "",
  });
  const [errorMsg, setErrorMsg] = useState("");
  const [inviteSent, setInviteSent] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errorMsg) setErrorMsg("");
    if (inviteSent) setInviteSent(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const first = formData.firstName.trim();
    const last = formData.lastName.trim();
    const email = formData.email.trim();
    const message = formData.message.trim();

    if (!first || !last || !email || !message) {
      setErrorMsg("Please fill out all squad invite fields before sending.");
      return;
    }

    const fullName = `${first} ${last}`.trim();
    const subject = encodeURIComponent(
      `Squad Invite from ${fullName || "Teammate"}`
    );
    const body = encodeURIComponent(
      `Name: ${fullName}\nEmail: ${email}\n\nMessage:\n${message}`
    );

    playSfx("victory");
    pushKillFeed("invite-sent", "sent a", "SQUAD INVITE", "#7a3cff");
    setErrorMsg("");
    setInviteSent(true);

    setTimeout(() => {
      window.location.href = `mailto:${siteData.email}?subject=${subject}&body=${body}`;
    }, 350);
  };

  return (
    <div className="zone-panel clip-tactical relative border-t-2 border-t-[#7a3cff] p-6 sm:p-8">
      <div className="flex items-center justify-between border-b border-[var(--zone-border)] pb-3">
        <h3 className="font-display text-2xl font-bold tracking-wider uppercase italic text-[var(--zone-text)] sm:text-3xl">
          {siteData.contact.formTitle}
        </h3>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#7a3cff]/40 px-2.5 py-0.5 text-[10px] font-extrabold tracking-widest uppercase text-[var(--zone-accent)]">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#7a3cff]" />
          READY
        </span>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="group relative">
            <label
              htmlFor="firstName"
              className="block text-[11px] font-bold tracking-wider uppercase text-[var(--zone-muted)] transition-colors group-focus-within:text-[var(--zone-accent)]"
            >
              First name
            </label>
            <input
              id="firstName"
              name="firstName"
              type="text"
              required
              value={formData.firstName}
              onChange={handleChange}
              placeholder="Shubham"
              className="mt-1.5 w-full border border-[var(--zone-border)] bg-[var(--zone-bg)] px-4 py-3 text-sm text-[var(--zone-text)] placeholder:text-[var(--color-steel)] transition-all focus:border-[#7a3cff] focus:ring-2 focus:ring-[#7a3cff]/35 focus:outline-none"
            />
            <span className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-left scale-x-0 bg-[#7a3cff] transition-transform duration-300 group-focus-within:scale-x-100" />
          </div>

          <div className="group relative">
            <label
              htmlFor="lastName"
              className="block text-[11px] font-bold tracking-wider uppercase text-[var(--zone-muted)] transition-colors group-focus-within:text-[var(--zone-accent)]"
            >
              Last name
            </label>
            <input
              id="lastName"
              name="lastName"
              type="text"
              required
              value={formData.lastName}
              onChange={handleChange}
              placeholder="Gautam"
              className="mt-1.5 w-full border border-[var(--zone-border)] bg-[var(--zone-bg)] px-4 py-3 text-sm text-[var(--zone-text)] placeholder:text-[var(--color-steel)] transition-all focus:border-[#7a3cff] focus:ring-2 focus:ring-[#7a3cff]/35 focus:outline-none"
            />
            <span className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-left scale-x-0 bg-[#7a3cff] transition-transform duration-300 group-focus-within:scale-x-100" />
          </div>
        </div>

        <div className="group relative">
          <label
            htmlFor="email"
            className="block text-[11px] font-bold tracking-wider uppercase text-[var(--zone-muted)] transition-colors group-focus-within:text-[var(--zone-accent)]"
          >
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            value={formData.email}
            onChange={handleChange}
            placeholder="teammate@example.com"
            className="mt-1.5 w-full border border-[var(--zone-border)] bg-[var(--zone-bg)] px-4 py-3 text-sm text-[var(--zone-text)] placeholder:text-[var(--color-steel)] transition-all focus:border-[#7a3cff] focus:ring-2 focus:ring-[#7a3cff]/35 focus:outline-none"
          />
          <span className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-left scale-x-0 bg-[#7a3cff] transition-transform duration-300 group-focus-within:scale-x-100" />
        </div>

        <div className="group relative">
          <label
            htmlFor="message"
            className="block text-[11px] font-bold tracking-wider uppercase text-[var(--zone-muted)] transition-colors group-focus-within:text-[var(--zone-accent)]"
          >
            Message
          </label>
          <textarea
            id="message"
            name="message"
            rows={4}
            required
            value={formData.message}
            onChange={handleChange}
            placeholder="Share a quick note about your idea or project..."
            className="mt-1.5 w-full resize-y border border-[var(--zone-border)] bg-[var(--zone-bg)] px-4 py-3 text-sm text-[var(--zone-text)] placeholder:text-[var(--color-steel)] transition-all focus:border-[#7a3cff] focus:ring-2 focus:ring-[#7a3cff]/35 focus:outline-none"
          />
          <span className="pointer-events-none absolute right-0 bottom-1.5 left-0 h-[2px] origin-left scale-x-0 bg-[#7a3cff] transition-transform duration-300 group-focus-within:scale-x-100" />
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="border-b-2 border-[#7a3cff] bg-[var(--zone-bg)] px-3 py-2 text-xs font-bold text-[var(--zone-text)]"
          >
            {errorMsg}
          </p>
        )}

        <MagneticButton
          type="submit"
          className="primary-action-btn clip-tactical-sm inline-flex w-full cursor-pointer items-center justify-center gap-2 px-6 py-3.5 text-sm font-extrabold tracking-wider uppercase sm:w-auto"
        >
          <span className="font-display text-xl leading-none italic">
            SEND INVITE
          </span>
          <Send className="h-4 w-4" />
        </MagneticButton>

        {inviteSent && (
          <div className="relative overflow-hidden border border-[#7a3cff] bg-[#7a3cff]/20 px-4 py-3.5 text-[#eaf6ff]">
            {!prefersReduced &&
              SPARKS.map((s) => (
                <motion.span
                  key={s.id}
                  initial={{ x: 0, y: 0, opacity: 1 }}
                  animate={{
                    x: Math.cos((s.angle * Math.PI) / 180) * 65,
                    y: Math.sin((s.angle * Math.PI) / 180) * 35,
                    opacity: 0,
                  }}
                  transition={{ duration: 0.7, ease: "easeOut" }}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-12 h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
              ))}

            <motion.div
              initial={prefersReduced ? undefined : { scale: 1.15, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 18 }}
              role="status"
              className="flex items-center gap-3"
            >
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#7a3cff]" />
              <div>
                <p className="font-display text-xl leading-none font-bold tracking-wider uppercase italic text-[#eaf6ff]">
                  INVITE SENT {"//"} SQUAD READY
                </p>
                <p className="mt-1 text-xs font-medium text-[#8a96b8]">
                  Opening your default email app addressed to {siteData.email}.
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </form>
    </div>
  );
}
