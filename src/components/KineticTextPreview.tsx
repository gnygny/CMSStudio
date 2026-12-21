import React from 'react';
import type {
  AnimatedGradientMode,
  KineticTextAnimationId,
  KineticTextConfig,
  KineticTextTimelineStep,
} from '../types/cms';
import {
  applyKineticEasing,
  buildKineticTextShadowCss,
  computeKineticTimelineSchedule,
  formatKineticDisplayText,
  KINETIC_TEXT_ANIMATION_MAP,
} from '../utils/kineticTextAnimation';
import { normalizeBackgroundBlock } from '../utils/visualBlocks';
import {
  isAnimatedGradientVariant,
  normalizeAnimatedGradient,
  renderAnimatedGradientLayerHtml,
} from '../utils/animatedGradients';
import { buildBackgroundPreviewStyle } from './VisualBlocksEditors';

const CIPHER_CHARS = ['#', '>', '?', '%', '@', '$', '<', '=', '/', '&', '!', '*'];

export interface ActiveKineticStepEval {
  step: KineticTextTimelineStep;
  p: number; // 0..1
}

interface KineticWordVisualProps {
  primaryText: string;
  secondaryText: string;
  activeSteps: ActiveKineticStepEval[];
  textColor: string;
  accentColor: string;
  fontFamily: string;
  fontSizePx: number;
  fontWeight: number;
  letterSpacingEm: number;
  lineHeight: number;
  textAlign: 'left' | 'center' | 'right';
  baseShadowCss: string;
  strokeWidthPx?: number;
  strokeColor?: string;
  compact?: boolean;
}

/**
 * Pure React frame renderer for any single animation or simultaneous combination
 * of animations from the 36-motion kinetic specimen catalog.
 */
