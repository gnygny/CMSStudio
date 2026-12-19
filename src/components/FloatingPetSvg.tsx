import React, { useId } from 'react';
import type { BubbleAnimationConfig } from '../types/cms';
import { getFloatingPetPreset, normalizeFloatingPetType } from '../utils/floatingPets';

interface FloatingPetSvgProps {
  cfg: BubbleAnimationConfig;
  size?: number;
  className?: string;
}

export const FloatingPetSvg: React.FC<FloatingPetSvgProps> = ({
  cfg,
  size,
  className = '',
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const pet = normalizeFloatingPetType(cfg.petType);
  const preset = getFloatingPetPreset(pet);
  const px = size ?? Math.max(56, Math.min(220, cfg.bubbleSizePx || 104));
  const body = cfg.sphereColor || preset.defaultBodyColor;
  const accent = cfg.accentColor || preset.defaultAccentColor;
  const eye = cfg.eyeColor || preset.defaultEyeColor;
  const floatDur = `${(3.4 / Math.max(0.3, cfg.speed || 1)).toFixed(2)}s`;

  const renderEyes = (
    lx: number,
    rx: number,
    cy: number,
    opts?: { rxEye?: number; ryEye?: number; pupilR?: number; ledMode?: boolean }
  ) => {
    if (cfg.showEyes === false) return null;
    const rxEye = opts?.rxEye ?? 5.2;
    const ryEye = opts?.ryEye ?? 6.2;
    const pupilR = opts?.pupilR ?? 3;

    if (cfg.mood === 'happy') {
      const span = Math.max(5.5, rxEye + 0.8);
      return (
        <g
          className="vsl-pam-eyes vsl-pam-eyes-happy"
          stroke={eye}
          strokeWidth={2.8}
          fill="none"
          strokeLinecap="round"
        >
          <path d={`M ${(lx - span).toFixed(1)} ${(cy + 1).toFixed(1)} Q ${lx} ${(cy - 6).toFixed(1)} ${(lx + span).toFixed(1)} ${(cy + 1).toFixed(1)}`} />
          <path d={`M ${(rx - span).toFixed(1)} ${(cy + 1).toFixed(1)} Q ${rx} ${(cy - 6).toFixed(1)} ${(rx + span).toFixed(1)} ${(cy + 1).toFixed(1)}`} />
        </g>
      );
    }

    if (opts?.ledMode) {
      return (
        <g className="vsl-pam-eyes">
          <rect
            x={lx - rxEye}
            y={cy - ryEye}
            width={rxEye * 2}
            height={ryEye * 2}
            rx={4.5}
            fill={eye}
            opacity={0.22}
          />
          <rect
            x={rx - rxEye}
            y={cy - ryEye}
            width={rxEye * 2}
            height={ryEye * 2}
            rx={4.5}
            fill={eye}
            opacity={0.22}
          />
          <circle cx={lx} cy={cy} r={pupilR} fill={eye} />
          <circle cx={rx} cy={cy} r={pupilR} fill={eye} />
          <circle cx={lx + 1.5} cy={cy - 1.7} r={1.25} fill="#ffffff" />
          <circle cx={rx + 1.5} cy={cy - 1.7} r={1.25} fill="#ffffff" />
        </g>
      );
    }

    return (
      <g className="vsl-pam-eyes">
        <ellipse
          cx={lx}
          cy={cy}
          rx={rxEye}
          ry={ryEye}
          fill="#ffffff"
          stroke={eye}
          strokeOpacity={0.18}
          strokeWidth={1}
        />
        <ellipse
          cx={rx}
          cy={cy}
          rx={rxEye}
          ry={ryEye}
          fill="#ffffff"
          stroke={eye}
          strokeOpacity={0.18}
          strokeWidth={1}
        />
        <circle cx={lx} cy={cy} r={pupilR} fill={eye} />
        <circle cx={rx} cy={cy} r={pupilR} fill={eye} />
        <circle cx={lx + 1.4} cy={cy - 1.8} r={1.15} fill="#ffffff" />
        <circle cx={rx + 1.4} cy={cy - 1.8} r={1.15} fill="#ffffff" />
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 104 104"
      width={px}
      height={px}
      role="img"
      aria-label={`Animated ${preset.label} preview`}
      className={`vsl-pam-svg vsl-pet-${pet} ${className}`.trim()}
      style={
        {
          '--vsl-pam-size': `${px}px`,
          '--vsl-pam-dur': floatDur,
          '--vsl-pam-accent': accent,
        } as React.CSSProperties
      }
    >
      <defs>
        <radialGradient id={`${uid}_body`} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
          <stop offset="52%" stopColor={body} />
          <stop offset="100%" stopColor={accent} stopOpacity="0.34" />
        </radialGradient>
        <radialGradient id={`${uid}_rim`} cx="68%" cy="78%" r="55%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.28" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}_visor`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
      </defs>

      {pet === 'cat' && (
        <>
          <g className="vsl-pet-tail">
            <path
              d="M 79 75 C 94 74, 98 55, 90 48"
              fill="none"
              stroke={accent}
              strokeWidth={6.5}
              strokeLinecap="round"
            />
            <path
              d="M 79 75 C 94 74, 98 55, 90 48"
              fill="none"
              stroke={body}
              strokeWidth={2.2}
              strokeLinecap="round"
              opacity={0.55}
            />
          </g>
          <g className="vsl-pam-body">
            <g className="vsl-pet-ear-l">
              <path
                d="M 24 44 L 22 17 L 43 31 Z"
                fill={`url(#${uid}_body)`}
                stroke={accent}
                strokeOpacity={0.36}
                strokeWidth={1.4}
                strokeLinejoin="round"
              />
              <path d="M 27 38 L 26 23 L 38 32 Z" fill={accent} opacity={0.52} />
            </g>
            <g className="vsl-pet-ear-r">
              <path
                d="M 80 44 L 82 17 L 61 31 Z"
                fill={`url(#${uid}_body)`}
                stroke={accent}
                strokeOpacity={0.36}
                strokeWidth={1.4}
                strokeLinejoin="round"
              />
              <path d="M 77 38 L 78 23 L 66 32 Z" fill={accent} opacity={0.52} />
            </g>
            <ellipse
              cx={52}
              cy={58}
              rx={34}
              ry={31}
              fill={`url(#${uid}_body)`}
              stroke={accent}
              strokeOpacity={0.32}
              strokeWidth={1.5}
            />
            <ellipse cx={52} cy={58} rx={34} ry={31} fill={`url(#${uid}_rim)`} />
            <ellipse
              cx={40}
              cy={40}
              rx={10}
              ry={5}
              transform="rotate(-18 40 40)"
              fill="#ffffff"
              opacity={0.62}
            />
            {cfg.showCrest !== false && (
              <g className="vsl-pam-crest">
                <path d="M 52 24 L 55.5 31 L 52 35 L 48.5 31 Z" fill={accent} />
                <circle cx={52} cy={20} r={2.2} fill={accent} opacity={0.82} />
              </g>
            )}
            <ellipse cx={32} cy={62} rx={4.5} ry={2.6} fill={accent} opacity={0.32} />
            <ellipse cx={72} cy={62} rx={4.5} ry={2.6} fill={accent} opacity={0.32} />
            <g stroke={eye} strokeOpacity={0.35} strokeWidth={1.3} strokeLinecap="round">
              <line x1={16} y1={57} x2={27} y2={59} />
              <line x1={15} y1={63} x2={27} y2={63} />
              <line x1={88} y1={57} x2={77} y2={59} />
              <line x1={89} y1={63} x2={77} y2={63} />
            </g>
            <path d="M 49.5 58 L 54.5 58 L 52 61 Z" fill={accent} />
            <path
              d="M 47 63 Q 49.5 66 52 63 Q 54.5 66 57 63"
              fill="none"
              stroke={eye}
              strokeWidth={1.7}
              strokeLinecap="round"
            />
            {renderEyes(40, 64, 52, { rxEye: 5.4, ryEye: 6.2, pupilR: 3.1 })}
          </g>
        </>
      )}

      {pet === 'fox' && (
        <>
          <g className="vsl-pet-tail">
            <path
              d="M 76 76 C 95 76, 100 56, 91 45 C 84 48, 82 58, 74 68 Z"
              fill={body}
              stroke={accent}
              strokeOpacity={0.35}
              strokeWidth={1.2}
            />
            <path
              d="M 91 45 C 95 50, 96 56, 92 61 C 88 58, 86 53, 86 48 Z"
              fill="#ffffff"
              opacity={0.92}
            />
          </g>
          <g className="vsl-pam-body">
            <g className="vsl-pet-ear-l">
              <path
                d="M 24 46 L 17 12 L 45 30 Z"
                fill={body}
                stroke={accent}
                strokeOpacity={0.4}
                strokeWidth={1.4}
                strokeLinejoin="round"
              />
              <path d="M 27 40 L 22 20 L 40 32 Z" fill="#fff7ed" opacity={0.88} />
            </g>
            <g className="vsl-pet-ear-r">
              <path
                d="M 80 46 L 87 12 L 59 30 Z"
                fill={body}
                stroke={accent}
                strokeOpacity={0.4}
                strokeWidth={1.4}
                strokeLinejoin="round"
              />
              <path d="M 77 40 L 82 20 L 64 32 Z" fill="#fff7ed" opacity={0.88} />
            </g>
            <ellipse
              cx={52}
              cy={59}
              rx={33}
              ry={29}
              fill={`url(#${uid}_body)`}
              stroke={accent}
              strokeOpacity={0.36}
              strokeWidth={1.5}
            />
            <path
              d="M 22 62 C 30 56, 40 60, 52 72 C 64 60, 74 56, 82 62 C 78 78, 66 87, 52 87 C 38 87, 26 78, 22 62 Z"
              fill="#ffffff"
              opacity={0.9}
            />
            {cfg.showCrest !== false && (
              <g className="vsl-pam-crest">
                <path d="M 52 25 C 52 17, 60 14, 65 18 C 60 21, 56 23, 54 27 Z" fill="#10b981" />
                <circle cx={52} cy={27} r={2.2} fill={accent} />
              </g>
            )}
            <ellipse cx={52} cy={65} rx={3.4} ry={2.4} fill={eye} />
            <path
              d="M 47.5 69.5 Q 52 73 56.5 69.5"
              fill="none"
              stroke={eye}
              strokeWidth={1.6}
              strokeLinecap="round"
            />
            {renderEyes(40, 64, 53, { rxEye: 5.0, ryEye: 5.8, pupilR: 3.0 })}
          </g>
        </>
      )}

      {pet === 'owl' && (
        <g className="vsl-pam-body">
          <g className="vsl-pet-wing-l">
            <path
              d="M 22 50 C 10 56, 10 74, 23 78 C 25 70, 25 58, 22 50 Z"
              fill={accent}
              opacity={0.86}
            />
          </g>
          <g className="vsl-pet-wing-r">
            <path
              d="M 82 50 C 94 56, 94 74, 81 78 C 79 70, 79 58, 82 50 Z"
              fill={accent}
              opacity={0.86}
            />
          </g>
          <path d="M 28 34 L 22 20 L 38 28 Z" fill={accent} opacity={0.88} />
          <path d="M 76 34 L 82 20 L 66 28 Z" fill={accent} opacity={0.88} />
          <ellipse
            cx={52}
            cy={57}
            rx={31}
            ry={33}
            fill={`url(#${uid}_body)`}
            stroke={accent}
            strokeOpacity={0.34}
            strokeWidth={1.5}
          />
          <ellipse cx={52} cy={70} rx={19} ry={16} fill="#ffffff" opacity={0.72} />
          <path
            d="M 42 68 Q 45 71 48 68 M 50 68 Q 53 71 56 68 M 58 68 Q 61 71 64 68 M 46 75 Q 49 78 52 75 M 54 75 Q 57 78 60 75"
            fill="none"
            stroke={accent}
            strokeOpacity={0.45}
            strokeWidth={1.5}
            strokeLinecap="round"
          />
          {cfg.showCrest !== false && (
            <g className="vsl-pam-crest">
              <path d="M 46 24 L 52 14 L 58 24 Z" fill={accent} opacity={0.9} />
            </g>
          )}
          <circle cx={40} cy={48} r={10.5} fill="#ffffff" opacity={0.55} />
          <circle cx={64} cy={48} r={10.5} fill="#ffffff" opacity={0.55} />
          <path
            d="M 48 54 L 56 54 L 52 61.5 Z"
            fill="#f59e0b"
            stroke="#d97706"
            strokeWidth={0.9}
            strokeLinejoin="round"
          />
          {renderEyes(40, 64, 48, { rxEye: 6.2, ryEye: 6.6, pupilR: 3.3 })}
        </g>
      )}

      {pet === 'bot' && (
        <g className="vsl-pam-body">
          {cfg.showCrest !== false && (
            <g className="vsl-pam-crest">
              <line
                x1={52}
                y1={26}
                x2={52}
                y2={14}
                stroke={accent}
                strokeWidth={2.8}
                strokeLinecap="round"
              />
              <circle cx={52} cy={12} r={4.6} fill={accent} />
              <circle cx={50.6} cy={10.6} r={1.5} fill="#ffffff" opacity={0.85} />
            </g>
          )}
          <rect x={13} y={45} width={7} height={20} rx={3.5} fill={accent} />
          <rect x={84} y={45} width={7} height={20} rx={3.5} fill={accent} />
          <rect
            x={20}
            y={26}
            width={64}
            height={56}
            rx={22}
            fill={`url(#${uid}_body)`}
            stroke={accent}
            strokeOpacity={0.42}
            strokeWidth={1.8}
          />
          <rect
            x={28}
            y={37}
            width={48}
            height={31}
            rx={13}
            fill={`url(#${uid}_visor)`}
            stroke={accent}
            strokeOpacity={0.45}
            strokeWidth={1.3}
          />
          <ellipse cx={42} cy={41} rx={10} ry={2.6} fill="#ffffff" opacity={0.18} />
          {renderEyes(41, 63, 51, { rxEye: 5.5, ryEye: 5.5, pupilR: 3.2, ledMode: true })}
          <path
            d="M 46 61 Q 52 65 58 61"
            fill="none"
            stroke={eye}
            strokeWidth={2}
            strokeLinecap="round"
            opacity={0.9}
          />
          <ellipse
            className="vsl-pet-ring"
            cx={52}
            cy={89}
            rx={18}
            ry={3.6}
            fill="none"
            stroke={accent}
            strokeWidth={2.4}
            opacity={0.78}
          />
        </g>
      )}

      {pet === 'axolotl' && (
        <>
          <g className="vsl-pet-tail">
            <path
              d="M 78 72 C 92 70, 96 58, 92 50 C 86 52, 83 60, 77 66 Z"
              fill={accent}
              opacity={0.55}
            />
          </g>
          <g className="vsl-pam-body">
            <g className="vsl-pet-gill-l" stroke={accent} strokeWidth={4.2} strokeLinecap="round">
              <line x1={25} y1={43} x2={11} y2={33} />
              <line x1={22} y1={53} x2={7} y2={52} />
              <line x1={25} y1={63} x2={12} y2={70} />
            </g>
            <g className="vsl-pet-gill-r" stroke={accent} strokeWidth={4.2} strokeLinecap="round">
              <line x1={79} y1={43} x2={93} y2={33} />
              <line x1={82} y1={53} x2={97} y2={52} />
              <line x1={79} y1={63} x2={92} y2={70} />
            </g>
            <ellipse
              cx={52}
              cy={56}
              rx={33}
              ry={29}
              fill={`url(#${uid}_body)`}
              stroke={accent}
              strokeOpacity={0.36}
              strokeWidth={1.5}
            />
            <ellipse cx={52} cy={56} rx={33} ry={29} fill={`url(#${uid}_rim)`} />
            <ellipse
              cx={39}
              cy={39}
              rx={11}
              ry={5.4}
              transform="rotate(-20 39 39)"
              fill="#ffffff"
              opacity={0.65}
            />
            {cfg.showCrest !== false && (
              <g className="vsl-pam-crest">
                <circle cx={52} cy={21} r={4} fill={accent} opacity={0.82} />
                <circle cx={59} cy={16} r={2.2} fill={accent} opacity={0.58} />
                <circle cx={50.7} cy={19.6} r={1.2} fill="#ffffff" opacity={0.9} />
              </g>
            )}
            <ellipse cx={32} cy={60} rx={4.4} ry={2.6} fill={accent} opacity={0.42} />
            <ellipse cx={72} cy={60} rx={4.4} ry={2.6} fill={accent} opacity={0.42} />
            <path
              d="M 43 62 Q 52 69 61 62"
              fill="none"
              stroke={eye}
              strokeWidth={2}
              strokeLinecap="round"
            />
            {renderEyes(40, 64, 51, { rxEye: 5.0, ryEye: 5.6, pupilR: 3.0 })}
          </g>
        </>
      )}

      {pet === 'bubble' && (
        <>
          {cfg.showCrest !== false && (
            <g className="vsl-pam-crest">
              <path d="M 52 17 C 52 9, 60 6, 65 9 C 60 12, 57 14, 55 18 Z" fill={accent} />
              <circle cx={65.5} cy={8.5} r={2.6} fill={accent} opacity={0.85} />
            </g>
          )}
          <g className="vsl-pam-body">
            <circle
              cx={52}
              cy={54}
              r={36}
              fill={`url(#${uid}_body)`}
              stroke={accent}
              strokeOpacity={0.28}
              strokeWidth={1.4}
            />
            <circle cx={52} cy={54} r={36} fill={`url(#${uid}_rim)`} />
            <ellipse
              cx={38}
              cy={34}
              rx={13}
              ry={7}
              transform="rotate(-24 38 34)"
              fill="#ffffff"
              opacity={0.72}
            />
            <circle cx={29} cy={44} r={2.6} fill="#ffffff" opacity={0.6} />
            {renderEyes(41, 63, 47, { rxEye: 5.2, ryEye: 6.2, pupilR: 3.0 })}
          </g>
        </>
      )}
    </svg>
  );
};
