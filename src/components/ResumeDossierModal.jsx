"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Award,
  Briefcase,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { siteData } from "@/data";
import { useGame } from "@/components/GameContext";

const CHAMFER_CARD =
  "polygon(18px 0, 100% 0, 100% calc(100% - 18px), calc(100% - 18px) 100%, 0 100%, 0 18px)";
const CHAMFER_BTN =
  "polygon(9px 0, 100% 0, calc(100% - 9px) 100%, 0 100%)";

const RESUME_BRIEF = {
  summary:
    "Computer Science and Design student with foundational knowledge of Python programming, Machine Learning, Data Analysis, and Statistics. Familiar with commonly used Python libraries and basic supervised and unsupervised learning concepts. Interested in developing practical machine learning solutions and exploring real-world applications of AI.",
  education: {
    school: "Swami Vivekanand Institute of Engineering and Technology (SVIET)",
    period: "2024 – 2028",
    degree: "B.Tech in Computer Science and Design (CSD)",
    note: "Expected Graduation: 2028",
    highSchool: "Guru Gobind Singh Public School",
    highSchoolNote: "Schooling (Class X 95% · Class XII 83%)",
  },
  skills: [
    { label: "Programming", value: "Python, C, C++, Java" },
    { label: "Machine Learning", value: "Supervised, Unsupervised, ML Fundamentals" },
    { label: "Python Libraries", value: "NumPy, Pandas, Matplotlib, Seaborn" },
    { label: "Data Skills", value: "Statistics, Data Analysis, Data Visualization" },
    { label: "Design & Video", value: "Adobe Photoshop, Figma, CapCut" },
    { label: "Tools", value: "Jupyter Notebook, Git, GitHub" },
  ],
  learning: [
    "Building foundational knowledge of Machine Learning and its applications.",
    "Learning data analysis, visualization, and preprocessing using Python libraries.",
    "Exploring practical applications of AI and Machine Learning.",
  ],
  project: {
    title: "lexUnveil – Legal Document Platform",
    tag: "Hackathon Participation",
    bullets: [
      "Participated in a hackathon with a project focused on improving access to legal documents.",
      "Contributed to the development of a platform designed to make legal information easier to access.",
    ],
  },
  certification: "Delta Batch – Apna College",
};