export const KineticWordVisual: React.FC<KineticWordVisualProps> = ({
  primaryText,
  secondaryText,
  activeSteps,
  textColor,
  accentColor,
  fontFamily,
  fontSizePx,
  fontWeight,
  letterSpacingEm,
  lineHeight,
  textAlign,
  baseShadowCss,
  strokeWidthPx = 0,
  strokeColor = '#171717',
  compact = false,
}) => {
  const safePrimary = primaryText || 'MOTION';
  const safeSecondary = secondaryText || 'DRAFT';
  const chars = Array.from(safePrimary);
  const scaleFactor = compact ? 0.42 : 1;

  const baseWrapperStyle: React.CSSProperties = {
    fontFamily,
    fontSize: `${fontSizePx}px`,
    fontWeight,
    letterSpacing: `${letterSpacingEm}em`,
    lineHeight,
    textAlign,
    color: textColor,
    textShadow: baseShadowCss !== 'none' ? baseShadowCss : undefined,
    WebkitTextStroke: strokeWidthPx > 0 ? `${strokeWidthPx}px ${strokeColor}` : undefined,
    position: 'relative',
    width: '100%',
    userSelect: 'none',
  };

  if (activeSteps.length === 0) {
    return (
      <div style={baseWrapperStyle}>
        <span className="inline-flex flex-wrap items-baseline justify-center">{safePrimary}</span>
      </div>
    );
  }

  const lead = activeSteps[activeSteps.length - 1];
  const leadId = lead.step.animationId;
  const leadP = lead.p;
  const leadE = applyKineticEasing(leadP, lead.step.easing);
  const leadIntensity = lead.step.intensity || 1;

  // 36 — Ring: circular orbiting badge
  if (leadId === 'ring') {
    const ringSource = `${safePrimary} • `.repeat(2);
    const ringChars = Array.from(ringSource).slice(0, Math.max(10, Math.min(20, safePrimary.length * 2 + 2)));
    const orbitSize = compact ? Math.max(46, fontSizePx * 3.1) : Math.max(120, Math.min(260, fontSizePx * 2.8));
    const radiusPx = orbitSize * 0.39;
    const rotDeg = leadP * 360 * leadIntensity;
    return (
      <div style={{ ...baseWrapperStyle, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <span
          style={{
            position: 'relative',
            display: 'inline-block',
            width: `${orbitSize}px`,
            height: `${orbitSize}px`,
            transform: `rotate(${rotDeg.toFixed(1)}deg)`,
          }}
        >
          {ringChars.map((ch, idx) => {
            const ang = (idx / ringChars.length) * 360;
            const isAccent = idx % 4 === 0;
            return (
              <span
                key={idx}
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  fontSize: `${Math.max(8, fontSizePx * 0.44)}px`,
                  fontWeight: 800,
                  lineHeight: 1,
                  color: isAccent ? accentColor : textColor,
                  transform: `translate(-50%, -50%) rotate(${ang.toFixed(1)}deg) translateY(-${radiusPx.toFixed(1)}px)`,
                }}
              >
                {ch}
              </span>
            );
          })}
        </span>
      </div>
    );
  }

  // 34 — Split: horizontal top/bottom slice shear
  if (leadId === 'split') {
    const shift = Math.sin(leadP * Math.PI) * 18 * leadIntensity * scaleFactor;
    return (
      <div style={baseWrapperStyle}>
        <span className="relative inline-block">
          <span
            className="block"
            style={{
              clipPath: 'inset(0 0 50% 0)',
              transform: `translateX(${(-shift).toFixed(1)}px)`,
            }}
          >
            {safePrimary}
          </span>
          <span
            className="absolute inset-0 block"
            style={{
              clipPath: 'inset(50% 0 0 0)',
              transform: `translateX(${shift.toFixed(1)}px)`,
              color: shift > 2.2 * scaleFactor ? accentColor : textColor,
            }}
          >
            {safePrimary}
          </span>
        </span>
      </div>
    );
  }

  // 12 — Gooey Morph: liquid blur cross-morph between secondary & primary
  if (leadId === 'gooey-morph') {
    const phase = Math.min(1, Math.max(0, (leadE - 0.14) / 0.72));
    const blurMax = (compact ? 5.5 : 11) * leadIntensity;
    return (
      <div style={baseWrapperStyle}>
        <span className="relative inline-block">
          <span
            className="inline-block whitespace-nowrap"
            style={{
              opacity: Math.max(0, 1 - phase * 1.25),
              filter: `blur(${(phase * blurMax).toFixed(1)}px)`,
              transform: `scale(${(1 + phase * 0.06).toFixed(3)})`,
            }}
          >
            {safeSecondary}
          </span>
          <span
            className="absolute left-1/2 top-0 -translate-x-1/2 whitespace-nowrap"
            style={{
              opacity: Math.min(1, Math.max(0, (phase - 0.15) * 1.25)),
              filter: `blur(${((1 - phase) * blurMax).toFixed(1)}px)`,
              transform: `translateX(-50%) scale(${(1 + (1 - phase) * 0.06).toFixed(3)})`,
            }}
          >
            {safePrimary}
          </span>
        </span>
      </div>
    );
  }

  // 35 — Echo: multi-layer translucent trailing echo copies
  if (leadId === 'echo') {
    const spread = Math.sin(leadP * Math.PI) * 14 * leadIntensity * scaleFactor;
    return (
      <div style={baseWrapperStyle}>
        <span className="relative inline-block">
          {[-2, -1, 1, 2].map((layer) => (
            <span
              key={layer}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center whitespace-nowrap"
              style={{
                transform: `translate(${(layer * spread * 0.5).toFixed(1)}px, ${(layer * spread * 0.6).toFixed(1)}px)`,
                opacity: Math.max(0.1, 0.45 - Math.abs(layer) * 0.14),
                color: layer > 0 ? accentColor : textColor,
              }}
            >
              {safePrimary}
            </span>
          ))}
          <span className="relative z-10">{safePrimary}</span>
        </span>
      </div>
    );
  }

  // Word-level combined modifiers across ALL active steps (supports parallel & overlapping combos!)
  let lineTracking = letterSpacingEm;
  let lineSkewDeg = 0;
  let lineShadow = baseShadowCss;
  let lineFilter = '';
  let lineColorOverride = '';
  let markerProgress = -1;
  let blockRevealProgress = -1;
  let shineProgress = -1;
  let showSquiggleLine = false;
  let particlesProgress = -1;

  for (const { step, p } of activeSteps) {
    const ep = applyKineticEasing(p, step.easing);
    const inten = step.intensity || 1;
    switch (step.animationId) {
      case 'tracking':
        lineTracking = letterSpacingEm + Math.sin(p * Math.PI) * (compact ? 0.13 : 0.36) * inten;
        break;
      case 'skew':
        lineSkewDeg += Math.sin(p * Math.PI * 2) * 24 * (1 - p * 0.45) * inten;
        break;
      case 'neon': {
        const pulse = 0.58 + 0.42 * Math.sin(p * Math.PI * 4);
        const flicker = Math.floor(p * 24) % 7 === 0 ? 0.45 : 1;
        const g = pulse * flicker * inten * (compact ? 0.65 : 1);
        lineShadow = `0 0 ${(9 * g).toFixed(1)}px ${accentColor}, 0 0 ${(24 * g).toFixed(1)}px ${accentColor}`;
        lineColorOverride = accentColor;
        break;
      }
      case 'extrude': {
        const depth = Math.max(1, Math.round(Math.sin(p * Math.PI) * (compact ? 4 : 7) * inten));
        const layers: string[] = [];
        for (let d = 1; d <= depth; d++) {
          layers.push(`${d}px ${d}px 0 ${d <= Math.ceil(depth / 2) ? accentColor : textColor}`);
        }
        lineShadow = layers.join(', ');
        break;
      }
      case 'marker':
        markerProgress = p < 0.78 ? applyKineticEasing(p / 0.78, 'ease-out') : 1;
        break;
      case 'block-reveal':
        blockRevealProgress = p;
        break;
      case 'shine':
        shineProgress = p;
        break;
      case 'glitch': {
        const gx = (Math.sin(p * 47) > 0.35 ? 1 : -1) * Math.sin(p * Math.PI) * 5 * inten * scaleFactor;
        lineShadow = `${gx.toFixed(1)}px 0 0 ${accentColor}, ${(-gx).toFixed(1)}px 0 0 #06b6d4`;
        break;
      }
      case 'pixelate': {
        const stepQ = Math.max(0, Math.round((1 - ep) * 5));
        if (stepQ > 0) {
          lineFilter += ` blur(${(stepQ * 0.85 * inten * scaleFactor).toFixed(1)}px) contrast(${(1 + stepQ * 0.55).toFixed(2)})`;
        }
        break;
      }
      case 'squiggle':
        showSquiggleLine = true;
        break;
      case 'particles':
        particlesProgress = p;
        break;
      default:
        break;
    }
  }

  // Determine active characters for typing / retype
  let renderChars = chars;
  let showCursor = false;
  if (leadId === 'typewriter') {
    const count = Math.max(1, Math.ceil(leadE * chars.length));
    renderChars = chars.slice(0, count);
    showCursor = true;
  } else if (leadId === 'retype') {
    const secChars = Array.from(safeSecondary);
    showCursor = true;
    if (leadP < 0.42) {
      const keep = Math.max(0, Math.ceil((1 - leadP / 0.42) * secChars.length));
      renderChars = secChars.slice(0, keep);
    } else {
      const typed = Math.max(1, Math.ceil(((leadP - 0.42) / 0.58) * chars.length));
      renderChars = chars.slice(0, typed);
    }
  }

  const lineStyle: React.CSSProperties = {
    position: 'relative',
    display: 'inline-flex',
    flexWrap: compact ? 'nowrap' : 'wrap',
    whiteSpace: compact ? 'nowrap' : undefined,
    alignItems: 'baseline',
    justifyContent: textAlign === 'left' ? 'flex-start' : textAlign === 'right' ? 'flex-end' : 'center',
    letterSpacing: `${lineTracking.toFixed(3)}em`,
    transform: lineSkewDeg ? `skewX(${lineSkewDeg.toFixed(1)}deg)` : undefined,
    textShadow: lineShadow && lineShadow !== 'none' ? lineShadow : undefined,
    filter: lineFilter.trim() || undefined,
    color: lineColorOverride || undefined,
    transformStyle: 'preserve-3d',
  };

  return (
    <div style={baseWrapperStyle}>
      <span style={lineStyle}>
        {markerProgress >= 0 && (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: '-0.06em -0.18em',
              backgroundColor: accentColor,
              borderRadius: '0.08em',
              transformOrigin: 'left center',
              transform: `scaleX(${markerProgress.toFixed(3)})`,
              zIndex: 0,
              pointerEvents: 'none',
            }}
          />
        )}

        {renderChars.map((origCh, ci) => {
          let displayChar = origCh;
          let tx = 0;
          let ty = 0;
          let rot = 0;
          let rx = 0;
          let ry = 0;
          let sx = 1;
          let sy = 1;
          let op = 1;
          let blurPx = 0;
          let chColor = markerProgress > 0.35 ? '#FFFFFF' : '';
          let chWeight = fontWeight;
          let outlineMode = false;
          let isFlap = false;
          let maskOverflowHidden = false;
          let transformOrigin: string | undefined;

          const frac = renderChars.length > 1 ? ci / (renderChars.length - 1) : 0;

          for (const { step, p } of activeSteps) {
            const ep = applyKineticEasing(p, step.easing);
            const inten = step.intensity || 1;
            const localP = Math.max(0, Math.min(1, (p - frac * 0.45) / 0.55));
            const localE = applyKineticEasing(localP, step.easing);

            switch (step.animationId) {
              case 'decode':
                if (p < frac * 0.72 + 0.15) {
                  const idxC = (Math.floor(p * 30) + ci * 3) % CIPHER_CHARS.length;
                  displayChar = origCh === ' ' ? ' ' : CIPHER_CHARS[idxC];
                  chColor = accentColor;
                }
                break;
              case 'wave': {
                const wv = Math.sin(p * Math.PI * 2 - ci * 0.65);
                ty += wv * 11 * inten * scaleFactor;
                if (wv < -0.55) chColor = accentColor;
                break;
              }
              case 'split-flap':
                isFlap = true;
                if (localP < 0.85) {
                  rx += (1 - localE) * -85;
                  if (localP > 0.15 && localP < 0.6) chColor = accentColor;
                }
                break;
              case 'blur-in':
                blurPx += (1 - localE) * 11 * inten * scaleFactor;
                op *= Math.min(1, localE * 1.2);
                break;
              case 'rise':
                maskOverflowHidden = true;
                ty += (1 - localE) * (compact ? 24 : 58);
                transformOrigin = 'bottom center';
                op *= Math.min(1, localP * 3);
                break;
              case 'stretch': {
                const stWave = Math.sin(localP * Math.PI);
                sy *= 1 + stWave * 0.55 * inten;
                sx *= 1 - stWave * 0.18 * inten;
                break;
              }
              case 'outline':
                if (localP < 0.62) outlineMode = true;
                break;
              case 'odometer': {
                const secC = (safeSecondary || '2000')[ci] || '0';
                if (localP < 0.78) {
                  const roll = Math.floor(localP * 10);
                  displayChar = /\d/.test(origCh) ? String((Number(secC) + roll) % 10) : origCh;
                  ty += ((localP * 10) % 1 - 0.5) * 14 * inten * scaleFactor;
                }
                break;
              }
              case 'drop': {
                const springP = applyKineticEasing(localP, 'spring');
                ty += (1 - springP) * -44 * inten * scaleFactor;
                op *= Math.min(1, localP * 4);
                if (localP > 0.05 && localP < 0.45) chColor = accentColor;
                break;
              }
              case 'pop':
                sx *= localE;
                sy *= localE;
                rot += (ci % 2 === 0 ? -1 : 1) * (1 - localE) * 16 * inten;
                break;
              case 'flip':
                ry += (1 - localE) * 90 * inten;
                op *= Math.min(1, localP * 3);
                break;
              case 'fold':
                transformOrigin = '50% 0%';
                rx += (1 - localE) * -95 * inten;
                op *= Math.min(1, localP * 3);
                break;
              case 'squiggle':
                ty += Math.sin(p * Math.PI * 4 + ci * 1.1) * 7 * inten * scaleFactor;
                rot += Math.cos(p * Math.PI * 4 + ci * 0.9) * 8 * inten;
                break;
              case 'shuffle': {
                const env = Math.sin(p * Math.PI);
                tx += (((ci * 7) % 5) - 2) * 14 * env * inten * scaleFactor;
                ty += (ci % 2 === 0 ? -1 : 1) * 10 * env * inten * scaleFactor;
                if (env > 0.35 && ci % 2 === 1) chColor = accentColor;
                break;
              }
              case 'boil': {
                const tick = Math.floor(p * 14);
                tx += Math.sin(tick * 13 + ci * 7) * 2.4 * inten * scaleFactor;
                ty += Math.cos(tick * 17 + ci * 5) * 2.4 * inten * scaleFactor;
                rot += Math.sin(tick * 9 + ci * 3) * 2.5 * inten;
                break;
              }
              case 'fall-apart': {
                const fEnv = Math.sin(p * Math.PI);
                ty += fEnv * (22 + (ci % 3) * 11) * inten * scaleFactor;
                tx += fEnv * (ci - renderChars.length / 2) * 8 * inten * scaleFactor;
                rot += fEnv * (ci % 2 === 0 ? 28 : -24) * inten;
                break;
              }
              case 'converge': {
                const side = ci - (renderChars.length - 1) / 2;
                tx += side * (1 - ep) * 28 * inten * scaleFactor;
                op *= Math.min(1, ep * 1.5);
                break;
              }
              case 'particles':
                op *= Math.min(1, localE * 1.3);
                blurPx += (1 - localE) * 5 * inten * scaleFactor;
                break;
              case 'swing':
                transformOrigin = 'top center';
                rot += Math.sin(p * Math.PI * 3 - ci * 0.45) * (1 - p * 0.4) * 26 * inten;
                break;
              case 'weight-wave': {
                const ww = Math.max(0, Math.sin(p * Math.PI * 2 - ci * 0.65));
                chWeight = Math.round(300 + ww * 600);
                sx *= 1 + ww * 0.08 * inten;
                break;
              }
              case 'hop': {
                const dist = Math.abs(p * (renderChars.length + 1) - (ci + 0.5));
                const h = Math.max(0, 1 - dist);
                ty += -Math.sin(h * Math.PI) * 18 * inten * scaleFactor;
                if (h > 0.35) chColor = accentColor;
                break;
              }
              default:
                break;
            }
          }

          if (blockRevealProgress >= 0 && blockRevealProgress < 0.48) {
            op = 0;
          }

          const tf: string[] = [];
          if (tx || ty) tf.push(`translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0)`);
          if (rx) tf.push(`rotateX(${rx.toFixed(1)}deg)`);
          if (ry) tf.push(`rotateY(${ry.toFixed(1)}deg)`);
          if (rot) tf.push(`rotate(${rot.toFixed(1)}deg)`);
          if (sx !== 1 || sy !== 1) tf.push(`scale(${sx.toFixed(3)},${sy.toFixed(3)})`);

          const charStyle: React.CSSProperties = {
            display: isFlap ? 'inline-flex' : 'inline-block',
            alignItems: isFlap ? 'center' : undefined,
            justifyContent: isFlap ? 'center' : undefined,
            position: 'relative',
            zIndex: 2,
            whiteSpace: 'pre',
            transform: tf.length ? tf.join(' ') : undefined,
            transformOrigin,
            opacity: Number(op.toFixed(3)),
            filter: blurPx > 0.1 ? `blur(${blurPx.toFixed(1)}px)` : undefined,
            color: outlineMode ? 'transparent' : isFlap ? (chColor || '#FFFFFF') : chColor || undefined,
            fontWeight: chWeight !== fontWeight ? chWeight : undefined,
            WebkitTextStroke: outlineMode
              ? `${compact ? '1px' : '1.6px'} ${textColor}`
              : undefined,
            ...(isFlap
              ? {
                  minWidth: compact ? '0.82em' : '0.96em',
                  padding: compact ? '0.05em 0.09em' : '0.07em 0.13em',
                  margin: compact ? '0 0.02em' : '0 0.03em',
                  backgroundColor: '#171717',
                  borderRadius: '0.1em',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.22)',
                }
              : {}),
            ...(shineProgress >= 0
              ? {
                  backgroundImage: `linear-gradient(110deg, ${textColor} ${(shineProgress * 220 - 84).toFixed(1)}%, #ffffff ${(shineProgress * 220 - 60).toFixed(1)}%, ${textColor} ${(shineProgress * 220 - 36).toFixed(1)}%)`,
                  WebkitBackgroundClip: 'text',
                  backgroundClip: 'text',
                  color: 'transparent',
                }
              : {}),
          };

          return (
            <span
              key={ci}
              style={{
                display: 'inline-block',
                position: 'relative',
                overflow: maskOverflowHidden ? 'hidden' : undefined,
                verticalAlign: 'baseline',
              }}
            >
              <span style={charStyle}>
                {displayChar}
                {isFlap && (
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: '50%',
                      height: '1px',
                      backgroundColor: 'rgba(255,255,255,0.28)',
                    }}
                  />
                )}
              </span>
            </span>
          );
        })}

        {showCursor && (
          <span
            aria-hidden="true"
            style={{
              display: 'inline-block',
              width: '0.09em',
              height: '0.92em',
              marginLeft: '0.06em',
              verticalAlign: '-0.08em',
              backgroundColor: accentColor,
              borderRadius: '1px',
              opacity: Math.floor(leadP * 12) % 2 === 0 ? 1 : 0.25,
            }}
          />
        )}

        {blockRevealProgress >= 0 && (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: '-0.06em -0.14em',
              backgroundColor: accentColor,
              borderRadius: '0.06em',
              zIndex: 4,
              pointerEvents: 'none',
              transformOrigin: blockRevealProgress < 0.5 ? 'left center' : 'right center',
              transform: `scaleX(${(
                blockRevealProgress < 0.5
                  ? applyKineticEasing(blockRevealProgress * 2, 'ease-out')
                  : 1 - applyKineticEasing((blockRevealProgress - 0.5) * 2, 'ease-out')
              ).toFixed(3)})`,
            }}
          />
        )}

        {showSquiggleLine && (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: '-0.18em',
              height: '0.14em',
              backgroundImage: `radial-gradient(circle at 0.25em 0.07em, ${accentColor} 0.06em, transparent 0.07em)`,
              backgroundSize: '0.5em 0.14em',
              backgroundPositionX: `${(leadP * 40).toFixed(1)}px`,
              opacity: 0.85,
              pointerEvents: 'none',
            }}
          />
        )}

        {particlesProgress >= 0 &&
          Array.from({ length: compact ? 8 : 12 }).map((_, pi) => {
            const count = compact ? 8 : 12;
            const ang = (pi / count) * Math.PI * 2 + particlesProgress * 1.4;
            const dist = (1 - Math.sin(particlesProgress * Math.PI)) * 34 * leadIntensity * scaleFactor + 6 * scaleFactor;
            return (
              <span
                key={pi}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  width: compact ? '3px' : '6px',
                  height: compact ? '3px' : '6px',
                  borderRadius: '999px',
                  backgroundColor: pi % 2 === 0 ? accentColor : textColor,
                  opacity: Number((Math.sin(particlesProgress * Math.PI) * 0.85).toFixed(2)),
                  transform: `translate(${(Math.cos(ang) * dist * 2.1).toFixed(1)}px, ${(Math.sin(ang) * dist).toFixed(1)}px)`,
                  pointerEvents: 'none',
                }}
              />
            );
          })}
      </span>
    </div>
  );
};

