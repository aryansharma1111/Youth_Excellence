import React from 'react';

/**
 * Crisp vector emblem derived directly from the Stitch JEE EXCILENe logo mark
 * (purple -> pink diagonal ribbon + warm gold corner spark on dark surface).
 */
export function BrandMark({ size = 40, className = '' }) {
  return (
    <div
      style={{ width: size, height: size }}
      className={`rounded-md bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden flex items-center justify-center shrink-0 ${className}`}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id="je-diag" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6D48B8" />
            <stop offset="55%" stopColor="#B84B9B" />
            <stop offset="100%" stopColor="#F06CB0" />
          </linearGradient>
          <linearGradient id="je-bar" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#5D49A8" />
            <stop offset="55%" stopColor="#9C5AB0" />
            <stop offset="100%" stopColor="#F5A1CC" />
          </linearGradient>
          <linearGradient id="je-gold" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E4B86A" />
            <stop offset="100%" stopColor="#C69749" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" fill="#0F0D14" />
        {/* Diagonal ribbon matching the real JEE EXCILENe logo */}
        <polygon points="10,12 22,12 38,54 26,54" fill="url(#je-diag)" />
        {/* Horizontal slant bar */}
        <polygon points="18,28 50,28 55,40 23,40" fill="url(#je-bar)" />
        {/* Crisp gold 'J' accent dot */}
        <text
          x="33"
          y="23"
          fill="url(#je-gold)"
          fontFamily="'Wix Madefor Display', sans-serif"
          fontWeight="700"
          fontSize="11"
          letterSpacing="0.8"
        >
          JEE
        </text>
      </svg>
    </div>
  );
}
