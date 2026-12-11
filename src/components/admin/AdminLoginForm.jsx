"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Eye, EyeOff, Loader2, Lock, ShieldCheck } from "lucide-react";

const CHAMFER_CARD =
  "polygon(16px 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%, 0 16px)";
const CHAMFER_BTN =
  "polygon(9px 0, 100% 0, calc(100% - 9px) 100%, 0 100%)";

export function AdminLoginForm({ authConfigured, missingKeys = [] }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting || !authConfigured) return;

    setErrorMsg("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data?.error || "ACCESS DENIED");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setErrorMsg("ACCESS DENIED");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#05060f] px-4 py-12">
      {/* Subtle HUD grid + glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-45"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(0,240,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,240,255,0.06) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-1/3 left-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#8b5cf6]/15 blur-3xl"
      />

      <div
        className="relative z-10 w-full max-w-md border border-[#00f0ff]/35 border-t-2 border-t-[#00f0ff] bg-[rgba(9,13,34,0.92)] p-6 shadow-[0_24px_70px_rgba(0,0,0,0.92)] backdrop-blur-xl sm:p-8"
        style={{ clipPath: CHAMFER_CARD }}
      >
        <div className="flex items-center justify-between border-b border-[#00f0ff]/20 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center border border-[#00f0ff]/55 bg-[#05060f] text-[#00f0ff]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="font-mono text-[10px] font-bold tracking-[0.22em] text-[#00f0ff] uppercase">
                RESTRICTED NODE
              </p>
              <h1 className="font-display text-xl font-bold tracking-[0.14em] text-[#eaf6ff] uppercase italic">
                COMMAND CENTER
              </h1>
            </div>
          </div>
          <Lock className="h-4 w-4 text-[#8b5cf6]" aria-hidden="true" />
        </div>

        {!authConfigured ? (
          <div
            role="alert"
            className="mt-6 border border-[#ff2e93]/70 bg-[#ff2e93]/12 p-4 text-sm text-[#ffd5e6]"
          >
            <div className="flex items-center gap-2 font-mono text-xs font-bold tracking-[0.14em] text-[#ff2e93] uppercase">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>SETUP ERROR // MISSING ENV VARS</span>
            </div>
            <p className="mt-2 font-rajdhani text-sm leading-relaxed text-[#cbd5f5]">
              Configure all required environment variables in{" "}
              <code className="text-[#00f0ff]">.env.local</code> or Vercel project settings before signing in:
            </p>
            <ul className="mt-2 flex flex-wrap gap-1.5 font-mono text-[11px]">
              {missingKeys.map((key) => (
                <li
                  key={key}
                  className="border border-[#ff2e93]/40 bg-[#05060f] px-2 py-0.5 text-[#ff8ac2]"
                >
                  {key}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="font-orbitron mb-1.5 block text-[10px] font-bold tracking-[0.18em] text-[#cbd5f5] uppercase"
              >
                ADMIN EMAIL
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@domain.com"
                className="w-full border border-[#00f0ff]/35 bg-[#05060f] px-3.5 py-2.5 font-rajdhani text-base font-semibold text-[#eaf6ff] placeholder-[#8a96b8]/55 focus:border-[#00f0ff] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="font-orbitron mb-1.5 block text-[10px] font-bold tracking-[0.18em] text-[#cbd5f5] uppercase"
              >
                PASSWORD
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full border border-[#00f0ff]/35 bg-[#05060f] py-2.5 pr-10 pl-3.5 font-rajdhani text-base font-semibold text-[#eaf6ff] placeholder-[#8a96b8]/55 focus:border-[#00f0ff] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-2.5 flex cursor-pointer items-center text-[#8a96b8] hover:text-[#00f0ff]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-center gap-2 border border-[#ff2e93]/75 bg-[#ff2e93]/15 px-3 py-2 font-mono text-xs font-bold tracking-[0.16em] text-[#ff8ac2] uppercase"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#ff2e93]" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="font-orbitron mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-gradient-to-r from-[#00f0ff] via-[#38bdf8] to-[#8b5cf6] px-5 py-3 text-xs font-black tracking-[0.18em] text-[#05060f] uppercase transition-transform duration-150 hover:brightness-110 active:scale-[0.98] disabled:cursor-wait disabled:opacity-65"
              style={{ clipPath: CHAMFER_BTN }}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>SIGNING IN...</span>
                </>
              ) : (
                <span>LOGIN TO COMMAND CENTER</span>
              )}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