interface KineticStagePreviewProps {
  config: KineticTextConfig;
  elapsedMs: number;
  auditionAnimationId?: KineticTextAnimationId | null;
  auditionClockMs?: number;
}

export const KineticStagePreview: React.FC<KineticStagePreviewProps> = ({
  config,
  elapsedMs,
  auditionAnimationId,
  auditionClockMs = 0,
}) => {
  const schedule = computeKineticTimelineSchedule(
    config.steps,
    config.loopPauseMs,
    config.playbackSpeed
  );

  let activeSteps: ActiveKineticStepEval[] = [];
  if (auditionAnimationId) {
    const meta = KINETIC_TEXT_ANIMATION_MAP[auditionAnimationId];
    const cycle = (meta?.defaultDurationMs || 1400) + 500;
    const localMs = auditionClockMs % cycle;
    const p = localMs <= (meta?.defaultDurationMs || 1400)
      ? localMs / (meta?.defaultDurationMs || 1400)
      : 1;
    activeSteps = [
      {
        step: {
          id: 'audition',
          animationId: auditionAnimationId,
          durationMs: meta?.defaultDurationMs || 1400,
          delayMs: 0,
          overlapMs: 0,
          intensity: 1,
          easing: 'ease-out',
          mode: 'sequence',
        },
        p: Math.max(0, Math.min(1, p)),
      },
    ];
  } else {
    for (const item of schedule.items) {
      if (elapsedMs >= item.startMs && elapsedMs <= item.endMs) {
        const p = item.durationMs > 0 ? (elapsedMs - item.startMs) / item.durationMs : 1;
        activeSteps.push({
          step: item.step,
          p: Math.max(0, Math.min(1, p)),
        });
      }
    }
  }

  const primary = formatKineticDisplayText(config.text || 'MOTION', config.textTransform);
  const secondary = formatKineticDisplayText(config.secondaryText || 'DRAFT', config.textTransform);
  const shadowCss = buildKineticTextShadowCss(config);
  const hasGeneratedBg = Boolean(config.useBackgroundGenerator && !config.transparentBackground);
  const bgCfg = hasGeneratedBg ? normalizeBackgroundBlock(config.backgroundGenerator) : null;
  const isAnimGradBg = bgCfg ? isAnimatedGradientVariant(bgCfg.variant) : false;
  const resolvedAnimGrad =
    bgCfg && isAnimGradBg
      ? normalizeAnimatedGradient({
          ...(bgCfg.animatedGradient || {}),
          mode: bgCfg.variant as AnimatedGradientMode,
          colors:
            bgCfg.animatedGradient?.colors && bgCfg.animatedGradient.colors.length >= 4
              ? bgCfg.animatedGradient.colors
              : [bgCfg.baseColor, bgCfg.primaryColor, bgCfg.secondaryColor, bgCfg.tertiaryColor],
          speed: bgCfg.animatedGradient?.speed ?? bgCfg.animationSpeed,
        })
      : null;
  const bgPreviewStyle = bgCfg ? buildBackgroundPreviewStyle(bgCfg) : undefined;

  return (
    <div
      data-testid="kinetic-stage-canvas"
      data-bg-mode={
        config.transparentBackground
          ? 'transparent'
          : hasGeneratedBg
            ? bgCfg?.variant || 'generator'
            : 'solid'
      }
      className="relative flex w-full items-center justify-center overflow-hidden transition-colors"
      style={{
        minHeight: '176px',
        padding: `${Math.min(72, Math.max(24, config.paddingY))}px ${Math.min(56, Math.max(16, config.paddingX))}px`,
        ...(bgPreviewStyle || {}),
        backgroundColor: config.transparentBackground
          ? 'transparent'
          : hasGeneratedBg
            ? bgPreviewStyle?.backgroundColor
            : config.backgroundColor,
        backgroundImage: config.transparentBackground
          ? 'repeating-conic-gradient(rgba(148,163,184,0.16) 0% 25%, transparent 0% 50%)'
          : hasGeneratedBg
            ? bgPreviewStyle?.backgroundImage
            : undefined,
        backgroundSize: config.transparentBackground
          ? '16px 16px'
          : hasGeneratedBg
            ? bgPreviewStyle?.backgroundSize
            : undefined,
        border: config.showBorder ? `1px solid ${config.borderColor}` : '1px dashed rgba(148,163,184,0.35)',
        borderRadius: config.fullWidth ? '0px' : `${config.borderRadiusPx}px`,
        perspective: '900px',
      }}
    >
      {bgCfg && resolvedAnimGrad && (
        <div
          className="pointer-events-none absolute inset-0 z-0"
          dangerouslySetInnerHTML={{
            __html: renderAnimatedGradientLayerHtml(
              resolvedAnimGrad,
              `kt-bg-${bgCfg.variant}`,
              bgCfg.animated
            ),
          }}
        />
      )}
      {bgCfg && bgCfg.variant === 'video' && bgCfg.videoUrl && (
        <video
          src={bgCfg.videoUrl}
          poster={bgCfg.videoPosterUrl || undefined}
          muted
          loop
          playsInline
          autoPlay
          className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover"
        />
      )}
      {bgCfg && bgCfg.variant === 'ripple-boxes' && (
        <div className="pointer-events-none absolute inset-0 z-0 grid grid-cols-10 grid-rows-4 gap-0.5 p-1">
          {Array.from({ length: 40 }, (_, idx) => (
            <span
              key={idx}
              className="rounded-sm border"
              style={{
                borderColor: `${bgCfg.primaryColor}33`,
                backgroundColor: `${bgCfg.primaryColor}10`,
              }}
            />
          ))}
        </div>
      )}
      {bgCfg && bgCfg.overlayOpacity > 0 && bgCfg.variant !== 'blank' && (
        <div
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{ backgroundColor: '#020617', opacity: bgCfg.overlayOpacity }}
        />
      )}
      <div className="relative z-[2] w-full">
        <KineticWordVisual
          primaryText={primary}
          secondaryText={secondary}
          activeSteps={activeSteps}
          textColor={config.textColor}
          accentColor={config.accentColor}
          fontFamily={config.fontFamily}
          fontSizePx={Math.min(96, config.fontSizePx)}
          fontWeight={config.fontWeight}
          letterSpacingEm={config.letterSpacingEm}
          lineHeight={config.lineHeight}
          textAlign={config.textAlign}
          baseShadowCss={shadowCss}
          strokeWidthPx={config.strokeWidthPx}
          strokeColor={config.strokeColor}
        />
      </div>
    </div>
  );
};

