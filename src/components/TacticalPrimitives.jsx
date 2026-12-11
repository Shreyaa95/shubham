"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#$%";

export function ScrambleText({ text, className = "" }) {
  const prefersReduced = useReducedMotion();
  const [output, setOutput] = useState(text);
  const frameRef = useRef(0);

  useEffect(() => {
    if (prefersReduced) {
      return;
    }

    let iteration = 0;
    cancelAnimationFrame(frameRef.current);

    const step = () => {
      iteration += 0.55;
      const next = text
        .split("")
        .map((ch, idx) => {
          if (ch === " " || ch === ":" || ch === "/") return ch;
          if (idx < iteration) return text[idx];
          return CHARS[Math.floor(Math.random() * CHARS.length)];
        })
        .join("");
      setOutput(next);

      if (iteration < text.length) {
        frameRef.current = requestAnimationFrame(step);
      } else {
        setOutput(text);
      }
    };

    frameRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameRef.current);
  }, [text, prefersReduced]);

  return <span className={className}>{prefersReduced ? text : output}</span>;
}

export function ClipRevealHeading({ children, className = "" }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ clipPath: "inset(0 0 100% 0)", y: 18, opacity: 0 }}
      whileInView={{ clipPath: "inset(0 0 0% 0)", y: 0, opacity: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function MagneticButton({
  children,
  className = "",
  onClick,
  href,
  target,
  rel,
  type = "button",
  ariaLabel,
}) {
  const prefersReduced = useReducedMotion();
  const ref = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [pressed, setPressed] = useState(false);

  const handleMove = (e) => {
    if (prefersReduced || !ref.current || window.innerWidth < 768) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    setOffset({ x: dx * 0.22, y: dy * 0.22 });
  };

  const handleLeave = () => {
    setOffset({ x: 0, y: 0 });
  };

  const handlePress = (e) => {
    if (!prefersReduced) {
      setPressed(true);
      setTimeout(() => setPressed(false), 180);
    }
    onClick?.(e);
  };

  const sharedProps = {
    ref,
    onMouseMove: handleMove,
    onMouseLeave: handleLeave,
    onClick: handlePress,
    "aria-label": ariaLabel,
    animate: prefersReduced
      ? undefined
      : {
          x: offset.x,
          y: offset.y,
          scale: pressed ? 0.95 : 1,
        },
    transition: { type: "spring", stiffness: 320, damping: 20 },
    className: `group relative overflow-hidden ${className}`,
  };

  const inner = (
    <>
      {!prefersReduced && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-20 bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-0 transition-all duration-500 group-hover:left-[130%] group-hover:opacity-100"
        />
      )}
      {children}
    </>
  );

  if (href) {
    return (
      <motion.a href={href} target={target} rel={rel} {...sharedProps}>
        {inner}
      </motion.a>
    );
  }

  return (
    <motion.button type={type} {...sharedProps}>
      {inner}
    </motion.button>
  );
}

export function TiltCard({
  children,
  className = "",
  onClick,
  onMouseEnter,
  onFocus,
}) {
  const prefersReduced = useReducedMotion();
  const ref = useRef(null);
  const [tilt, setTilt] = useState({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
    hovering: false,
  });

  const handleMove = (e) => {
    if (prefersReduced || !ref.current || window.innerWidth < 768) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 10,
      ry: (px - 0.5) * 10,
      gx: px * 100,
      gy: py * 100,
      hovering: true,
    });
  };

  const handleLeave = () => {
    setTilt((t) => ({ ...t, rx: 0, ry: 0, hovering: false }));
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      onMouseEnter={onMouseEnter}
      onFocus={onFocus}
      onClick={onClick}
      animate={
        prefersReduced
          ? undefined
          : {
              rotateX: tilt.rx,
              rotateY: tilt.ry,
            }
      }
      transition={{ type: "spring", stiffness: 260, damping: 22 }}
      style={{ transformPerspective: 900 }}
      className={`relative overflow-hidden ${className}`}
    >
      {!prefersReduced && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-200"
          style={{
            opacity: tilt.hovering ? 1 : 0,
            background: `radial-gradient(240px circle at ${tilt.gx}% ${tilt.gy}%, rgba(25, 240, 255, 0.16), transparent 65%)`,
          }}
        />
      )}
      {children}
    </motion.div>
  );
}

export function CountUpNumber({ target, suffix = "", className = "" }) {
  const prefersReduced = useReducedMotion();
  const [val, setVal] = useState(prefersReduced ? target : 0);
  const elRef = useRef(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (prefersReduced || startedRef.current) return;
    const el = elRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !startedRef.current) {
          startedRef.current = true;
          const start = performance.now();
          const duration = 900;
          const tick = (now) => {
            const t = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - t, 3);
            setVal(Math.round(target * eased));
            if (t < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [target, prefersReduced]);

  return (
    <span ref={elRef} className={className}>
      {prefersReduced ? target : val}
      {suffix}
    </span>
  );
}
