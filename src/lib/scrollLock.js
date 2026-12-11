let lockCount = 0;
let prevHtmlOverflow = "";
let prevBodyOverflow = "";
let activeLenis = null;

export function registerLenis(instance) {
  activeLenis = instance || null;
  if (activeLenis && lockCount > 0) {
    activeLenis.stop?.();
  }
}

export function unregisterLenis(instance) {
  if (!instance || activeLenis === instance) {
    activeLenis = null;
  }
}

export function isScrollLocked() {
  return lockCount > 0;
}

function applyLockStyles() {
  if (typeof document === "undefined") return;
  const html = document.documentElement;
  const body = document.body;
  prevHtmlOverflow = html.style.overflow;
  prevBodyOverflow = body.style.overflow;
  html.style.overflow = "hidden";
  body.style.overflow = "hidden";
  activeLenis?.stop?.();
}

function clearLockStyles() {
  if (typeof document === "undefined") return;
  const html = document.documentElement;
  const body = document.body;
  html.style.overflow = prevHtmlOverflow;
  body.style.overflow = prevBodyOverflow;
  prevHtmlOverflow = "";
  prevBodyOverflow = "";
  html.classList.remove("lenis-stopped");
  activeLenis?.start?.();
}

export function lockScroll() {
  if (lockCount === 0) {
    applyLockStyles();
  }
  lockCount += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    unlockScroll();
  };
}

export function unlockScroll() {
  if (lockCount <= 0) {
    lockCount = 0;
    clearLockStyles();
    return;
  }
  lockCount -= 1;
  if (lockCount === 0) {
    clearLockStyles();
  }
}

export function forceUnlockScroll() {
  lockCount = 0;
  clearLockStyles();
}