export function ResumeDossierModal() {
  const { resumeOpen, setResumeOpen, playSfx, lenisRef } = useGame();
  const prefersReduced = useReducedMotion();
  const [viewMode, setViewMode] = useState("brief"); // "brief" | "pdf"
  const [copiedField, setCopiedField] = useState("");
  const [scanSwept, setScanSwept] = useState(false);

  // Pick crisp PDF preview automatically on desktop while keeping clean Tactical Brief on mobile
  useEffect(() => {
    if (!resumeOpen) return;
    const isDesktop = window.matchMedia("(min-width: 768px)").matches;
    const t = setTimeout(() => {
      setViewMode(isDesktop ? "pdf" : "brief");
      setScanSwept(true);
    }, 0);
    return () => clearTimeout(t);
  }, [resumeOpen]);

  // Lock page + Lenis scroll while dossier modal is active
  useEffect(() => {
    if (!resumeOpen) return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtml = html.style.overflow;
    const prevBody = body.style.overflow;
    const activeLenis = lenisRef?.current;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    activeLenis?.stop?.();

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        playSfx("tick");
        setResumeOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      html.style.overflow = prevHtml;
      body.style.overflow = prevBody;
      activeLenis?.start?.();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lenisRef, playSfx, resumeOpen, setResumeOpen]);

  const handleCopy = async (key, value) => {
    try {
      await navigator.clipboard.writeText(value);
      playSfx("tick");
      setCopiedField(key);
      setTimeout(() => setCopiedField(""), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const resumeHref = siteData.links?.resume || "/resume.pdf";

  return (
    <AnimatePresence>
      {resumeOpen && (
        <motion.div
          key="resume-dossier-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Shubham Kumar Resume Dossier"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReduced ? 0.08 : 0.22 }}
          onClick={() => {
            playSfx("tick");
            setResumeOpen(false);
          }}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-[#02030b]/88 p-3 backdrop-blur-xl sm:p-5"
        >
          {/* Neon Conic Edge Shell */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            transition={{
              duration: prefersReduced ? 0.1 : 0.28,
              ease: [0.22, 1, 0.36, 1],
            }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden p-[1.5px] shadow-[0_28px_90px_rgba(0,0,0,0.95),0_0_42px_rgba(0,240,255,0.22)]"
            style={{ clipPath: CHAMFER_CARD }}
          >
            {/* Animated Conic Border */}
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

            {/* Inner Glass Panel */}
            <div
              className="relative z-10 flex h-full w-full flex-col overflow-hidden bg-[#060919]/96"
              style={{ clipPath: CHAMFER_CARD }}
            >
              {/* One-Time Decrypt Scan Sweep */}
              {scanSwept && !prefersReduced && (
                <div
                  aria-hidden="true"
                  className="skills-view-wipe pointer-events-none absolute inset-y-0 left-0 z-30 w-1/3 bg-gradient-to-r from-transparent via-[#00f0ff]/18 to-transparent"
                />
              )}

              {/* Top HUD Command Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#00f0ff]/25 bg-[#080d22]/95 px-4 py-3 sm:px-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center border border-[#00f0ff]/55 bg-[#05060f] text-[#00f0ff]">
                    <FileText className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-[#19f5b0]" />
                      <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-[#19f5b0] uppercase">
                        DOSSIER DECRYPTED
                      </span>
                    </div>
                    <h2 className="font-orbitron text-xs font-extrabold tracking-[0.14em] text-[#eaf6ff] uppercase sm:text-sm">
                      {siteData.name} {"//"} RESUME.PDF
                    </h2>
                  </div>
                </div>

                {/* Mode Switcher + Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex border border-[#00f0ff]/35 bg-[#05060f] p-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        playSfx("tick");
                        setViewMode("brief");
                      }}
                      className={`font-orbitron cursor-pointer px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase transition-colors ${
                        viewMode === "brief"
                          ? "bg-[#00f0ff] text-[#05060f]"
                          : "text-[#8a96b8] hover:text-[#eaf6ff]"
                      }`}
                    >
                      TACTICAL BRIEF
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSfx("tick");
                        setViewMode("pdf");
                      }}
                      className={`font-orbitron cursor-pointer px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase transition-colors ${
                        viewMode === "pdf"
                          ? "bg-[#00f0ff] text-[#05060f]"
                          : "text-[#8a96b8] hover:text-[#eaf6ff]"
                      }`}
                    >
                      PDF VIEW
                    </button>
                  </div>

                  <a
                    href={resumeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => playSfx("tick")}
                    className="font-orbitron hidden items-center gap-1.5 border border-[#00f0ff]/45 bg-[#090d26] px-3 py-1.5 text-[10px] font-bold tracking-wider text-[#00f0ff] uppercase transition-colors hover:bg-[#00f0ff]/15 sm:inline-flex"
                    style={{ clipPath: CHAMFER_BTN }}
                  >
                    <span>OPEN TAB</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>

                  <a
                    href={resumeHref}
                    download="Shubham_Kumar_Resume.pdf"
                    onClick={() => playSfx("pickup")}
                    className="font-orbitron inline-flex items-center gap-1.5 bg-gradient-to-r from-[#00f0ff] via-[#38bdf8] to-[#8b5cf6] px-3.5 py-1.5 text-[10px] font-black tracking-wider text-[#05060f] uppercase transition-transform hover:brightness-110"
                    style={{ clipPath: CHAMFER_BTN }}
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>DOWNLOAD</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      playSfx("tick");
                      setResumeOpen(false);
                    }}
                    aria-label="Close resume dossier"
                    className="inline-flex cursor-pointer items-center justify-center border border-white/20 bg-[#05060f] p-1.5 text-[#9fb2d4] transition-colors hover:border-[#ff2e93] hover:text-[#ff2e93]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Body Area */}
              <div className="relative flex-1 overflow-y-auto bg-[#050713]">
                {viewMode === "pdf" ? (
                  <div className="flex h-full w-full flex-col p-3 sm:p-5">
                    <div className="relative flex-1 overflow-hidden border border-[#00f0ff]/40 bg-[#0b0e1a] shadow-[inset_0_0_32px_rgba(0,240,255,0.08)]">
                      <iframe
                        src={`${resumeHref}#toolbar=0&navpanes=0&view=FitH`}
                        title="Shubham Kumar Resume PDF"
                        className="h-full w-full border-0"
                      />
                    </div>
                    <p className="mt-2 text-center font-mono text-[10px] text-[#8a96b8] uppercase">
                      Switch to <span className="text-[#00f0ff]">TACTICAL BRIEF</span> for interactive copy-links or tap <span className="text-[#00f0ff]">OPEN TAB</span> for native print/zoom
                    </p>
                  </div>
                ) : (
                  <div className="mx-auto max-w-4xl space-y-5 p-4 sm:p-7">
                    {/* Player Header Strip */}
                    <div
                      className="flex flex-col justify-between gap-4 border border-[#00f0ff]/30 bg-[#080c20]/90 p-5 sm:flex-row sm:items-center"
                      style={{ clipPath: CHAMFER_CARD }}
                    >
                      <div>
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.2em] text-[#00f0ff] uppercase">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          PLAYER 01 // PERSONNEL FILE
                        </span>
                        <h3 className="font-display mt-1 bg-gradient-to-r from-[#ffffff] via-[#bae6fd] to-[#8b5cf6] bg-clip-text text-2xl font-extrabold tracking-wider text-transparent uppercase italic sm:text-3xl">
                          {siteData.name}
                        </h3>
                        <p className="font-rajdhani text-sm font-semibold text-[#9fb2d4] sm:text-base">
                          {siteData.tagline}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopy("email", siteData.email)}
                          className="inline-flex cursor-pointer items-center gap-2 border border-[#00f0ff]/35 bg-[#05060f] px-3 py-1.5 font-mono text-[11px] text-[#eaf6ff] transition-colors hover:border-[#00f0ff]"
                        >
                          {copiedField === "email" ? (
                            <Check className="h-3.5 w-3.5 text-[#19f5b0]" />
                          ) : (
                            <Mail className="h-3.5 w-3.5 text-[#00f0ff]" />
                          )}
                          <span>{siteData.email}</span>
                          <Copy className="h-3 w-3 text-[#8a96b8]" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopy("phone", siteData.phone)}
                          className="inline-flex cursor-pointer items-center gap-2 border border-[#19f5b0]/35 bg-[#05060f] px-3 py-1.5 font-mono text-[11px] text-[#eaf6ff] transition-colors hover:border-[#19f5b0]"
                        >
                          {copiedField === "phone" ? (
                            <Check className="h-3.5 w-3.5 text-[#19f5b0]" />
                          ) : (
                            <Phone className="h-3.5 w-3.5 text-[#19f5b0]" />
                          )}
                          <span>{siteData.phone}</span>
                          <Copy className="h-3 w-3 text-[#8a96b8]" />
                        </button>

                        <a
                          href={siteData.links.github}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 border border-[#8b5cf6]/45 bg-[#05060f] px-3 py-1.5 font-mono text-[11px] text-[#eaf6ff] transition-colors hover:border-[#00f0ff] hover:text-[#00f0ff]"
                        >
                          <span>GitHub</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>

                        <a
                          href={siteData.links.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 border border-[#3b82f6]/45 bg-[#05060f] px-3 py-1.5 font-mono text-[11px] text-[#93c5fd] transition-colors hover:border-[#3b82f6] hover:text-white"
                        >
                          <span>LinkedIn</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>

                    {/* Professional Summary */}
                    <div
                      className="border border-[#00f0ff]/20 bg-[#080c20]/80 p-5"
                      style={{ clipPath: CHAMFER_CARD }}
                    >
                      <p className="font-orbitron mb-2 text-[11px] font-bold tracking-[0.18em] text-[#00f0ff] uppercase">
                        01 // MISSION BRIEFING
                      </p>
                      <p className="font-rajdhani text-base leading-relaxed text-[#cbd5f5]">
                        {RESUME_BRIEF.summary}
                      </p>
                    </div>

                    {/* Education & Certification Grid */}
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div
                        className="border border-[#8b5cf6]/30 bg-[#080c20]/80 p-5"
                        style={{ clipPath: CHAMFER_CARD }}
                      >
                        <p className="font-orbitron mb-2 flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] text-[#c4b5fd] uppercase">
                          <GraduationCap className="h-4 w-4 text-[#8b5cf6]" />
                          02 // EDUCATION
                        </p>
                        <h4 className="font-orbitron text-sm font-bold text-[#eaf6ff]">
                          {RESUME_BRIEF.education.school}
                        </h4>
                        <p className="mt-1 font-rajdhani text-sm font-semibold text-[#00f0ff]">
                          {RESUME_BRIEF.education.degree}
                        </p>
                        <p className="mt-1 font-mono text-xs text-[#8a96b8]">
                          {RESUME_BRIEF.education.period} • {RESUME_BRIEF.education.note}
                        </p>
                        <div className="mt-3 border-t border-white/10 pt-3">
                          <h5 className="font-orbitron text-xs font-bold text-[#eaf6ff]">
                            {RESUME_BRIEF.education.highSchool}
                          </h5>
                          <p className="mt-0.5 font-mono text-[11px] text-[#8a96b8]">
                            {RESUME_BRIEF.education.highSchoolNote}
                          </p>
                        </div>
                      </div>

                      <div
                        className="border border-[#ffd54a]/30 bg-[#080c20]/80 p-5"
                        style={{ clipPath: CHAMFER_CARD }}
                      >
                        <p className="font-orbitron mb-2 flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] text-[#ffd54a] uppercase">
                          <Award className="h-4 w-4 text-[#ffd54a]" />
                          03 // CERTIFICATION & PROJECT
                        </p>
                        <p className="font-rajdhani text-base font-bold text-[#eaf6ff]">
                          {RESUME_BRIEF.certification}
                        </p>
                        <div className="mt-3 border-t border-white/10 pt-3">
                          <p className="font-orbitron flex items-center gap-1.5 text-xs font-bold text-[#19f5b0]">
                            <Briefcase className="h-3.5 w-3.5" />
                            {RESUME_BRIEF.project.title}
                          </p>
                          <p className="mt-1 font-rajdhani text-xs text-[#9fb2d4]">
                            {RESUME_BRIEF.project.bullets[0]}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Technical Skills Loadout Grid */}
                    <div
                      className="border border-[#00f0ff]/20 bg-[#080c20]/80 p-5"
                      style={{ clipPath: CHAMFER_CARD }}
                    >
                      <p className="font-orbitron mb-3 flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] text-[#00f0ff] uppercase">
                        <Sparkles className="h-4 w-4" />
                        04 // TECHNICAL LOADOUT
                      </p>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {RESUME_BRIEF.skills.map((sk) => (
                          <div
                            key={sk.label}
                            className="border border-white/10 bg-[#05060f] p-3"
                          >
                            <span className="font-mono text-[10px] font-bold tracking-wider text-[#00f0ff] uppercase">
                              {sk.label}
                            </span>
                            <p className="mt-0.5 font-rajdhani text-sm font-medium text-[#cbd5f5]">
                              {sk.value}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