interface KineticSpecimenThumbProps {
  animationId: KineticTextAnimationId;
  clockMs: number;
  accentColor: string;
  textColor?: string;
}

export const KineticSpecimenThumb: React.FC<KineticSpecimenThumbProps> = React.memo(
  ({ animationId, clockMs, accentColor, textColor = '#171717' }) => {
    const meta = KINETIC_TEXT_ANIMATION_MAP[animationId];
    const indexNum = Number(meta?.index || 1);
    const dur = meta?.defaultDurationMs || 1400;
    const cycle = dur + 550;
    // Gentle phase offset per card so the 36-grid ripples organically like the reference video
    const localMs = (clockMs + indexNum * 130) % cycle;
    const activeSteps: ActiveKineticStepEval[] =
      localMs <= dur
        ? [
            {
              step: {
                id: `thumb-${animationId}`,
                animationId,
                durationMs: dur,
                delayMs: 0,
                overlapMs: 0,
                intensity: 1,
                easing: 'ease-out',
                mode: 'sequence',
              },
              p: Math.max(0, Math.min(1, localMs / dur)),
            },
          ]
        : [];

    const thumbSize =
      animationId === 'split-flap'
        ? 11
        : animationId === 'tracking' || animationId === 'decode' || animationId === 'ring'
          ? 13
          : 14.5;

    return (
      <KineticWordVisual
        primaryText={meta?.sampleWord || 'MOTION'}
        secondaryText={meta?.sampleSecondaryWord || 'DRAFT'}
        activeSteps={activeSteps}
        textColor={textColor}
        accentColor={accentColor}
        fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
        fontSizePx={thumbSize}
        fontWeight={800}
        letterSpacingEm={0.01}
        lineHeight={1.1}
        textAlign="center"
        baseShadowCss="none"
        compact
      />
    );
  }
);
KineticSpecimenThumb.displayName = 'KineticSpecimenThumb';
