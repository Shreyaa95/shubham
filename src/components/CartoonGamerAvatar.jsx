"use client";

import Image from "next/image";
import { useState } from "react";
import { siteData } from "@/data";

/**
 * Fallback Cartoon Gamer SVG:
 * Curly dark hair, cyan headset with pink mic & pink ear cups,
 * big friendly eyes, warm smile, and blue hoodie.
 */
function CartoonGamerSvg({ variant = "character", className = "" }) {
  const isHead = variant === "head";
  const viewBox = isHead ? "34 14 152 152" : "0 0 220 290";

  return (
    <svg
      viewBox={viewBox}
      role="img"
      aria-label="Cartoon gamer avatar of Shubham"
      className={className}
    >
      <defs>
        <linearGradient id="cg-hoodie-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2b5cff" />
          <stop offset="55%" stopColor="#1d40b8" />
          <stop offset="100%" stopColor="#132266" />
        </linearGradient>
        <linearGradient id="cg-skin-grad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#f7d5be" />
          <stop offset="100%" stopColor="#e8b89b" />
        </linearGradient>
        <linearGradient id="cg-hair-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1c1938" />
          <stop offset="100%" stopColor="#0c0b1d" />
        </linearGradient>
        <linearGradient id="cg-cyan-band" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#19f0ff" />
          <stop offset="50%" stopColor="#6cf6ff" />
          <stop offset="100%" stopColor="#19f0ff" />
        </linearGradient>
      </defs>

      {/* Blue Hoodie Body / Shoulders */}
      <path
        d="M36 286 C36 226, 62 192, 110 192 C158 192, 184 226, 184 286 Z"
        fill="url(#cg-hoodie-grad)"
        stroke="#19f0ff"
        strokeWidth="2.2"
        strokeOpacity="0.65"
      />
      {/* Hoodie Pocket & Front Seam */}
      <path
        d="M84 252 L136 252 L144 286 L76 286 Z"
        fill="#163196"
        opacity="0.7"
      />
      <line
        x1="110"
        y1="210"
        x2="110"
        y2="286"
        stroke="#19f0ff"
        strokeWidth="1.5"
        strokeOpacity="0.35"
      />

      {/* Hoodie Collar Fold */}
      <path
        d="M72 196 Q110 222 148 196 Q138 178 110 180 Q82 178 72 196 Z"
        fill="#1e42c4"
        stroke="#19f0ff"
        strokeWidth="1.6"
        strokeOpacity="0.55"
      />

      {/* Drawstrings with Cyan Tips */}
      <path d="M96 208 Q94 228 96 244" fill="none" stroke="#eaf6ff" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M124 208 Q126 228 124 244" fill="none" stroke="#eaf6ff" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="96" cy="245" r="2.6" fill="#19f0ff" />
      <circle cx="124" cy="245" r="2.6" fill="#19f0ff" />

      {/* Neck */}
      <rect x="97" y="164" width="26" height="30" rx="11" fill="#dfaa8c" />

      {/* Cyan Headset Arch (behind/over hair) */}
      <path
        d="M52 122 C52 44, 168 44, 168 122"
        fill="none"
        stroke="url(#cg-cyan-band)"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M60 112 C62 52, 158 52, 160 112"
        fill="none"
        stroke="#090c22"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.5"
      />

      {/* Pink Ear Cups */}
      <rect
        x="40"
        y="102"
        width="18"
        height="42"
        rx="9"
        fill="#ff2e88"
        stroke="#19f0ff"
        strokeWidth="2.2"
      />
      <rect
        x="162"
        y="102"
        width="18"
        height="42"
        rx="9"
        fill="#ff2e88"
        stroke="#19f0ff"
        strokeWidth="2.2"
      />
      <rect x="44" y="114" width="5" height="18" rx="2.5" fill="#eaf6ff" opacity="0.7" />
      <rect x="171" y="114" width="5" height="18" rx="2.5" fill="#eaf6ff" opacity="0.7" />

      {/* Face */}
      <path
        d="M62 110 C62 72, 158 72, 158 110 C158 152, 136 176, 110 176 C84 176, 62 152, 62 110 Z"
        fill="url(#cg-skin-grad)"
      />

      {/* Subtle Cheek Blush (soft violet/pink tint) */}
      <ellipse cx="78" cy="134" rx="8" ry="4.5" fill="#ff2e88" opacity="0.16" />
      <ellipse cx="142" cy="134" rx="8" ry="4.5" fill="#ff2e88" opacity="0.16" />

      {/* Curly Dark Hair Crown & Bangs */}
      <g fill="url(#cg-hair-grad)">
        <circle cx="76" cy="76" r="19" />
        <circle cx="96" cy="64" r="22" />
        <circle cx="118" cy="62" r="22" />
        <circle cx="139" cy="74" r="20" />
        <circle cx="66" cy="96" r="16" />
        <circle cx="154" cy="96" r="16" />
        <circle cx="84" cy="88" r="15" />
        <circle cx="106" cy="84" r="16" />
        <circle cx="128" cy="86" r="15" />
        <circle cx="146" cy="88" r="12" />
      </g>
      {/* Subtle Violet/Cyan Hair Rim Light */}
      <path
        d="M78 52 Q110 38 142 52"
        fill="none"
        stroke="#7a3cff"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Friendly Curved Eyebrows */}
      <path d="M77 104 Q88 99 98 104" fill="none" stroke="#16142e" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M122 104 Q132 99 143 104" fill="none" stroke="#16142e" strokeWidth="3.2" strokeLinecap="round" />

      {/* Big Friendly Eyes with Sparkling Catchlights */}
      <g>
        <ellipse cx="88" cy="118" rx="9" ry="10.5" fill="#0d0d22" />
        <ellipse cx="88" cy="118" rx="6.8" ry="8.2" fill="#18153b" />
        <circle cx="85" cy="114" r="3.4" fill="#ffffff" />
        <circle cx="91.5" cy="122" r="1.7" fill="#19f0ff" />

        <ellipse cx="132" cy="118" rx="9" ry="10.5" fill="#0d0d22" />
        <ellipse cx="132" cy="118" rx="6.8" ry="8.2" fill="#18153b" />
        <circle cx="129" cy="114" r="3.4" fill="#ffffff" />
        <circle cx="135.5" cy="122" r="1.7" fill="#19f0ff" />
      </g>

      {/* Nose */}
      <path d="M108 124 Q113 132 107 136" fill="none" stroke="#c88d6e" strokeWidth="2.4" strokeLinecap="round" />

      {/* Cheerful Friendly Smile */}
      <path
        d="M95 147 Q110 160 125 147"
        fill="none"
        stroke="#271b3d"
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Pink Boom Mic & Glowing Cyan Mic Tip */}
      <path
        d="M48 136 Q52 158 92 156"
        fill="none"
        stroke="#ff2e88"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <rect
        x="87"
        y="151"
        width="13"
        height="8.5"
        rx="4"
        fill="#ff2e88"
        stroke="#19f0ff"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function CartoonGamerAvatar({
  variant = "character",
  hasCustomAvatar = false,
  customSrc = "",
  sizes = "280px",
  className = "",
  preload = false,
  onLoad,
}) {
  const [imageFailed, setImageFailed] = useState(false);

  const srcToLoad = customSrc || (hasCustomAvatar ? siteData.avatar : "");

  if (srcToLoad && !imageFailed) {
    return (
      <Image
        src={srcToLoad}
        alt={siteData.logoAlt || siteData.photoAlt}
        fill
        preload={preload}
        sizes={sizes}
        onLoad={onLoad}
        onError={() => setImageFailed(true)}
        className={className}
      />
    );
  }

  return <CartoonGamerSvg variant={variant} className={className} />;
}
