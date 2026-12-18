import React, { useId } from 'react';

export interface VerselioLogoProps {
  size?: number;
  className?: string;
  label?: string;
}

/**
 * Verselio brand mark: rich blue gradient rounded badge featuring a
 * sculptural white 3D letter "V" with crisp bevel extrusion and inner shadow.
 */
export const VerselioLogo: React.FC<VerselioLogoProps> = ({
  size = 32,
  className = '',
  label = 'Verselio Logo',
}) => {
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const bgGradId = `vsl-bg-${rawId}`;
  const sheenGradId = `vsl-sheen-${rawId}`;
  const vFaceGradId = `vsl-vface-${rawId}`;
  const vExtrudeGradId = `vsl-vext-${rawId}`;
  const innerShadowId = `vsl-inner-${rawId}`;
  const dropShadowId = `vsl-drop-${rawId}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={label}
      data-testid="verselio-logo"
      className={`shrink-0 select-none ${className}`}
    >
      <defs>
        {/* Multi-stop blue gradient background */}
        <linearGradient id={bgGradId} x1="6" y1="4" x2="58" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="46%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </linearGradient>

        {/* Subtle glossy top-left light bloom */}
        <radialGradient id={sheenGradId} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(18 12) rotate(48) scale(46 42)">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#60a5fa" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
        </radialGradient>

        {/* Sculpted white front face gradient */}
        <linearGradient id={vFaceGradId} x1="16" y1="14" x2="48" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="68%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>

        {/* 3D bevel extrusion side gradient */}
        <linearGradient id={vExtrudeGradId} x1="20" y1="18" x2="48" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#bfdbfe" />
          <stop offset="55%" stopColor="#60a5fa" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>

        {/* Ambient cast drop shadow behind the 3D V */}
        <filter id={dropShadowId} x="-15%" y="-15%" width="140%" height="145%">
          <feDropShadow dx="1.8" dy="3.2" stdDeviation="2.4" floodColor="#0c1e4a" floodOpacity="0.52" />
        </filter>

        {/* True inner shadow carved into the white 3D V */}
        <filter id={innerShadowId} x="-20%" y="-20%" width="140%" height="140%">
          <feOffset dx="0" dy="2.1" in="SourceAlpha" result="offA" />
          <feGaussianBlur stdDeviation="1.8" in="offA" result="blurA" />
          <feComposite operator="out" in="SourceAlpha" in2="blurA" result="invA" />
          <feFlood floodColor="#1e3a8a" floodOpacity="0.52" result="colorA" />
          <feComposite operator="in" in="colorA" in2="invA" result="shadowA" />

          <feOffset dx="-1.2" dy="-1.4" in="SourceAlpha" result="offB" />
          <feGaussianBlur stdDeviation="1.1" in="offB" result="blurB" />
          <feComposite operator="out" in="SourceAlpha" in2="blurB" result="invB" />
          <feFlood floodColor="#3b82f6" floodOpacity="0.34" result="colorB" />
          <feComposite operator="in" in="colorB" in2="invB" result="shadowB" />

          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="shadowA" />
            <feMergeNode in="shadowB" />
          </feMerge>
        </filter>
      </defs>

      {/* Blue gradient rounded badge */}
      <rect x="2" y="2" width="60" height="60" rx="15" fill={`url(#${bgGradId})`} />
      <rect x="2" y="2" width="60" height="60" rx="15" fill={`url(#${sheenGradId})`} />
      <rect
        x="2.75"
        y="2.75"
        width="58.5"
        height="58.5"
        rx="14.25"
        stroke="#ffffff"
        strokeOpacity="0.28"
        strokeWidth="1.5"
      />

      {/* 3D Extruded depth layer */}
      <g filter={`url(#${dropShadowId})`}>
        <path
          d="M16.2 18.2 H25.6 L34.2 40.8 L42.8 18.2 H51.8 L37.9 51.8 H30.5 L16.2 18.2 Z"
          fill={`url(#${vExtrudeGradId})`}
        />
        {/* Mid-step bevel layer for smooth 3D thickness */}
        <path
          d="M15.1 16.9 H24.5 L33.1 39.5 L41.7 16.9 H50.7 L36.8 50.5 H29.4 L15.1 16.9 Z"
          fill="#dbeafe"
          fillOpacity="0.92"
        />
      </g>

      {/* Front White 3D "V" with carved inner shadow */}
      <g filter={`url(#${innerShadowId})`}>
        <path
          d="M14 15.5 H23.5 L32 38.4 L40.5 15.5 H49.6 L35.7 49.2 H28.3 L14 15.5 Z"
          fill={`url(#${vFaceGradId})`}
        />
      </g>

      {/* Crisp top-left specular bevel rim on the front V */}
      <path
        d="M14.7 16.1 H23.1 L32 39.6 L40.9 16.1 H48.9"
        stroke="#ffffff"
        strokeOpacity="0.95"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
