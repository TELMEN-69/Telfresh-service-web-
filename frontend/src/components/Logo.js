import React from "react";

/**
 * Telfresh Premium Logo Component
 * Design Features:
 * - Isometric unfolding cube symbolizing all-in-one Telfresh service ecosystem
 * - Glowing four-pointed star ("smart spark") at center representing AI intelligence
 * - Motion lines showing cube expansion
 * - Colors: Deep Navy Blue (#1A2B48) + Neon Mint/Cyan (#3EB489)
 * - Ultra-modern tech-startup aesthetic with professional symmetry
 * - Flat vector art, high-contrast, scalable design
 */
function Logo({ size = 40, className = "" }) {
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      xmlns="http://www.w3.org/2000/svg"
      className={`logo-icon ${className}`}
    >
      <defs>
        {/* Neon Mint glow effect for smart spark */}
        <filter id="sparkGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="2" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="0.8" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Radial glow for the center */}
        <radialGradient id="sparkRadial" cx="50%" cy="50%" r="50%">
          <stop offset="0%" style={{ stopColor: "#3EB489", stopOpacity: 1 }} />
          <stop offset="70%" style={{ stopColor: "#3EB489", stopOpacity: 0.6 }} />
          <stop offset="100%" style={{ stopColor: "#3EB489", stopOpacity: 0 }} />
        </radialGradient>

        {/* Gradient for cube edges */}
        <linearGradient id="cubeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style={{ stopColor: "#1A2B48", stopOpacity: 1 }} />
          <stop offset="100%" style={{ stopColor: "#0F1823", stopOpacity: 1 }} />
        </linearGradient>
      </defs>

      {/* ===== ISOMETRIC UNFOLDING CUBE ===== */}

      {/* Top face (front-top) */}
      <polygon
        points="100,55 140,75 100,95 60,75"
        fill="#1A2B48"
        stroke="#3EB489"
        strokeWidth="1.5"
        opacity="0.95"
      />

      {/* Left face (unfolding outward) */}
      <polygon
        points="60,75 60,115 100,135 100,95"
        fill="#0F1823"
        stroke="#3EB489"
        strokeWidth="1.5"
        opacity="0.85"
      />

      {/* Right face (unfolding outward) */}
      <polygon
        points="100,95 100,135 140,115 140,75"
        fill="#1A2B48"
        stroke="#3EB489"
        strokeWidth="1.5"
        opacity="0.9"
      />

      {/* Bottom face (bottom-expanded) */}
      <polygon
        points="100,135 140,115 150,145 110,165"
        fill="#0D1117"
        stroke="#3EB489"
        strokeWidth="1.5"
        opacity="0.8"
      />

      {/* Additional unfolding panel (right-bottom expansion) */}
      <polygon
        points="140,75 140,115 170,95 170,55"
        fill="#162640"
        stroke="#3EB489"
        strokeWidth="1.5"
        opacity="0.85"
      />

      {/* ===== MOTION LINES (Expansion effect) ===== */}
      {/* Left expansion line */}
      <line
        x1="40"
        y1="90"
        x2="60"
        y2="75"
        stroke="#3EB489"
        strokeWidth="1"
        opacity="0.5"
        strokeDasharray="3,2"
      />

      {/* Right expansion line */}
      <line
        x1="160"
        y1="55"
        x2="170"
        y2="95"
        stroke="#3EB489"
        strokeWidth="1"
        opacity="0.5"
        strokeDasharray="3,2"
      />

      {/* Bottom expansion line */}
      <line
        x1="120"
        y1="175"
        x2="100"
        y2="135"
        stroke="#3EB489"
        strokeWidth="1"
        opacity="0.5"
        strokeDasharray="3,2"
      />

      {/* ===== FOUR-POINTED SMART SPARK (Center) ===== */}

      {/* Central glow circle */}
      <circle
        cx="100"
        cy="100"
        r="16"
        fill="url(#sparkRadial)"
        opacity="0.4"
      />

      {/* Four-pointed star: Top point */}
      <path
        d="M 100 75 L 105 92 L 100 88 L 95 92 Z"
        fill="#3EB489"
        filter="url(#sparkGlow)"
      />

      {/* Bottom point */}
      <path
        d="M 100 125 L 105 108 L 100 112 L 95 108 Z"
        fill="#3EB489"
        filter="url(#sparkGlow)"
      />

      {/* Right point */}
      <path
        d="M 125 100 L 108 105 L 112 100 L 108 95 Z"
        fill="#3EB489"
        filter="url(#sparkGlow)"
      />

      {/* Left point */}
      <path
        d="M 75 100 L 92 105 L 88 100 L 92 95 Z"
        fill="#3EB489"
        filter="url(#sparkGlow)"
      />

      {/* Center core of the spark (brightest) */}
      <circle
        cx="100"
        cy="100"
        r="3.5"
        fill="#3EB489"
        filter="url(#sparkGlow)"
      />

      {/* Subtle pulse circle around spark */}
      <circle
        cx="100"
        cy="100"
        r="10"
        fill="none"
        stroke="#3EB489"
        strokeWidth="0.8"
        opacity="0.4"
      />

      {/* ===== ISOMETRIC EDGE ACCENTS ===== */}
      {/* Top-left edge accent */}
      <line
        x1="80"
        y1="65"
        x2="100"
        y2="55"
        stroke="#3EB489"
        strokeWidth="1"
        opacity="0.6"
      />

      {/* Top-right edge accent */}
      <line
        x1="100"
        y1="55"
        x2="120"
        y2="65"
        stroke="#3EB489"
        strokeWidth="1"
        opacity="0.6"
      />
    </svg>
  );
}

export default Logo;
