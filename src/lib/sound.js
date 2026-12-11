// Tactical Web Audio API synthesizer (no external MP3 assets needed).
// Sound is OFF by default and only triggers after user toggles SFX on.

let audioCtx = null;

function getCtx() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playSynth(freqStart, freqEnd, duration, type = "triangle", gainPeak = 0.05, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + duration);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(gainPeak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playTacticalSfx(kind) {
  try {
    switch (kind) {
      case "tick":
        playSynth(920, 620, 0.045, "sine", 0.04);
        break;
      case "pickup":
        playSynth(540, 880, 0.09, "triangle", 0.055, 0);
        playSynth(880, 1180, 0.12, "triangle", 0.05, 0.07);
        break;
      case "whoosh":
        playSynth(220, 620, 0.22, "sine", 0.035, 0);
        playSynth(580, 180, 0.2, "triangle", 0.025, 0.08);
        break;
      case "airdrop":
        playSynth(320, 120, 0.35, "sawtooth", 0.045, 0);
        playSynth(440, 880, 0.25, "triangle", 0.05, 0.22);
        break;
      case "victory":
        playSynth(440, 440, 0.1, "triangle", 0.055, 0);
        playSynth(554.37, 554.37, 0.1, "triangle", 0.055, 0.1);
        playSynth(659.25, 659.25, 0.12, "triangle", 0.06, 0.2);
        playSynth(880, 880, 0.32, "triangle", 0.065, 0.32);
        break;
      case "hit":
        playSynth(1200, 380, 0.08, "sawtooth", 0.05);
        break;
      case "bootBlip":
        playSynth(1080, 1420, 0.055, "sine", 0.032);
        break;
      case "bootStart":
        playSynth(523.25, 523.25, 0.09, "triangle", 0.045, 0);
        playSynth(659.25, 659.25, 0.1, "triangle", 0.045, 0.08);
        playSynth(783.99, 1046.5, 0.24, "triangle", 0.055, 0.16);
        break;
      default:
        playSynth(780, 540, 0.05, "sine", 0.035);
    }
  } catch {
    // Ignore audio context restriction errors
  }
}
