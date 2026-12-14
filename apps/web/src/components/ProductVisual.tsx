"use client";

import type { Product } from "@/types/store";

interface ProductVisualProps {
  category: Product["category"];
  accent: string;
}

export function ProductVisual({ category, accent }: ProductVisualProps) {
  return (
    <div
      className="product-artwork"
      style={{ background: accent }}
      aria-hidden="true"
    >
      <div className="artwork-glow" />
      {category === "Keyboards" && (
        <svg viewBox="0 0 220 110" className="artwork-svg">
          <rect x="20" y="22" width="180" height="66" rx="10" fill="rgba(15,23,42,0.55)" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((col) => (
            <rect key={`r1-${col}`} x={30 + col * 20} y="32" width="15" height="12" rx="3" fill="rgba(255,255,255,0.85)" />
          ))}
          {[0, 1, 2, 3, 4, 5, 6].map((col) => (
            <rect key={`r2-${col}`} x={34 + col * 22} y="49" width="17" height="12" rx="3" fill="rgba(255,255,255,0.72)" />
          ))}
          <rect x="34" y="66" width="26" height="12" rx="3" fill="rgba(255,255,255,0.65)" />
          <rect x="65" y="66" width="76" height="12" rx="3" fill="rgba(255,255,255,0.9)" />
          <rect x="146" y="66" width="40" height="12" rx="3" fill="rgba(255,255,255,0.65)" />
        </svg>
      )}
      {category === "Audio" && (
        <svg viewBox="0 0 220 110" className="artwork-svg">
          <path d="M68 62 C68 28, 152 28, 152 62" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="7" strokeLinecap="round" />
          <rect x="56" y="54" width="20" height="34" rx="9" fill="rgba(15,23,42,0.75)" stroke="rgba(255,255,255,0.85)" strokeWidth="2.5" />
          <rect x="144" y="54" width="20" height="34" rx="9" fill="rgba(15,23,42,0.75)" stroke="rgba(255,255,255,0.85)" strokeWidth="2.5" />
          <circle cx="110" cy="68" r="14" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
          <path d="M102 68 L106 60 L110 75 L114 63 L118 68" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {category === "Monitors" && (
        <svg viewBox="0 0 220 110" className="artwork-svg">
          <rect x="38" y="16" width="144" height="68" rx="8" fill="rgba(15,23,42,0.72)" stroke="rgba(255,255,255,0.85)" strokeWidth="2.5" />
          <rect x="46" y="24" width="128" height="52" rx="4" fill="rgba(255,255,255,0.16)" />
          <rect x="54" y="32" width="44" height="36" rx="3" fill="rgba(255,255,255,0.28)" />
          <rect x="104" y="32" width="62" height="10" rx="3" fill="rgba(255,255,255,0.75)" />
          <rect x="104" y="48" width="48" height="7" rx="3" fill="rgba(255,255,255,0.45)" />
          <rect x="104" y="60" width="56" height="7" rx="3" fill="rgba(255,255,255,0.35)" />
          <path d="M102 84 L118 84 L122 96 L98 96 Z" fill="rgba(255,255,255,0.8)" />
          <rect x="82" y="95" width="56" height="5" rx="2.5" fill="rgba(255,255,255,0.9)" />
        </svg>
      )}
      {category === "Accessories" && (
        <svg viewBox="0 0 220 110" className="artwork-svg">
          <rect x="34" y="38" width="152" height="34" rx="10" fill="rgba(15,23,42,0.68)" stroke="rgba(255,255,255,0.85)" strokeWidth="2.5" />
          {[0, 1, 2, 3].map((port) => (
            <rect key={`p-${port}`} x={50 + port * 24} y="50" width="14" height="10" rx="3" fill="rgba(255,255,255,0.85)" />
          ))}
          <circle cx="158" cy="55" r="5" fill="#34d399" />
          <circle cx="172" cy="55" r="3.5" fill="rgba(255,255,255,0.65)" />
        </svg>
      )}
    </div>
  );
}
