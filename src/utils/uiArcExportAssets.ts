import type { ThemeSwitchAnimation } from '../types/cms';
import { buildVideoHeroStaticCss, buildVideoHeroStaticJs } from './videoHero';
import {
  buildFullscreenMediaStaticCss,
  buildFullscreenMediaStaticJs,
} from './fullscreenMedia';
import { buildThreeJsSceneStaticCss } from './threeJsScene';
import {
  buildAudioReaderFallbackStaticJs,
  buildAudioReaderStaticCss,
} from './audioReader';
import {
  buildImgAutoParallaxStaticCss,
  buildImgAutoParallaxStaticJs,
} from './imgAutoParallax';
import { buildMainMenuStaticCss, buildMainMenuStaticJs } from './mainMenuBlock';
import { buildAnimatedGradientStaticCss } from './animatedGradients';
import { buildVideoStoriesStaticCss, buildVideoStoriesStaticJs } from './videoStories';
import { buildCarousel3dStaticCss, buildCarousel3dStaticJs } from './carousel3d';
import { buildKineticTextStaticCss, buildKineticTextStaticJs } from './kineticTextAnimation';
import { buildP5jsStaticCss, buildP5jsStaticJs } from './p5jsBlock';
import { buildVfxImageStaticCss, buildVfxImageStaticJs } from './vfxImageEffects';
import { buildVinylPlayerStaticCss, buildVinylPlayerStaticJs } from './vinylMusicPlayer';
import { buildMusicAnimatorStaticCss } from './musicAnimator';

export interface UiArcExportFeatureFlags {
  splitButton: boolean;
  floatingButtons: boolean;
  expandableCard: boolean;
  bubbleAnimation: boolean;
  lottie: boolean;
  iconShowcase: boolean;
  announcementBar: boolean;
  countdown: boolean;
  metricCard: boolean;
  imageCompare: boolean;
  cardStack: boolean;
  videoHero?: boolean;
  fullscreenMedia?: boolean;
  threeJsScene?: boolean;
  audioReader?: boolean;
  imgAutoParallax?: boolean;
  fullWidthMedia?: boolean;
  megaMenuMorph: boolean;
  mainMenu?: boolean;
  animatedGradient?: boolean;
  videoStories?: boolean;
  carousel3d?: boolean;
  kineticText?: boolean;
  p5js?: boolean;
  vfxImage?: boolean;
  vinylPlayer?: boolean;
  musicAnimator?: boolean;
  themeSwitchAnimation: ThemeSwitchAnimation;
  themeSwitchDurationMs: number;
}

export function buildThemeSwitchAnimationCss(
  animation: ThemeSwitchAnimation = 'circle-reveal',
  durationMs = 520
): string {
  if (animation === 'none') return '';
  const ms = Math.max(150, Math.min(1400, Math.round(durationMs || 520)));
  return `
/* Customizable Dark/Light Theme Switch Animations */
:root { --vsl-theme-ms: ${ms}ms; --vsl-theme-x: 85vw; --vsl-theme-y: 28px; --vsl-theme-r: 160vmax; }
html.vsl-theme-transitioning, html.vsl-theme-transitioning * { transition: background-color var(--vsl-theme-ms) ease, color var(--vsl-theme-ms) ease, border-color var(--vsl-theme-ms) ease !important; }
::view-transition-old(root), ::view-transition-new(root) { animation-duration: var(--vsl-theme-ms); animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); mix-blend-mode: normal; }
html[data-vsl-theme-anim="circle-reveal"]::view-transition-old(root) { animation: none; z-index: 1; }
html[data-vsl-theme-anim="circle-reveal"]::view-transition-new(root) { z-index: 9999; animation-name: vslThemeCircleReveal; }
html[data-vsl-theme-anim="curtain-wipe"]::view-transition-old(root) { animation: none; z-index: 1; }
html[data-vsl-theme-anim="curtain-wipe"]::view-transition-new(root) { z-index: 9999; animation-name: vslThemeCurtainWipe; }
html[data-vsl-theme-anim="diagonal-sweep"]::view-transition-old(root) { animation: none; z-index: 1; }
html[data-vsl-theme-anim="diagonal-sweep"]::view-transition-new(root) { z-index: 9999; animation-name: vslThemeDiagonalSweep; }
html[data-vsl-theme-anim="blur-morph"]::view-transition-old(root) { animation-name: vslThemeBlurOut; }
html[data-vsl-theme-anim="blur-morph"]::view-transition-new(root) { animation-name: vslThemeBlurIn; }
html[data-vsl-theme-anim="iris-zoom"]::view-transition-old(root) { animation: none; z-index: 1; }
html[data-vsl-theme-anim="iris-zoom"]::view-transition-new(root) { z-index: 9999; animation-name: vslThemeIrisZoom; }
html[data-vsl-theme-anim="crossfade"]::view-transition-old(root) { animation-name: vslThemeFadeOut; }
html[data-vsl-theme-anim="crossfade"]::view-transition-new(root) { animation-name: vslThemeFadeIn; }
@keyframes vslThemeCircleReveal { from { clip-path: circle(0px at var(--vsl-theme-x) var(--vsl-theme-y)); } to { clip-path: circle(var(--vsl-theme-r) at var(--vsl-theme-x) var(--vsl-theme-y)); } }
@keyframes vslThemeCurtainWipe { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes vslThemeDiagonalSweep { from { clip-path: polygon(0 0, 0 0, 0 0); } to { clip-path: polygon(0 0, 220% 0, 0 220%); } }
@keyframes vslThemeIrisZoom { from { clip-path: circle(0% at 50% 50%); transform: scale(0.985); } to { clip-path: circle(120% at 50% 50%); transform: scale(1); } }
@keyframes vslThemeBlurOut { from { opacity: 1; filter: blur(0px); } to { opacity: 0; filter: blur(6px); } }
@keyframes vslThemeBlurIn { from { opacity: 0; filter: blur(6px); } to { opacity: 1; filter: blur(0px); } }
@keyframes vslThemeFadeOut { from { opacity: 1; } to { opacity: 0; } }
@keyframes vslThemeFadeIn { from { opacity: 0; } to { opacity: 1; } }
`;
}

export function buildUiArcStaticCss(flags: UiArcExportFeatureFlags): string {
  const parts: string[] = [];

  if (flags.themeSwitchAnimation && flags.themeSwitchAnimation !== 'none') {
    parts.push(buildThemeSwitchAnimationCss(flags.themeSwitchAnimation, flags.themeSwitchDurationMs));
  }

  if (flags.megaMenuMorph) {
    parts.push(`
/* Mega-Menu Morph Navigation (uiarc.dev/components/mega-menu-morph) */
.vsl-mega-nav { position: relative; }
.vsl-mega-stage { position: absolute; left: 50%; top: calc(100% + 10px); transform: translateX(-50%) translateY(6px); opacity: 0; pointer-events: none; z-index: 90; transition: opacity var(--vsl-mega-ms, 220ms) ease, transform var(--vsl-mega-ms, 220ms) cubic-bezier(0.22, 1, 0.36, 1), width var(--vsl-mega-ms, 220ms) cubic-bezier(0.22, 1, 0.36, 1), height var(--vsl-mega-ms, 220ms) cubic-bezier(0.22, 1, 0.36, 1); width: var(--vsl-mega-w, 520px); max-width: min(92vw, var(--vsl-mega-w, 520px)); border-radius: var(--vsl-mega-r, 14px); border: 1px solid rgba(148,163,184,0.28); box-shadow: 0 24px 56px -18px rgba(15,23,42,0.28); overflow: hidden; }
.vsl-mega-stage.is-open { opacity: 1; pointer-events: auto; transform: translateX(-50%) translateY(0); }
.vsl-mega-surf-solid { background: var(--canvas, #ffffff); color: var(--ink, #0f172a); }
.vsl-mega-surf-glass { background: color-mix(in srgb, var(--canvas, #ffffff) 86%, transparent); backdrop-filter: blur(16px) saturate(160%); -webkit-backdrop-filter: blur(16px) saturate(160%); color: var(--ink, #0f172a); }
.vsl-mega-surf-dark { background: #0f172a; color: #f8fafc; border-color: rgba(148,163,184,0.22); }
.vsl-mega-surf-tinted { background: var(--surface, #f8fafc); color: var(--ink, #0f172a); }
.vsl-mega-pane { display: none; padding: 16px; gap: 14px; animation: vslMegaPaneIn 0.2s ease both; }
.vsl-mega-pane.is-active { display: grid; grid-template-columns: 1fr; }
.vsl-mega-pane.has-featured { grid-template-columns: minmax(0, 1fr) 190px; }
.vsl-mega-grid { display: grid; grid-template-columns: repeat(var(--vsl-mega-cols, 2), minmax(0, 1fr)); gap: 8px; }
.vsl-mega-link { display: flex; align-items: flex-start; gap: 10px; padding: 10px 11px; border-radius: 10px; text-decoration: none; color: inherit; transition: background-color 0.16s ease, transform 0.16s ease; }
.vsl-mega-link:hover { background: color-mix(in srgb, var(--vsl-mega-accent, #2563eb) 10%, transparent); transform: translateY(-1px); }
.vsl-mega-ico { width: 32px; height: 32px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; background: color-mix(in srgb, var(--vsl-mega-accent, #2563eb) 14%, transparent); color: var(--vsl-mega-accent, #2563eb); }
.vsl-mega-lbl { display: flex; align-items: center; gap: 6px; font-size: 0.85rem; font-weight: 600; line-height: 1.25; }
.vsl-mega-badge { font-size: 0.65rem; font-weight: 700; padding: 1px 6px; border-radius: 999px; background: color-mix(in srgb, var(--vsl-mega-accent, #2563eb) 16%, transparent); color: var(--vsl-mega-accent, #2563eb); }
.vsl-mega-desc { display: block; font-size: 0.74rem; opacity: 0.72; margin-top: 2px; line-height: 1.35; }
.vsl-mega-feat { border-radius: 10px; padding: 14px; background: linear-gradient(145deg, color-mix(in srgb, var(--vsl-mega-accent, #2563eb) 16%, transparent), color-mix(in srgb, var(--vsl-mega-accent, #2563eb) 5%, transparent)); border: 1px solid color-mix(in srgb, var(--vsl-mega-accent, #2563eb) 24%, transparent); display: flex; flex-direction: column; justify-content: space-between; gap: 8px; }
.vsl-mega-feat-title { font-size: 0.82rem; font-weight: 700; }
.vsl-mega-feat-desc { font-size: 0.73rem; opacity: 0.8; line-height: 1.4; }
.vsl-mega-feat-cta { font-size: 0.75rem; font-weight: 600; color: var(--vsl-mega-accent, #2563eb); text-decoration: none; }
@keyframes vslMegaPaneIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
@media (max-width: 720px) { .vsl-mega-pane.has-featured { grid-template-columns: 1fr; } .vsl-mega-grid { grid-template-columns: 1fr; } }
`);
  }

  if (flags.splitButton) {
    parts.push(`
/* Split-Button Block */
.vsl-sb-wrap { display: flex; margin: 1.25rem 0; }
.vsl-sb-align-left { justify-content: flex-start; }
.vsl-sb-align-center { justify-content: center; }
.vsl-sb-align-right { justify-content: flex-end; }
.vsl-sb-ico { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
.vsl-sb-group { position: relative; display: inline-flex; align-items: stretch; border-radius: var(--vsl-sb-r, 10px); box-shadow: 0 6px 18px -10px rgba(15,23,42,0.35); }
.vsl-sb-main, .vsl-sb-toggle { display: inline-flex; align-items: center; justify-content: center; gap: 0.45rem; font-weight: 600; text-decoration: none; border: none; cursor: pointer; transition: filter 0.16s ease, background-color 0.16s ease; }
.vsl-sb-sz-sm .vsl-sb-main { padding: 0.45rem 0.85rem; font-size: 0.8rem; }
.vsl-sb-sz-md .vsl-sb-main { padding: 0.62rem 1.1rem; font-size: 0.88rem; }
.vsl-sb-sz-lg .vsl-sb-main { padding: 0.82rem 1.35rem; font-size: 0.96rem; }
.vsl-sb-toggle { padding: 0 0.72rem; border-left: 1px solid rgba(255,255,255,0.25); }
.vsl-sb-main { border-radius: var(--vsl-sb-r, 10px) 0 0 var(--vsl-sb-r, 10px); }
.vsl-sb-toggle { border-radius: 0 var(--vsl-sb-r, 10px) var(--vsl-sb-r, 10px) 0; }
.vsl-sb-v-solid .vsl-sb-main, .vsl-sb-v-solid .vsl-sb-toggle { background: var(--vsl-sb-bg); color: var(--vsl-sb-fg); }
.vsl-sb-v-outline .vsl-sb-main, .vsl-sb-v-outline .vsl-sb-toggle { background: transparent; color: var(--vsl-sb-bg); border: 1.5px solid var(--vsl-sb-bg); }
.vsl-sb-v-outline .vsl-sb-toggle { border-left: none; }
.vsl-sb-v-soft .vsl-sb-main, .vsl-sb-v-soft .vsl-sb-toggle { background: color-mix(in srgb, var(--vsl-sb-bg) 14%, transparent); color: var(--vsl-sb-bg); }
.vsl-sb-v-glass .vsl-sb-main, .vsl-sb-v-glass .vsl-sb-toggle { background: color-mix(in srgb, var(--vsl-sb-bg) 78%, transparent); backdrop-filter: blur(10px); color: var(--vsl-sb-fg); }
.vsl-sb-main:hover, .vsl-sb-toggle:hover { filter: brightness(1.07); }
.vsl-sb-menu { position: absolute; top: calc(100% + 8px); right: 0; min-width: 248px; padding: 6px; border-radius: 12px; background: var(--canvas, #fff); color: var(--ink, #0f172a); border: 1px solid rgba(148,163,184,0.32); box-shadow: 0 20px 44px -16px rgba(15,23,42,0.3); z-index: 60; }
.vsl-sb-item { display: flex; align-items: flex-start; gap: 10px; padding: 9px 10px; border-radius: 8px; text-decoration: none; color: inherit; transition: background-color 0.14s ease; }
.vsl-sb-item:hover { background: color-mix(in srgb, var(--vsl-sb-accent) 11%, transparent); }
.vsl-sb-item-ico { margin-top: 2px; color: var(--vsl-sb-accent); flex-shrink: 0; }
.vsl-sb-item-body { display: flex; flex-direction: column; flex: 1; min-width: 0; }
.vsl-sb-item-title { font-size: 0.84rem; font-weight: 600; }
.vsl-sb-item-desc { font-size: 0.72rem; opacity: 0.7; }
.vsl-sb-item-arrow { margin-left: auto; font-size: 0.78rem; opacity: 0.55; padding-top: 2px; flex-shrink: 0; }
.vsl-sb-item:hover .vsl-sb-item-arrow { opacity: 1; color: var(--vsl-sb-accent); }
`);
  }

  if (flags.floatingButtons) {
    parts.push(`
/* Floating-Buttons Group */
.vsl-fab-wrap { position: relative; margin: 1.5rem 0; }
.vsl-fab-pos-bottom-right { position: fixed; right: 22px; bottom: 22px; z-index: 75; margin: 0; }
.vsl-fab-pos-bottom-left { position: fixed; left: 22px; bottom: 22px; z-index: 75; margin: 0; }
.vsl-fab-pos-inline-center { display: flex; justify-content: center; padding: 2.5rem 0 0.5rem; }
.vsl-fab-pos-inline-right { display: flex; justify-content: flex-end; padding: 2.5rem 0 0.5rem; }
.vsl-fab-stage { position: relative; display: inline-flex; align-items: center; justify-content: center; }
.vsl-fab-trigger { display: inline-flex; align-items: center; gap: 8px; min-width: 48px; height: 48px; padding: 0 14px; border-radius: 999px; border: none; background: var(--vsl-fab-accent); color: var(--vsl-fab-fg); font-weight: 600; font-size: 0.84rem; cursor: pointer; box-shadow: 0 12px 26px -10px rgba(15,23,42,0.45); transition: transform 0.22s cubic-bezier(0.22,1,0.36,1); }
.vsl-fab-style-glass .vsl-fab-trigger { background: color-mix(in srgb, var(--vsl-fab-accent) 82%, transparent); backdrop-filter: blur(12px); }
.vsl-fab-style-outline .vsl-fab-trigger { background: var(--canvas, #fff); color: var(--vsl-fab-accent); border: 2px solid var(--vsl-fab-accent); }
.vsl-fab-wrap.is-open .vsl-fab-trig-ico { transform: rotate(45deg); }
.vsl-fab-trig-ico { display: inline-flex; transition: transform 0.22s ease; }
.vsl-fab-actions { position: absolute; pointer-events: none; }
.vsl-fab-wrap.is-open .vsl-fab-actions { pointer-events: auto; }
.vsl-fab-item { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%) scale(0.5); opacity: 0; width: 42px; height: 42px; border-radius: 999px; background: var(--vsl-fab-color); color: #fff; display: inline-flex; align-items: center; justify-content: center; text-decoration: none; box-shadow: 0 10px 22px -10px rgba(15,23,42,0.45); transition: transform 0.28s cubic-bezier(0.22,1,0.36,1), opacity 0.22s ease; }
.vsl-fab-wrap.is-open.vsl-fab-dir-up .vsl-fab-item { opacity: 1; transform: translate(-50%, calc(-50% - (var(--vsl-fab-i) + 1) * 54px)) scale(1); }
.vsl-fab-wrap.is-open.vsl-fab-dir-left .vsl-fab-item { opacity: 1; transform: translate(calc(-50% - (var(--vsl-fab-i) + 1) * 54px), -50%) scale(1); }
.vsl-fab-wrap.is-open.vsl-fab-dir-right .vsl-fab-item { opacity: 1; transform: translate(calc(-50% + (var(--vsl-fab-i) + 1) * 54px), -50%) scale(1); }
.vsl-fab-wrap.is-open.vsl-fab-dir-arc .vsl-fab-item { opacity: 1; transform: translate(calc(-50% + var(--vsl-arc-x)), calc(-50% + var(--vsl-arc-y))) scale(1); }
.vsl-fab-ico { display: inline-flex; align-items: center; justify-content: center; line-height: 1; }
.vsl-fab-tip { position: absolute; right: calc(100% + 10px); white-space: nowrap; font-size: 0.72rem; font-weight: 600; padding: 4px 8px; border-radius: 6px; background: #0f172a; color: #f8fafc; opacity: 0; pointer-events: none; transition: opacity 0.16s ease; }
.vsl-fab-item:hover .vsl-fab-tip { opacity: 1; }
`);
  }

  if (flags.expandableCard) {
    parts.push(`
/* Expandable Card Block */
.vsl-ec-wrap { margin: 1.75rem 0; }
.vsl-ec-heading { font-size: 1.18rem; font-weight: 700; margin: 0 0 0.9rem; }
.vsl-ec-grid { display: grid; gap: 1rem; }
.vsl-ec-layout-single { grid-template-columns: 1fr; }
.vsl-ec-layout-grid-2 { grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
.vsl-ec-layout-grid-3 { grid-template-columns: repeat(auto-fit, minmax(215px, 1fr)); }
.vsl-ec-card { border-radius: var(--vsl-ec-r, 14px); border: 1px solid rgba(148,163,184,0.28); padding: 1.1rem; transition: transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease; background: var(--canvas, #fff); }
.vsl-ec-surface-clean .vsl-ec-card { background: var(--canvas, #fff); }
.vsl-ec-surface-tinted .vsl-ec-card { background: var(--surface, #f8fafc); }
.vsl-ec-surface-dark .vsl-ec-card { background: #0f172a; color: #f8fafc; border-color: rgba(148,163,184,0.22); }
.vsl-ec-surface-glass .vsl-ec-card { background: color-mix(in srgb, var(--surface, #fff) 75%, transparent); backdrop-filter: blur(12px); }
.vsl-ec-card.is-expanded { border-color: var(--vsl-ec-accent); box-shadow: 0 18px 36px -18px rgba(15,23,42,0.25); }
.vsl-ec-media { margin: -1.1rem -1.1rem 0.9rem; overflow: hidden; border-radius: var(--vsl-ec-r, 14px) var(--vsl-ec-r, 14px) 0 0; max-height: 180px; }
.vsl-ec-media img { width: 100%; height: 180px; object-fit: cover; display: block; }
.vsl-ec-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.75rem; }
.vsl-ec-meta { display: flex; align-items: flex-start; gap: 0.65rem; min-width: 0; }
.vsl-ec-ico { width: 34px; height: 34px; border-radius: 9px; display: inline-flex; align-items: center; justify-content: center; background: color-mix(in srgb, var(--vsl-ec-accent) 14%, transparent); color: var(--vsl-ec-accent); flex-shrink: 0; }
.vsl-ec-badge { display: inline-block; font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--vsl-ec-accent); margin-bottom: 2px; }
.vsl-ec-title { margin: 0; font-size: 1rem; font-weight: 700; }
.vsl-ec-title-link { color: inherit; text-decoration: none; transition: color 0.15s ease; }
.vsl-ec-title-link:hover { color: var(--vsl-ec-accent); text-decoration: underline; text-underline-offset: 3px; }
.vsl-ec-sub { font-size: 0.76rem; opacity: 0.7; }
.vsl-ec-btn { width: 32px; height: 32px; border-radius: 999px; border: 1px solid rgba(148,163,184,0.35); background: transparent; color: inherit; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; transition: transform 0.2s ease, background-color 0.2s ease; }
.vsl-ec-card.is-expanded .vsl-ec-plus-v { opacity: 0; }
.vsl-ec-summary { font-size: 0.86rem; opacity: 0.85; margin: 0.75rem 0 0; line-height: 1.5; }
.vsl-ec-body { margin-top: 0.85rem; padding-top: 0.85rem; border-top: 1px solid rgba(148,163,184,0.22); font-size: 0.85rem; line-height: 1.6; }
.vsl-ec-body-inner { display: flex; flex-direction: column; gap: 0.5rem; }
.vsl-ec-cta { display: inline-flex; align-items: center; gap: 4px; margin-top: 0.75rem; font-size: 0.82rem; font-weight: 600; color: var(--vsl-ec-accent); text-decoration: none; }
.vsl-ec-cta:hover { text-decoration: underline; text-underline-offset: 3px; }
.vsl-ec-mode-modal .vsl-ec-card { cursor: pointer; }
.vsl-ec-modal-backdrop { position: fixed; inset: 0; z-index: 1200; background: rgba(2,6,23,0.68); backdrop-filter: blur(6px); display: flex; align-items: center; justify-content: center; padding: 1.25rem; }
.vsl-ec-modal-dialog { width: min(560px, 100%); max-height: 85vh; overflow-y: auto; border-radius: 16px; background: var(--canvas, #fff); color: var(--ink, #0f172a); border: 1px solid rgba(148,163,184,0.32); padding: 1.4rem; box-shadow: 0 28px 60px -18px rgba(2,6,23,0.55); display: flex; flex-direction: column; gap: 0.85rem; }
.vsl-ec-modal-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; }
.vsl-ec-modal-close { width: 32px; height: 32px; border-radius: 999px; border: 1px solid rgba(148,163,184,0.35); background: transparent; color: inherit; font-size: 1.15rem; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
`);
  }

  if (flags.bubbleAnimation) {
    parts.push(`
/* Floating Pets Animation (6 animated customizable pets) */
.vsl-bub-wrap { display: flex; margin: 1.5rem 0; color: var(--vsl-pam-fg, inherit); }
.vsl-bub-align-left { justify-content: flex-start; }
.vsl-bub-align-center { justify-content: center; }
.vsl-bub-align-right { justify-content: flex-end; }
.vsl-pam-stage { display: inline-flex; align-items: center; gap: 1rem; max-width: 100%; }
.vsl-pam-dir-left { flex-direction: row-reverse; }
.vsl-pam-actor { display: inline-flex; flex-direction: column; align-items: center; position: relative; flex-shrink: 0; }
.vsl-pam-actor-btn { background: transparent; border: 0; padding: 0; margin: 0; cursor: pointer; font: inherit; color: inherit; outline-offset: 6px; border-radius: 9999px; transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1); }
.vsl-pam-actor-btn:hover { transform: scale(1.06); }
.vsl-pam-actor-btn:active, .vsl-pam-actor-btn.is-chime { transform: scale(0.95) translateY(-4px); }
.vsl-pam-actor-btn:focus-visible { outline: 2px solid var(--vsl-pam-accent, #3b82f6); }
.vsl-pam-audio { display: none; }
.vsl-pam-svg { display: block; width: var(--vsl-pam-size, 104px); height: var(--vsl-pam-size, 104px); overflow: visible; filter: drop-shadow(0 10px 18px color-mix(in srgb, var(--vsl-pam-accent, #3b82f6) 24%, rgba(15,23,42,0.14))); animation: vslPamFloat var(--vsl-pam-dur, 3.4s) ease-in-out infinite; }
.vsl-pam-shadow { width: calc(var(--vsl-pam-size, 104px) * 0.54); height: max(8px, calc(var(--vsl-pam-size, 104px) * 0.1)); margin-top: 2px; border-radius: 9999px; background: radial-gradient(ellipse at center, rgba(15,23,42,0.22) 0%, transparent 72%); animation: vslPamShadow var(--vsl-pam-dur, 3.4s) ease-in-out infinite; }
.vsl-pam-eyes { transform-origin: 52px 50px; animation: vslPamBlink 4.6s ease-in-out infinite; }
.vsl-pam-crest { transform-origin: 52px 24px; animation: vslPamCrest 3.2s ease-in-out infinite; }
.vsl-pet-ear-l { transform-origin: 32px 38px; animation: vslPetEarL 4.4s ease-in-out infinite; }
.vsl-pet-ear-r { transform-origin: 72px 38px; animation: vslPetEarR 4.4s ease-in-out infinite; }
.vsl-pet-tail { transform-origin: 78px 74px; animation: vslPetTail calc(var(--vsl-pam-dur, 3.2s) * 0.7) ease-in-out infinite; }
.vsl-pet-wing-l { transform-origin: 23px 58px; animation: vslPetWingL calc(var(--vsl-pam-dur, 3.2s) * 0.65) ease-in-out infinite; }
.vsl-pet-wing-r { transform-origin: 81px 58px; animation: vslPetWingR calc(var(--vsl-pam-dur, 3.2s) * 0.65) ease-in-out infinite; }
.vsl-pet-gill-l { transform-origin: 24px 53px; animation: vslPetGillL calc(var(--vsl-pam-dur, 3.2s) * 0.85) ease-in-out infinite; }
.vsl-pet-gill-r { transform-origin: 80px 53px; animation: vslPetGillR calc(var(--vsl-pam-dur, 3.2s) * 0.85) ease-in-out infinite; }
.vsl-pet-ring { transform-origin: 52px 89px; animation: vslPetRing calc(var(--vsl-pam-dur, 3.2s) * 0.6) ease-in-out infinite; }
.vsl-bub-mood-wave .vsl-pam-svg { animation: vslPamWave var(--vsl-pam-dur, 2.8s) ease-in-out infinite; }
.vsl-bub-mood-happy .vsl-pam-svg { animation: vslPamHappy calc(var(--vsl-pam-dur, 3.2s) * 0.75) ease-in-out infinite; }
.vsl-bub-mood-think .vsl-pam-svg { animation: vslPamThink var(--vsl-pam-dur, 3.8s) ease-in-out infinite; }
.vsl-bub-mood-talk .vsl-pam-svg { animation: vslPamTalk calc(var(--vsl-pam-dur, 3.2s) * 0.65) ease-in-out infinite; }
.vsl-pam-speech { max-width: 240px; padding: 0.65rem 0.9rem; border-radius: 14px; font-size: 0.84rem; line-height: 1.45; font-weight: 500; background: var(--canvas, #ffffff); color: var(--ink, #0f172a); border: 1px solid color-mix(in srgb, var(--vsl-pam-accent, #3b82f6) 28%, rgba(148,163,184,0.32)); box-shadow: 0 10px 26px -14px rgba(15,23,42,0.25); }
@keyframes vslPamFloat { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-9px); } }
@keyframes vslPamShadow { 0%, 100% { transform: scaleX(1); opacity: 0.85; } 50% { transform: scaleX(0.76); opacity: 0.45; } }
@keyframes vslPamBlink { 0%, 92%, 100% { transform: scaleY(1); } 96% { transform: scaleY(0.1); } }
@keyframes vslPamCrest { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(9deg); } }
@keyframes vslPetEarL { 0%, 84%, 100% { transform: rotate(0deg); } 90% { transform: rotate(-10deg); } 95% { transform: rotate(4deg); } }
@keyframes vslPetEarR { 0%, 86%, 100% { transform: rotate(0deg); } 92% { transform: rotate(10deg); } 97% { transform: rotate(-4deg); } }
@keyframes vslPetTail { 0%, 100% { transform: rotate(-7deg); } 50% { transform: rotate(10deg); } }
@keyframes vslPetWingL { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(15deg); } }
@keyframes vslPetWingR { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-15deg); } }
@keyframes vslPetGillL { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-7deg); } }
@keyframes vslPetGillR { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(7deg); } }
@keyframes vslPetRing { 0%, 100% { transform: scaleX(0.86); opacity: 0.45; } 50% { transform: scaleX(1.12); opacity: 0.95; } }
@keyframes vslPamWave { 0%, 100% { transform: translateY(0) rotate(0deg); } 30% { transform: translateY(-10px) rotate(-6deg); } 65% { transform: translateY(-7px) rotate(6deg); } }
@keyframes vslPamHappy { 0%, 100% { transform: translateY(0) scale(1); } 45% { transform: translateY(-13px) scale(1.04, 0.96); } 70% { transform: translateY(-3px) scale(0.97, 1.03); } }
@keyframes vslPamThink { 0%, 100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-7px) rotate(-5deg); } }
@keyframes vslPamTalk { 0%, 100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-6px) scale(1.03, 0.97); } }
@media (prefers-reduced-motion: reduce) { .vsl-pam-svg, .vsl-pam-shadow, .vsl-pam-eyes, .vsl-pam-crest, .vsl-pet-ear-l, .vsl-pet-ear-r, .vsl-pet-tail, .vsl-pet-wing-l, .vsl-pet-wing-r, .vsl-pet-gill-l, .vsl-pet-gill-r, .vsl-pet-ring { animation: none !important; } }
`);
  }

  if (flags.lottie) {
    parts.push(`
/* Lottie / dotLottie Block */
.vsl-lottie-wrap { margin: 1.75rem 0; display: flex; flex-direction: column; gap: 0.55rem; }
.vsl-lottie-align-center { align-items: center; text-align: center; }
.vsl-lottie-align-right { align-items: flex-end; text-align: right; }
.vsl-lottie-title { font-size: 0.95rem; font-weight: 700; }
.vsl-lottie-stage { width: min(100%, var(--vsl-lt-w, 320px)); height: var(--vsl-lt-h, 240px); border-radius: 14px; background: var(--vsl-lt-bg, #0f172a); border: 1px solid rgba(148,163,184,0.22); overflow: hidden; display: flex; align-items: center; justify-content: center; position: relative; }
.vsl-lottie-canvas { width: 100%; height: 100%; display: block; }
.vsl-lottie-ctrl { width: min(100%, var(--vsl-lt-w, 320px)); display: flex; align-items: center; gap: 10px; padding: 6px 10px; border-radius: 10px; border: 1px solid rgba(148,163,184,0.25); font-size: 0.75rem; }
.vsl-lt-play { padding: 4px 10px; border-radius: 6px; border: none; background: var(--vsl-lt-accent, #38bdf8); color: #0f172a; font-weight: 700; cursor: pointer; }
.vsl-lt-scrub { flex: 1; accent-color: var(--vsl-lt-accent, #38bdf8); }
.vsl-lt-speed { font-family: ui-monospace, monospace; font-variant-numeric: tabular-nums; opacity: 0.78; }
.vsl-lottie-cap { font-size: 0.78rem; opacity: 0.72; }
`);
  }

  if (flags.iconShowcase) {
    parts.push(`
/* Icon Showcase Block */
.vsl-ics-wrap { margin: 1.75rem 0; }
.vsl-ics-align-center { text-align: center; }
.vsl-ics-align-right { text-align: right; }
.vsl-ics-heading { margin: 0 0 1rem; font-size: 1.15rem; font-weight: 700; }
.vsl-ics-grid { display: grid; gap: 1rem; }
.vsl-ics-layout-single { grid-template-columns: 1fr; }
.vsl-ics-layout-row { display: flex; flex-wrap: wrap; gap: 1.25rem; justify-content: inherit; }
.vsl-ics-layout-grid-3 { grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); }
.vsl-ics-layout-grid-4 { grid-template-columns: repeat(auto-fit, minmax(145px, 1fr)); }
.vsl-ics-item { display: flex; flex-direction: column; align-items: center; gap: 0.45rem; padding: 0.85rem; border-radius: 12px; text-decoration: none; color: inherit; transition: transform 0.2s ease; }
.vsl-ics-badge { display: inline-flex; align-items: center; justify-content: center; padding: 0.85rem; color: var(--vsl-ics-col, #2563eb); transition: transform 0.22s ease; }
.vsl-ics-shape-circle { border-radius: 9999px; }
.vsl-ics-shape-rounded { border-radius: 14px; }
.vsl-ics-shape-square { border-radius: 4px; }
.vsl-ics-shape-diamond { border-radius: 10px; transform: rotate(45deg); }
.vsl-ics-shape-diamond svg { transform: rotate(-45deg); }
.vsl-ics-surf-soft { background: color-mix(in srgb, var(--vsl-ics-col) 13%, transparent); }
.vsl-ics-surf-solid { background: var(--vsl-ics-col); color: #ffffff; }
.vsl-ics-surf-outline { border: 1.5px solid var(--vsl-ics-col); }
.vsl-ics-surf-glass { background: color-mix(in srgb, var(--vsl-ics-col) 12%, transparent); border: 1px solid color-mix(in srgb, var(--vsl-ics-col) 30%, transparent); backdrop-filter: blur(8px); }
.vsl-ics-anim-lift:hover { transform: translateY(-4px); }
.vsl-ics-anim-pulse:hover .vsl-ics-badge { transform: scale(1.12); }
.vsl-ics-anim-spin:hover .vsl-ics-badge svg { transform: rotate(360deg); transition: transform 0.6s ease; }
.vsl-ics-anim-bounce:hover .vsl-ics-badge { transform: translateY(-5px); }
.vsl-ics-lbl { font-size: 0.88rem; font-weight: 700; }
.vsl-ics-cap { font-size: 0.76rem; opacity: 0.72; }
`);
  }

  if (flags.announcementBar) {
    parts.push(`
/* Announcement Bar Block */
.vsl-ab-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0.68rem 1rem; border-radius: var(--vsl-ab-r, 12px); color: var(--vsl-ab-fg, #fff); margin: 1.25rem 0; font-size: 0.84rem; }
.vsl-ab-bar.is-sticky { position: sticky; top: 8px; z-index: 50; }
.vsl-ab-theme-gradient { background: linear-gradient(95deg, var(--vsl-ab-bg), var(--vsl-ab-bg2)); }
.vsl-ab-theme-dark { background: #0f172a; border: 1px solid rgba(148,163,184,0.22); }
.vsl-ab-theme-accent { background: var(--vsl-ab-bg); }
.vsl-ab-theme-glass { background: color-mix(in srgb, var(--vsl-ab-bg) 78%, transparent); backdrop-filter: blur(12px); border: 1px solid rgba(255,255,255,0.2); }
.vsl-ab-theme-minimal { background: var(--surface, #f1f5f9); color: var(--ink, #0f172a); border: 1px solid rgba(148,163,184,0.3); }
.vsl-ab-inner { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; flex: 1; min-width: 0; }
.vsl-ab-ico { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
.vsl-ab-badge { font-size: 0.66rem; font-weight: 800; letter-spacing: 0.05em; padding: 2px 7px; border-radius: 999px; background: rgba(255,255,255,0.22); }
.vsl-ab-msgs { flex: 1; min-width: 180px; }
.vsl-ab-msg { display: none; font-weight: 500; }
.vsl-ab-msg.is-active { display: inline; }
.vsl-ab-cta { font-weight: 700; color: inherit; text-decoration: underline; text-underline-offset: 3px; white-space: nowrap; }
.vsl-ab-close { background: transparent; border: none; color: inherit; font-size: 1.15rem; line-height: 1; cursor: pointer; opacity: 0.8; padding: 2px 6px; }
.vsl-ab-close:hover { opacity: 1; }
`);
  }

  if (flags.countdown) {
    parts.push(`
/* Countdown Block — Airport Split-Flap Mechanical Board + Styles */
.vsl-cd-wrap { border-radius: 16px; padding: 1.65rem 1.45rem; background: var(--vsl-cd-bg, #0b0f17); color: var(--vsl-cd-fg, #f8fafc); margin: 1.75rem 0; display: flex; flex-direction: column; gap: 1.15rem; border: 1px solid rgba(148,163,184,0.16); box-shadow: 0 22px 46px -28px rgba(0,0,0,0.65); }
.vsl-cd-head { display: flex; align-items: flex-start; gap: 10px; }
.vsl-cd-ico { width: 34px; height: 34px; border-radius: 9px; background: color-mix(in srgb, var(--vsl-cd-accent) 22%, transparent); color: var(--vsl-cd-accent); display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
.vsl-cd-head h3 { margin: 0; font-size: 1.2rem; font-weight: 700; letter-spacing: -0.01em; }
.vsl-cd-head p { margin: 3px 0 0; font-size: 0.84rem; opacity: 0.78; }
.vsl-cd-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(84px, 1fr)); gap: 0.75rem; }
.vsl-cd-unit { position: relative; border-radius: 12px; padding: 0.9rem 0.6rem; text-align: center; background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.12); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; }
.vsl-cd-style-minimal-digits .vsl-cd-unit { background: transparent; border-color: rgba(255,255,255,0.15); }
.vsl-cd-style-glass-deck .vsl-cd-unit { background: rgba(255,255,255,0.11); backdrop-filter: blur(12px); }
.vsl-cd-val { font-size: 1.85rem; font-weight: 800; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; line-height: 1.1; }
.vsl-cd-lbl { font-size: 0.66rem; text-transform: uppercase; letter-spacing: 0.14em; opacity: 0.72; font-weight: 700; }
.vsl-cd-ring { min-height: 112px; }
.vsl-cd-svg { position: absolute; inset: 8px; width: calc(100% - 16px); height: calc(100% - 16px); transform: rotate(-90deg); pointer-events: none; }
.vsl-cd-track { fill: none; stroke: rgba(255,255,255,0.12); stroke-width: 5; }
.vsl-cd-arc { fill: none; stroke: var(--vsl-cd-accent); stroke-width: 5; stroke-linecap: round; transition: stroke-dashoffset 0.45s ease; }

/* Airport Solari Split-Flap Mechanical Board */
.vsl-sf-board { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: center; gap: 0.55rem 0.4rem; padding: 1.15rem 1rem; border-radius: 12px; background: linear-gradient(180deg, #090c12 0%, #121722 100%); border: 1px solid rgba(255,255,255,0.08); box-shadow: inset 0 2px 12px rgba(0,0,0,0.75); }
.vsl-sf-unit { background: transparent !important; border: none !important; padding: 0 !important; gap: 8px; }
.vsl-sf-group { display: inline-flex; align-items: center; gap: 5px; }
.vsl-sf-sep { display: inline-flex; flex-direction: column; justify-content: center; gap: 10px; height: 74px; padding: 0 2px; }
.vsl-sf-sep span { width: 5px; height: 5px; border-radius: 999px; background: var(--vsl-cd-accent, #f59e0b); opacity: 0.85; box-shadow: 0 0 8px color-mix(in srgb, var(--vsl-cd-accent, #f59e0b) 55%, transparent); }
.vsl-sf-digit { position: relative; display: inline-block; width: 48px; height: 74px; border-radius: 7px; background: #141923; box-shadow: 0 8px 18px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.12), inset 0 -1px 0 rgba(0,0,0,0.7); perspective: 420px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 2.35rem; font-weight: 800; font-variant-numeric: tabular-nums; color: #f8fafc; user-select: none; }
.vsl-sf-half { position: absolute; left: 0; right: 0; height: 50%; overflow: hidden; display: flex; justify-content: center; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.vsl-sf-half span { display: block; height: 74px; line-height: 74px; text-shadow: 0 1px 2px rgba(0,0,0,0.6); }
.vsl-sf-top, .vsl-sf-flap-top { top: 0; align-items: flex-start; border-radius: 7px 7px 0 0; background: linear-gradient(180deg, #222938 0%, #191f2b 100%); }
.vsl-sf-bottom, .vsl-sf-flap-bottom { bottom: 0; align-items: flex-end; border-radius: 0 0 7px 7px; background: linear-gradient(180deg, #121720 0%, #1b2230 100%); }
.vsl-sf-flap-top { z-index: 4; transform-origin: 50% 100%; opacity: 0; pointer-events: none; }
.vsl-sf-flap-bottom { z-index: 3; transform-origin: 50% 0%; transform: rotateX(90deg); opacity: 0; pointer-events: none; }
.vsl-sf-digit.is-flipping .vsl-sf-flap-top { opacity: 1; animation: vslSfFlipTop 0.28s ease-in forwards; }
.vsl-sf-digit.is-flipping .vsl-sf-flap-bottom { opacity: 1; animation: vslSfFlipBottom 0.28s ease-out 0.24s forwards; }
.vsl-sf-seam { position: absolute; left: 0; right: 0; top: 50%; height: 2px; margin-top: -1px; background: rgba(0,0,0,0.85); box-shadow: 0 1px 0 rgba(255,255,255,0.08); z-index: 6; pointer-events: none; }
.vsl-sf-hinge { position: absolute; top: 50%; width: 4px; height: 10px; margin-top: -5px; background: linear-gradient(180deg, #64748b, #1e293b); border-radius: 1px; z-index: 7; pointer-events: none; }
.vsl-sf-hinge-l { left: -1px; }
.vsl-sf-hinge-r { right: -1px; }
@keyframes vslSfFlipTop { 0% { transform: rotateX(0deg); filter: brightness(1); } 100% { transform: rotateX(-90deg); filter: brightness(0.45); } }
@keyframes vslSfFlipBottom { 0% { transform: rotateX(90deg); filter: brightness(0.5); } 100% { transform: rotateX(0deg); filter: brightness(1); } }
@media (max-width: 520px) { .vsl-sf-digit { width: 38px; height: 60px; font-size: 1.85rem; } .vsl-sf-half span { height: 60px; line-height: 60px; } .vsl-sf-sep { height: 60px; } }
@media (prefers-reduced-motion: reduce) { .vsl-sf-digit.is-flipping .vsl-sf-flap-top, .vsl-sf-digit.is-flipping .vsl-sf-flap-bottom { animation: none !important; opacity: 0 !important; } }

.vsl-cd-done { font-size: 1rem; font-weight: 700; color: var(--vsl-cd-accent); }
.vsl-cd-foot { display: flex; align-items: center; justify-content: flex-start; gap: 10px; flex-wrap: wrap; }
.vsl-cd-cta { display: inline-flex; align-items: center; gap: 6px; padding: 0.52rem 1rem; border-radius: 9px; background: var(--vsl-cd-accent); color: #0f172a; font-size: 0.82rem; font-weight: 700; text-decoration: none; }
`);
  }

  if (flags.metricCard) {
    parts.push(`
/* Metric Card Block */
.vsl-mc-wrap { margin: 1.75rem 0; }
.vsl-mc-heading { margin: 0 0 0.9rem; font-size: 1.15rem; font-weight: 700; }
.vsl-mc-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 0.9rem; }
.vsl-mc-card { border-radius: 13px; padding: 1.1rem; border: 1px solid rgba(148,163,184,0.26); background: var(--canvas, #fff); display: flex; flex-direction: column; gap: 0.55rem; }
.vsl-mc-theme-bordered .vsl-mc-card { border: 1.5px solid rgba(148,163,184,0.36); box-shadow: 0 2px 8px -4px rgba(15,23,42,0.08); }
.vsl-mc-theme-dark .vsl-mc-card { background: #0f172a; color: #f8fafc; border-color: rgba(148,163,184,0.22); }
.vsl-mc-theme-glass .vsl-mc-card { background: color-mix(in srgb, var(--surface, #fff) 75%, transparent); backdrop-filter: blur(10px); }
.vsl-mc-theme-accent-top .vsl-mc-card { border-top: 3px solid var(--vsl-mc-accent); }
.vsl-mc-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.vsl-mc-lbl { font-size: 0.78rem; font-weight: 600; opacity: 0.75; }
.vsl-mc-ico { width: 28px; height: 28px; border-radius: 7px; background: color-mix(in srgb, var(--vsl-mc-accent) 13%, transparent); color: var(--vsl-mc-accent); display: inline-flex; align-items: center; justify-content: center; }
.vsl-mc-val-row { display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; }
.vsl-mc-val { font-size: 1.65rem; font-weight: 800; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; line-height: 1.1; }
.vsl-mc-num { display: inline-block; font-variant-numeric: tabular-nums; }
.vsl-mc-spark { width: 96px; height: 28px; flex-shrink: 0; }
.vsl-mc-foot { display: flex; align-items: center; gap: 8px; font-size: 0.74rem; flex-wrap: wrap; }
.vsl-mc-delta { font-weight: 700; font-variant-numeric: tabular-nums; padding: 1px 6px; border-radius: 6px; }
.vsl-mc-delta.is-up { background: rgba(22,163,74,0.13); color: #15803d; }
.vsl-mc-delta.is-down { background: rgba(220,38,38,0.13); color: #b91c1c; }
.vsl-mc-delta.is-neutral { background: rgba(100,116,139,0.15); color: inherit; }
.vsl-mc-period { opacity: 0.68; }
.vsl-mc-prog { height: 5px; border-radius: 999px; background: rgba(148,163,184,0.22); overflow: hidden; margin-top: 2px; }
.vsl-mc-prog span { display: block; height: 100%; background: var(--vsl-mc-accent); border-radius: 999px; }
`);
  }

  if (flags.imageCompare) {
    parts.push(`
/* Image Compare Block */
.vsl-ic-wrap { margin: 1.75rem 0; }
.vsl-ic-wrap.is-full-width { width: 100vw; max-width: 100vw; margin-left: calc(50% - 50vw); margin-right: calc(50% - 50vw); }
.vsl-ic-wrap.is-full-width .vsl-ic-stage { border-radius: 0; border-left: none; border-right: none; }
.vsl-ic-stage { position: relative; width: 100%; aspect-ratio: var(--vsl-ic-aspect, 16 / 9); overflow: hidden; border-radius: 14px; border: 1px solid rgba(148,163,184,0.28); user-select: none; touch-action: none; cursor: ew-resize; background: #0f172a; }
.vsl-ic-ori-horizontal .vsl-ic-stage { cursor: ew-resize; }
.vsl-ic-ori-vertical .vsl-ic-stage { cursor: ns-resize; }
.vsl-ic-img, .vsl-ic-after { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none; }
.vsl-ic-before-clip { position: absolute; inset: 0; clip-path: inset(0 calc(100% - var(--vsl-ic-pos, 50%)) 0 0); }
.vsl-ic-ori-vertical .vsl-ic-before-clip { clip-path: inset(0 0 calc(100% - var(--vsl-ic-pos, 50%)) 0); }
.vsl-ic-divider { position: absolute; top: 0; bottom: 0; left: var(--vsl-ic-pos, 50%); width: 2px; background: #ffffff; box-shadow: 0 0 12px rgba(0,0,0,0.45); transform: translateX(-1px); pointer-events: none; }
.vsl-ic-ori-vertical .vsl-ic-divider { left: 0; right: 0; bottom: auto; top: var(--vsl-ic-pos, 50%); width: auto; height: 2px; transform: translateY(-1px); }
.vsl-ic-knob, .vsl-ic-handle-circle-arrows .vsl-ic-knob { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 38px; height: 38px; border-radius: 999px; background: var(--vsl-ic-accent, #2563eb); color: #ffffff; border: 2px solid #ffffff; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 6px 16px rgba(0,0,0,0.35); }
.vsl-ic-ori-vertical .vsl-ic-knob svg { transform: rotate(90deg); }
.vsl-ic-handle-pill .vsl-ic-knob { width: 22px; height: 48px; border-radius: 999px; }
.vsl-ic-handle-minimal-line .vsl-ic-knob { width: 18px; height: 18px; }
.vsl-ic-lbl { position: absolute; top: 12px; padding: 4px 10px; border-radius: 999px; background: rgba(15,23,42,0.72); color: #ffffff; font-size: 0.72rem; font-weight: 600; backdrop-filter: blur(6px); pointer-events: none; }
.vsl-ic-lbl-before { left: 12px; }
.vsl-ic-lbl-after { right: 12px; }
.vsl-ic-cap { margin-top: 0.55rem; font-size: 0.8rem; opacity: 0.72; text-align: center; }
`);
  }

  if (flags.cardStack) {
    parts.push(`
/* Card Stack Block + Mouse-Wheel Post Roller */
.vsl-cs-wrap { margin: 2rem 0; }
.vsl-cs-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 0.9rem; flex-wrap: wrap; }
.vsl-cs-heading { margin: 0; font-size: 1.2rem; font-weight: 700; }
.vsl-cs-hint { font-size: 0.74rem; opacity: 0.68; font-family: ui-monospace, monospace; }
.vsl-cs-stage { position: relative; height: var(--vsl-cs-h, 360px); max-width: 680px; margin: 0 auto; perspective: 1100px; outline: none; }
.vsl-cs-card { position: absolute; inset: 0; border-radius: 16px; border: 1px solid rgba(148,163,184,0.28); background: var(--canvas, #fff); color: var(--ink, #0f172a); overflow: hidden; display: flex; flex-direction: column; box-shadow: 0 22px 44px -22px rgba(15,23,42,0.35); transition: transform 0.36s cubic-bezier(0.22,1,0.36,1), opacity 0.3s ease; will-change: transform, opacity; cursor: grab; }
.vsl-cs-surf-editorial .vsl-cs-card { border-top: 3px solid var(--vsl-cs-accent, #2563eb); }
.vsl-cs-surf-dark .vsl-cs-card { background: #0f172a; color: #f8fafc; border-color: rgba(148,163,184,0.24); }
.vsl-cs-surf-glass .vsl-cs-card { background: color-mix(in srgb, var(--surface, #fff) 86%, transparent); backdrop-filter: blur(14px); }
.vsl-cs-media { position: relative; flex: 0 0 50%; min-height: 155px; width: 100%; overflow: hidden; background: linear-gradient(135deg, #0f172a, #1e293b); }
.vsl-cs-media img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
.vsl-cs-body { flex: 1 1 auto; padding: 1.05rem 1.25rem; display: flex; flex-direction: column; justify-content: center; gap: 0.42rem; min-height: 0; }
.vsl-cs-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 0.74rem; }
.vsl-cs-badge { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; background: color-mix(in srgb, var(--vsl-cs-accent) 14%, transparent); color: var(--vsl-cs-accent); font-weight: 700; }
.vsl-cs-sub { opacity: 0.68; }
.vsl-cs-title { margin: 0; font-size: 1.2rem; font-weight: 800; line-height: 1.25; }
.vsl-cs-title-link { color: inherit; text-decoration: none; transition: color 0.15s ease; }
.vsl-cs-title-link:hover { color: var(--vsl-cs-accent); text-decoration: underline; text-underline-offset: 3px; }
.vsl-cs-excerpt { margin: 0; font-size: 0.85rem; opacity: 0.82; line-height: 1.48; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.vsl-cs-cta { display: inline-flex; align-items: center; gap: 4px; margin-top: 0.25rem; font-size: 0.82rem; font-weight: 700; color: var(--vsl-cs-accent); text-decoration: none; }
.vsl-cs-cta:hover { text-decoration: underline; text-underline-offset: 3px; }
.vsl-cs-controls { display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 1.1rem; }
.vsl-cs-prev, .vsl-cs-next { padding: 0.42rem 0.9rem; border-radius: 8px; border: 1px solid rgba(148,163,184,0.34); background: var(--canvas, #fff); color: var(--ink, #0f172a); font-size: 0.8rem; font-weight: 600; cursor: pointer; }
.vsl-cs-counter { font-family: ui-monospace, monospace; font-size: 0.78rem; font-variant-numeric: tabular-nums; opacity: 0.75; }
`);
  }

  if (flags.videoHero) {
    parts.push(buildVideoHeroStaticCss());
  }

  if (flags.fullscreenMedia) {
    parts.push(buildFullscreenMediaStaticCss());
  }

  if (flags.threeJsScene) {
    parts.push(buildThreeJsSceneStaticCss());
  }

  if (flags.audioReader) {
    parts.push(buildAudioReaderStaticCss());
  }

  if (flags.imgAutoParallax) {
    parts.push(buildImgAutoParallaxStaticCss());
  }

  if (flags.fullWidthMedia) {
    parts.push(`
/* Full Width Edge-to-Edge Picture & Video Blocks */
html, body { overflow-x: clip; }
figure.vsl-full-width-media { width: 100vw; max-width: 100vw; margin-left: calc(50% - 50vw); margin-right: calc(50% - 50vw); padding: 0; border-radius: 0; }
figure.vsl-plyr-wrap.vsl-full-width-media { border-left: 0; border-right: 0; padding: 0; border-radius: 0; }
figure.vsl-full-width-media .vsl-fx-wrap { width: 100%; display: block; border-radius: 0; }
figure.vsl-full-width-media img,
figure.vsl-full-width-media video { width: 100%; max-width: 100%; border-radius: 0; display: block; }
figure.vsl-full-width-media figcaption { max-width: var(--max-w, 1120px); margin: 0.75rem auto 0; padding: 0 1.25rem; text-align: center; }
`);
  }

  if (flags.mainMenu) {
    parts.push(buildMainMenuStaticCss());
  }

  if (flags.animatedGradient) {
    parts.push(buildAnimatedGradientStaticCss());
  }

  if (flags.videoStories) {
    parts.push(buildVideoStoriesStaticCss());
  }

  if (flags.carousel3d) {
    parts.push(buildCarousel3dStaticCss());
  }

  if (flags.kineticText) {
    parts.push(buildKineticTextStaticCss());
  }

  if (flags.p5js) {
    parts.push(buildP5jsStaticCss());
  }

  if (flags.vfxImage) {
    parts.push(buildVfxImageStaticCss());
  }

  if (flags.vinylPlayer) {
    parts.push(buildVinylPlayerStaticCss());
  }

  if (flags.musicAnimator) {
    parts.push(buildMusicAnimatorStaticCss());
  }

  return parts.join('\n');
}

export function buildUiArcStaticJs(flags: UiArcExportFeatureFlags): string {
  const chunks: string[] = [];

  if (flags.megaMenuMorph) {
    chunks.push(`
  // Mega-Menu Morph Runtime
  document.querySelectorAll('[data-vsl-mega-nav="true"]').forEach(function(nav) {
    var stage = nav.querySelector('.vsl-mega-stage');
    if (!stage) return;
    var triggers = nav.querySelectorAll('[data-vsl-mega-trigger]');
    var panes = stage.querySelectorAll('[data-vsl-mega-pane]');
    var closeTimer = null;
    function openPane(id) {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      panes.forEach(function(p) { p.classList.toggle('is-active', p.getAttribute('data-vsl-mega-pane') === id); });
      stage.classList.add('is-open');
      triggers.forEach(function(t) { t.setAttribute('aria-expanded', t.getAttribute('data-vsl-mega-trigger') === id ? 'true' : 'false'); });
    }
    function scheduleClose() {
      closeTimer = setTimeout(function() {
        stage.classList.remove('is-open');
        triggers.forEach(function(t) { t.setAttribute('aria-expanded', 'false'); });
      }, 160);
    }
    triggers.forEach(function(tr) {
      var id = tr.getAttribute('data-vsl-mega-trigger');
      tr.addEventListener('mouseenter', function() { openPane(id); });
      tr.addEventListener('focus', function() { openPane(id); });
      tr.addEventListener('click', function(e) {
        if (tr.getAttribute('href') === '#') { e.preventDefault(); openPane(id); }
      });
    });
    nav.addEventListener('mouseleave', scheduleClose);
    stage.addEventListener('mouseenter', function() { if (closeTimer) clearTimeout(closeTimer); });
    stage.addEventListener('mouseleave', scheduleClose);
  });
`);
  }

  if (flags.splitButton) {
    chunks.push(`
  // Split-Button Runtime (choice linking + optional select-primary + smooth anchor scroll)
  document.querySelectorAll('[data-vsl-split-btn="true"]').forEach(function(wrap) {
    var btn = wrap.querySelector('.vsl-sb-toggle');
    var menu = wrap.querySelector('.vsl-sb-menu');
    var mainLink = wrap.querySelector('.vsl-sb-main');
    var mainLbl = wrap.querySelector('.vsl-sb-main-lbl');
    var selectMode = wrap.getAttribute('data-select-mode') || 'navigate';
    if (!btn || !menu) return;
    function closeMenu() { menu.setAttribute('hidden', ''); btn.setAttribute('aria-expanded', 'false'); }
    function smoothAnchor(a, ev) {
      var h = a.getAttribute('href') || '';
      if (h.charAt(0) === '#' && h.length > 1) {
        var target = document.getElementById(h.slice(1));
        if (target) { ev.preventDefault(); target.scrollIntoView({ behavior: 'smooth', block: 'start' }); history.replaceState(null, '', h); }
      }
    }
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      var open = !menu.hasAttribute('hidden');
      if (open) closeMenu();
      else { menu.removeAttribute('hidden'); btn.setAttribute('aria-expanded', 'true'); }
    });
    if (mainLink) mainLink.addEventListener('click', function(e) { smoothAnchor(mainLink, e); });
    function safeRuntimeUrl(raw) {
      var u = String(raw || '').trim();
      if (!u || /[\\u0000-\\u001F\\u007F]/.test(u) || u.indexOf('//') === 0) return '#';
      if (/^(?:https?:\\/\\/|\\/|#|\\.\\.?\\/|mailto:)/i.test(u)) return u;
      return '#';
    }
    menu.querySelectorAll('.vsl-sb-item').forEach(function(item) {
      item.addEventListener('click', function(e) {
        if (selectMode === 'select-primary' && mainLink) {
          var lbl = item.getAttribute('data-sb-label');
          var url = safeRuntimeUrl(item.getAttribute('data-sb-url') || item.getAttribute('href') || '#');
          var newTab = item.getAttribute('data-sb-newtab') === '1';
          if (mainLbl && lbl) mainLbl.textContent = lbl;
          mainLink.setAttribute('href', url);
          if (newTab) { mainLink.setAttribute('target', '_blank'); mainLink.setAttribute('rel', 'noopener noreferrer'); }
          else { mainLink.removeAttribute('target'); mainLink.removeAttribute('rel'); }
          e.preventDefault();
          closeMenu();
          return;
        }
        smoothAnchor(item, e);
        closeMenu();
      });
    });
    document.addEventListener('click', closeMenu);
  });
`);
  }

  if (flags.floatingButtons) {
    chunks.push(`
  // Floating-Buttons Group Runtime
  document.querySelectorAll('[data-vsl-fab-group="true"]').forEach(function(wrap) {
    var btn = wrap.querySelector('.vsl-fab-trigger');
    if (!btn) return;
    btn.addEventListener('click', function() {
      var open = wrap.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });
`);
  }

  if (flags.expandableCard) {
    chunks.push(`
  // Expandable Card Runtime (Inline + Modal Modes + Direct Link / Anchor Forwarding)
  document.querySelectorAll('[data-vsl-expandable-cards]').forEach(function(wrap) {
    var mode = wrap.getAttribute('data-vsl-expandable-cards') || 'inline';
    function handleAnchorClick(link, ev, afterClose) {
      var h = link.getAttribute('href') || '';
      if (h.charAt(0) === '#' && h.length > 1) {
        var target = document.getElementById(h.slice(1));
        if (target) {
          ev.preventDefault();
          if (afterClose) afterClose();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          history.replaceState(null, '', h);
        } else if (afterClose) {
          afterClose();
        }
      }
    }
    function openCardModal(card, btn) {
      var prev = document.querySelector('.vsl-ec-modal-backdrop');
      if (prev) prev.remove();
      var backdrop = document.createElement('div');
      backdrop.className = 'vsl-ec-modal-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');
      var dialog = document.createElement('div');
      dialog.className = 'vsl-ec-modal-dialog';
      var head = document.createElement('div');
      head.className = 'vsl-ec-modal-head';
      var titleEl = document.createElement('h3');
      titleEl.className = 'vsl-ec-title';
      var srcTitle = card.querySelector('.vsl-ec-title');
      titleEl.textContent = srcTitle ? srcTitle.textContent : 'Details';
      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'vsl-ec-modal-close';
      closeBtn.setAttribute('aria-label', 'Close dialog');
      closeBtn.textContent = '×';
      head.appendChild(titleEl);
      head.appendChild(closeBtn);
      dialog.appendChild(head);
      var srcBody = card.querySelector('.vsl-ec-body');
      function close() {
        backdrop.remove();
        document.removeEventListener('keydown', onKey);
        if (btn) btn.setAttribute('aria-expanded', 'false');
      }
      if (srcBody) {
        var cloned = srcBody.cloneNode(true);
        cloned.removeAttribute('hidden');
        cloned.querySelectorAll('a[href]').forEach(function(a) {
          a.addEventListener('click', function(ev) { handleAnchorClick(a, ev, close); });
        });
        dialog.appendChild(cloned);
      }
      backdrop.appendChild(dialog);
      document.body.appendChild(backdrop);
      if (btn) btn.setAttribute('aria-expanded', 'true');
      function onKey(ev) { if (ev.key === 'Escape') close(); }
      closeBtn.addEventListener('click', close);
      backdrop.addEventListener('click', function(ev) { if (ev.target === backdrop) close(); });
      document.addEventListener('keydown', onKey);
    }
    wrap.querySelectorAll('[data-vsl-ec-item="true"]').forEach(function(card) {
      var btn = card.querySelector('.vsl-ec-btn');
      var body = card.querySelector('.vsl-ec-body');
      card.querySelectorAll('a[href]').forEach(function(a) {
        a.addEventListener('click', function(ev) {
          ev.stopPropagation();
          handleAnchorClick(a, ev, null);
        });
      });
      if (!btn || !body) return;
      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        if (mode === 'modal') {
          openCardModal(card, btn);
          return;
        }
        var expanded = card.classList.toggle('is-expanded');
        btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
        if (expanded) body.removeAttribute('hidden');
        else body.setAttribute('hidden', '');
      });
    });
  });
`);
  }

  if (flags.bubbleAnimation) {
    chunks.push(`
  // Floating Little Bubble Pointer-Tracking Eyes Runtime (pamelys.com/tarifs)
  document.querySelectorAll('[data-vsl-bubbles="true"][data-follow="1"]').forEach(function(wrap) {
    var pupils = wrap.querySelectorAll('.vsl-pam-pupil');
    var glints = wrap.querySelectorAll('.vsl-pam-glint');
    if (!pupils.length) return;
    var svg = wrap.querySelector('.vsl-pam-svg');
    if (!svg) return;
    window.addEventListener('pointermove', function(e) {
      var rect = svg.getBoundingClientRect();
      if (!rect.width) return;
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var ang = Math.atan2(e.clientY - cy, e.clientX - cx);
      var dist = Math.min(2.2, Math.hypot(e.clientX - cx, e.clientY - cy) / 90);
      var ox = Math.cos(ang) * dist;
      var oy = Math.sin(ang) * dist;
      pupils.forEach(function(p) {
        var bx = parseFloat(p.getAttribute('data-cx') || '41');
        var by = parseFloat(p.getAttribute('data-cy') || '47');
        p.setAttribute('cx', (bx + ox).toFixed(2));
        p.setAttribute('cy', (by + oy).toFixed(2));
      });
      glints.forEach(function(g) {
        var bx = parseFloat(g.getAttribute('data-cx') || '42.4');
        var by = parseFloat(g.getAttribute('data-cy') || '45.2');
        g.setAttribute('cx', (bx + ox * 0.8).toFixed(2));
        g.setAttribute('cy', (by + oy * 0.8).toFixed(2));
      });
    }, { passive: true });
  });
  // Floating Pets Optional Click-to-Play Audio Runtime
  document.querySelectorAll('[data-vsl-bubbles="true"][data-click-audio="1"]').forEach(function(wrap) {
    var trigger = wrap.querySelector('[data-vsl-pet-trigger="true"]');
    var audio = wrap.querySelector('[data-vsl-pet-audio="true"]');
    if (!trigger || !audio) return;
    var vol = parseFloat(wrap.getAttribute('data-audio-volume') || '0.85');
    if (isFinite(vol)) {
      try { audio.volume = Math.max(0.05, Math.min(1, vol)); } catch(_e) {}
    }
    var timer = 0;
    trigger.addEventListener('click', function() {
      try {
        audio.currentTime = 0;
        var p = audio.play();
        if (p && typeof p.catch === 'function') p.catch(function(){});
      } catch(_e) {}
      wrap.setAttribute('data-audio-played', String((parseInt(wrap.getAttribute('data-audio-played') || '0', 10) || 0) + 1));
      trigger.classList.add('is-chime');
      if (timer) clearTimeout(timer);
      timer = setTimeout(function() { trigger.classList.remove('is-chime'); }, 280);
    });
  });
`);
  }

  if (flags.lottie) {
    chunks.push(`
  // Lottie / dotLottie Offline + Media Library Canvas Player Runtime
  document.querySelectorAll('[data-vsl-lottie="true"]').forEach(function(el) {
    var canvas = el.querySelector('.vsl-lottie-canvas');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var mode = el.getAttribute('data-mode') || 'preset';
    var preset = el.getAttribute('data-preset') || 'orbit-pulse';
    var src = el.getAttribute('data-src') || '';
    var accent = el.getAttribute('data-accent') || '#38bdf8';
    var speed = parseFloat(el.getAttribute('data-speed') || '1') || 1;
    var loop = el.getAttribute('data-loop') !== '0';
    var boomerang = el.getAttribute('data-boomerang') === '1';
    var playing = el.getAttribute('data-autoplay') !== '0';
    var trigger = el.getAttribute('data-trigger') || 'always';
    if (trigger === 'hover' || trigger === 'click') playing = false;
    var playBtn = el.querySelector('.vsl-lt-play');
    var scrub = el.querySelector('.vsl-lt-scrub');
    var progress = 0;
    var dir = 1;
    var lastTs = performance.now();
    var lottieDoc = null;

    function evalProp(prop, frame, fb) {
      if (!prop) return fb;
      if (typeof prop === 'number' || Array.isArray(prop)) return prop;
      if (!prop.a || !Array.isArray(prop.k)) return prop.k !== undefined ? prop.k : fb;
      var kfs = prop.k;
      if (!kfs.length) return fb;
      if (typeof kfs[0] === 'number') return kfs;
      if (frame <= (kfs[0].t || 0)) return kfs[0].s || fb;
      for (var i = 0; i < kfs.length - 1; i++) {
        var a = kfs[i], b = kfs[i + 1];
        var t0 = Number(a.t || 0), t1 = Number(b.t || (t0 + 1));
        if (frame >= t0 && frame <= t1) {
          var raw = Math.max(0, Math.min(1, (frame - t0) / Math.max(0.0001, t1 - t0)));
          var tt = raw * raw * (3 - 2 * raw);
          var sv = a.s || fb, ev = a.e || b.s || sv;
          if (Array.isArray(sv) && Array.isArray(ev)) return sv.map(function(v, idx){ return v + (((ev[idx] !== undefined ? ev[idx] : v) - v) * tt); });
          if (typeof sv === 'number' && typeof ev === 'number') return sv + (ev - sv) * tt;
          return sv;
        }
      }
      var last = kfs[kfs.length - 1];
      return last.s || last.e || fb;
    }

    function lCol(arr) {
      if (!Array.isArray(arr) || arr.length < 3) return accent;
      var mult = Math.max(arr[0], arr[1], arr[2]) <= 1.01 ? 255 : 1;
      return 'rgb(' + Math.round(arr[0] * mult) + ',' + Math.round(arr[1] * mult) + ',' + Math.round(arr[2] * mult) + ')';
    }

    function drawShapes(items, frame) {
      if (!Array.isArray(items)) return;
      var fill = null, fillOp = 1, stroke = null, strokeOp = 1, sw = 2, tr = null, shapes = [];
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (!it || it.hd) continue;
        if (it.ty === 'tr') tr = it;
        else if (it.ty === 'fl') { fill = lCol(evalProp(it.c, frame, null)); var fo = evalProp(it.o, frame, 100); fillOp = (Array.isArray(fo) ? fo[0] : fo) / 100; }
        else if (it.ty === 'st') { stroke = lCol(evalProp(it.c, frame, null)); var so = evalProp(it.o, frame, 100); strokeOp = (Array.isArray(so) ? so[0] : so) / 100; var wv = evalProp(it.w, frame, 2); sw = Math.max(0.5, Number(Array.isArray(wv) ? wv[0] : wv) || 2); }
        else shapes.push(it);
      }
      ctx.save();
      if (tr) {
        var p = evalProp(tr.p, frame, [0, 0]), a = evalProp(tr.a, frame, [0, 0]), s = evalProp(tr.s, frame, [100, 100]);
        var r = evalProp(tr.r, frame, 0), o = evalProp(tr.o, frame, 100);
        ctx.globalAlpha *= Math.max(0, Math.min(1, (Number(Array.isArray(o) ? o[0] : o) || 100) / 100));
        ctx.translate(Number(p[0]) || 0, Number(p[1]) || 0);
        ctx.rotate(((Number(Array.isArray(r) ? r[0] : r) || 0) * Math.PI) / 180);
        ctx.scale((Number(s[0]) || 100) / 100, (Number(s[1]) || 100) / 100);
        ctx.translate(-(Number(a[0]) || 0), -(Number(a[1]) || 0));
      }
      for (var j = 0; j < shapes.length; j++) {
        var sh = shapes[j];
        if (sh.ty === 'gr') { drawShapes(sh.it || [], frame); continue; }
        ctx.beginPath();
        if (sh.ty === 'el') {
          var ep = evalProp(sh.p, frame, [0, 0]), es = evalProp(sh.s, frame, [40, 40]);
          ctx.ellipse(Number(ep[0]) || 0, Number(ep[1]) || 0, Math.abs(Number(es[0]) || 0) / 2, Math.abs(Number(es[1]) || 0) / 2, 0, 0, Math.PI * 2);
        } else if (sh.ty === 'rc') {
          var rp = evalProp(sh.p, frame, [0, 0]), rs = evalProp(sh.s, frame, [40, 40]);
          ctx.rect((Number(rp[0]) || 0) - (Number(rs[0]) || 0) / 2, (Number(rp[1]) || 0) - (Number(rs[1]) || 0) / 2, Number(rs[0]) || 0, Number(rs[1]) || 0);
        } else if (sh.ty === 'sh') {
          var pathObj = evalProp(sh.ks, frame, null);
          var vs = pathObj && pathObj.v;
          if (Array.isArray(vs) && vs.length) {
            var ins = pathObj.i || [], outs = pathObj.o || [];
            ctx.moveTo(vs[0][0], vs[0][1]);
            for (var v = 1; v < vs.length; v++) {
              var pr = vs[v - 1], cu = vs[v], op = outs[v - 1] || [0, 0], ip = ins[v] || [0, 0];
              ctx.bezierCurveTo(pr[0] + op[0], pr[1] + op[1], cu[0] + ip[0], cu[1] + ip[1], cu[0], cu[1]);
            }
            if (pathObj.c) {
              var la = vs[vs.length - 1], fi = vs[0], lo = outs[vs.length - 1] || [0, 0], fi2 = ins[0] || [0, 0];
              ctx.bezierCurveTo(la[0] + lo[0], la[1] + lo[1], fi[0] + fi2[0], fi[1] + fi2[1], fi[0], fi[1]);
              ctx.closePath();
            }
          }
        }
        if (fill) { ctx.save(); ctx.globalAlpha *= fillOp; ctx.fillStyle = fill; ctx.fill(); ctx.restore(); }
        if (stroke) { ctx.save(); ctx.globalAlpha *= strokeOp; ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore(); }
      }
      ctx.restore();
    }

    function drawLottieDoc(doc, t) {
      var dw = Number(doc.w) || 240, dh = Number(doc.h) || 240;
      var ip = Number(doc.ip || 0), op = Number(doc.op || 60);
      var frame = ip + Math.max(0, Math.min(1, t)) * Math.max(1, op - ip);
      var cw = canvas.width, ch = canvas.height;
      ctx.clearRect(0, 0, cw, ch);
      var sc = Math.min(cw / dw, ch / dh);
      ctx.save();
      ctx.translate((cw - dw * sc) / 2, (ch - dh * sc) / 2);
      ctx.scale(sc, sc);
      for (var i = doc.layers.length - 1; i >= 0; i--) {
        var lay = doc.layers[i];
        if (!lay || lay.hd) continue;
        if (frame < Number(lay.ip || ip) || frame > Number(lay.op || op)) continue;
        ctx.save();
        var ks = lay.ks || {};
        var p = evalProp(ks.p, frame, [0, 0]), a = evalProp(ks.a, frame, [0, 0]), s = evalProp(ks.s, frame, [100, 100]);
        var r = evalProp(ks.r, frame, 0), o = evalProp(ks.o, frame, 100);
        ctx.globalAlpha *= Math.max(0, Math.min(1, (Number(Array.isArray(o) ? o[0] : o) || 100) / 100));
        ctx.translate(Number(p[0]) || 0, Number(p[1]) || 0);
        ctx.rotate(((Number(Array.isArray(r) ? r[0] : r) || 0) * Math.PI) / 180);
        ctx.scale((Number(s[0]) || 100) / 100, (Number(s[1]) || 100) / 100);
        ctx.translate(-(Number(a[0]) || 0), -(Number(a[1]) || 0));
        if (lay.ty === 1 && lay.sc && /^#?[a-zA-Z0-9(),.%\\s-]{1,40}$/.test(String(lay.sc))) { ctx.fillStyle = String(lay.sc); ctx.fillRect(0, 0, Number(lay.sw) || dw, Number(lay.sh) || dh); }
        else if (lay.ty === 4 && Array.isArray(lay.shapes)) drawShapes(lay.shapes, frame);
        ctx.restore();
      }
      ctx.restore();
    }

    function isSafeLottieFetchUrl(u) {
      var t = String(u || '').trim();
      if (!t || /[\\u0000-\\u001F\\u007F]/.test(t) || t.indexOf('//') === 0) return false;
      return /^(?:https?:\\/\\/|\\/|\\.\\.?\\/|(?:assets|media)\\/)/i.test(t);
    }

    // Load inline JSON or fetch Media Library / URL Lottie file (strict URL + 2 MB size cap)
    var MAX_LOTTIE_BYTES = 2 * 1024 * 1024;
    var inlineNode = el.querySelector('.vsl-lottie-json');
    if (inlineNode && inlineNode.textContent) {
      try {
        var parsedInline = JSON.parse(inlineNode.textContent);
        if (parsedInline && Array.isArray(parsedInline.layers)) lottieDoc = parsedInline;
      } catch (_e) {}
    } else if ((mode === 'media' || mode === 'url') && isSafeLottieFetchUrl(src) && window.fetch) {
      fetch(src).then(function(r) {
        if (!r.ok) return null;
        var cl = parseInt(r.headers.get('content-length') || '0', 10);
        if (cl > MAX_LOTTIE_BYTES) return null;
        return r.arrayBuffer();
      }).then(function(buf) {
        if (!buf || buf.byteLength > MAX_LOTTIE_BYTES) return;
        var bytes = new Uint8Array(buf);
        if (bytes[0] === 0x7b || bytes[0] === 0x20 || bytes[0] === 0x0a || bytes[0] === 0xef) {
          try {
            var p = JSON.parse(new TextDecoder('utf-8').decode(bytes).replace(/^\uFEFF/, ''));
            if (p && Array.isArray(p.layers)) lottieDoc = p;
          } catch (_e) {}
        } else if (bytes.length > 30 && bytes[0] === 0x50 && bytes[1] === 0x4b) {
          var dv = new DataView(buf), off = 0, entryGuard = 0;
          while (off + 30 < bytes.length && dv.getUint32(off, true) === 0x04034b50 && entryGuard++ < 64) {
            var comp = dv.getUint16(off + 8, true), cSz = dv.getUint32(off + 18, true), uSz = dv.getUint32(off + 22, true);
            var nLen = dv.getUint16(off + 26, true), eLen = dv.getUint16(off + 28, true);
            var nm = new TextDecoder('utf-8').decode(bytes.subarray(off + 30, off + 30 + nLen));
            var ds = off + 30 + nLen + eLen, de = ds + cSz;
            if (de > bytes.length || cSz === 0 || uSz > MAX_LOTTIE_BYTES) break;
            if (/\.json$/i.test(nm) && !/manifest\.json$/i.test(nm)) {
              var sl = bytes.subarray(ds, de);
              if (comp === 0) {
                try { var pj = JSON.parse(new TextDecoder('utf-8').decode(sl)); if (pj && Array.isArray(pj.layers)) { lottieDoc = pj; break; } } catch (_e) {}
              } else if (comp === 8 && typeof DecompressionStream !== 'undefined') {
                var inf = new DecompressionStream('deflate-raw');
                var wtr = inf.writable.getWriter(); wtr.write(sl); wtr.close();
                new Response(inf.readable).text().then(function(txt){
                  if (txt.length > MAX_LOTTIE_BYTES) return;
                  try { var pj2 = JSON.parse(txt); if (pj2 && Array.isArray(pj2.layers)) lottieDoc = pj2; } catch(_e){}
                });
                break;
              }
            }
            off = de;
          }
        }
      }).catch(function(){});
    }

    function drawFrame(t) {
      if (lottieDoc) { drawLottieDoc(lottieDoc, t); return; }
      var w = canvas.width, h = canvas.height, cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.34;
      ctx.clearRect(0, 0, w, h);
      var a = t * Math.PI * 2;
      ctx.save();
      if (preset === 'wave-bars') {
        var bars = 9, bw = (w * 0.62) / bars;
        for (var i = 0; i < bars; i++) {
          var bh = (0.25 + 0.65 * Math.abs(Math.sin(a + i * 0.55))) * h * 0.6;
          ctx.fillStyle = accent;
          ctx.globalAlpha = 0.45 + 0.55 * (i / bars);
          ctx.fillRect(w * 0.19 + i * bw + 4, cy - bh / 2, bw - 8, bh);
        }
      } else if (preset === 'success-check') {
        ctx.strokeStyle = accent; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.min(1, t * 1.4) * Math.PI * 2); ctx.stroke();
        if (t > 0.35) {
          var p = Math.min(1, (t - 0.35) / 0.5);
          ctx.beginPath(); ctx.moveTo(cx - r * 0.4, cy);
          ctx.lineTo(cx - r * 0.08, cy + r * 0.32 * p);
          if (p > 0.45) ctx.lineTo(cx + r * 0.44 * p, cy - r * 0.28 * p);
          ctx.stroke();
        }
      } else if (preset === 'signal-radar') {
        for (var k = 1; k <= 3; k++) {
          ctx.strokeStyle = accent; ctx.globalAlpha = 0.22; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(cx, cy, (r * k) / 3, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.globalAlpha = 0.85; ctx.strokeStyle = accent; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.stroke();
        ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(cx + Math.cos(a - 0.4) * r * 0.65, cy + Math.sin(a - 0.4) * r * 0.65, 8, 0, Math.PI * 2); ctx.fill();
      } else if (preset === 'morph-cube') {
        ctx.translate(cx, cy); ctx.rotate(a * 0.5);
        var s = r * (0.75 + 0.18 * Math.sin(a * 2));
        ctx.strokeStyle = accent; ctx.lineWidth = 5;
        ctx.strokeRect(-s, -s, s * 2, s * 2);
        ctx.rotate(Math.PI / 4); ctx.globalAlpha = 0.55;
        ctx.strokeRect(-s * 0.72, -s * 0.72, s * 1.44, s * 1.44);
      } else if (preset === 'spark-loader') {
        for (var j = 0; j < 8; j++) {
          var ang = a + (j * Math.PI) / 4;
          var rad = r * (0.55 + 0.3 * Math.sin(a * 2 + j));
          ctx.fillStyle = accent; ctx.globalAlpha = 0.3 + 0.7 * (j / 8);
          ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, 8, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        ctx.strokeStyle = accent; ctx.globalAlpha = 0.28; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1; ctx.fillStyle = accent;
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 11, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + Math.cos(-a * 1.5) * r * 0.62, cy + Math.sin(-a * 1.5) * r * 0.62, 7, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.35 + 0.35 * Math.sin(a * 2);
        ctx.beginPath(); ctx.arc(cx, cy, 18 + 8 * Math.sin(a * 2), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    function tick(now) {
      var dt = (now - lastTs) / 1000;
      lastTs = now;
      if (playing) {
        progress += dt * 0.35 * speed * dir;
        if (progress >= 1) {
          if (boomerang) { progress = 1; dir = -1; }
          else if (loop) { progress = progress % 1; }
          else { progress = 1; playing = false; if (playBtn) playBtn.textContent = 'Play'; }
        } else if (progress <= 0) {
          if (boomerang) { progress = 0; dir = 1; if (!loop) { playing = false; if (playBtn) playBtn.textContent = 'Play'; } }
          else progress = 0;
        }
        if (scrub) scrub.value = String(Math.round(progress * 100));
      }
      drawFrame(progress);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    if (playBtn) playBtn.addEventListener('click', function() { playing = !playing; playBtn.textContent = playing ? 'Pause' : 'Play'; });
    if (scrub) scrub.addEventListener('input', function() { progress = Number(scrub.value) / 100; drawFrame(progress); });
    if (trigger === 'hover') {
      el.addEventListener('mouseenter', function() { playing = true; });
      el.addEventListener('mouseleave', function() { playing = false; });
    }
    if (trigger === 'click') {
      canvas.addEventListener('click', function() { playing = !playing; if (playBtn) playBtn.textContent = playing ? 'Pause' : 'Play'; });
    }
    if (trigger === 'scroll' && 'IntersectionObserver' in window) {
      playing = false;
      var lIo = new IntersectionObserver(function(entries) {
        playing = Boolean(entries[0] && entries[0].isIntersecting);
      }, { threshold: 0.15 });
      lIo.observe(el);
    }
  });
`);
  }

  if (flags.announcementBar) {
    chunks.push(`
  // Announcement Bar Runtime (rotation + smooth #anchor CTA forwarding)
  document.querySelectorAll('[data-vsl-announcement="true"]').forEach(function(bar) {
    var closeBtn = bar.querySelector('.vsl-ab-close');
    if (closeBtn) closeBtn.addEventListener('click', function() { bar.remove(); });
    var cta = bar.querySelector('.vsl-ab-cta');
    if (cta) {
      cta.addEventListener('click', function(ev) {
        var h = cta.getAttribute('href') || '';
        if (h.charAt(0) === '#' && h.length > 1) {
          var target = document.getElementById(h.slice(1));
          if (target) { ev.preventDefault(); target.scrollIntoView({ behavior: 'smooth', block: 'start' }); history.replaceState(null, '', h); }
        }
      });
    }
    var msgs = bar.querySelectorAll('.vsl-ab-msg');
    var sec = parseInt(bar.getAttribute('data-rotate-sec') || '0', 10);
    if (msgs.length > 1 && sec > 0) {
      var idx = 0;
      setInterval(function() {
        msgs[idx].classList.remove('is-active');
        idx = (idx + 1) % msgs.length;
        msgs[idx].classList.add('is-active');
      }, sec * 1000);
    }
  });
`);
  }

  if (flags.countdown) {
    chunks.push(`
  // Countdown Runtime (Airport Split-Flap 3D mechanical animation + ring/minimal modes)
  document.querySelectorAll('[data-vsl-countdown="true"]').forEach(function(wrap) {
    var targetMs = Date.parse(wrap.getAttribute('data-target') || '');
    if (!Number.isFinite(targetMs)) return;
    var style = wrap.getAttribute('data-cd-style') || 'flip-cards';
    var doneEl = wrap.querySelector('.vsl-cd-done');
    var grid = wrap.querySelector('.vsl-cd-grid');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function createSfDigit(ch, idx) {
      var d = document.createElement('span');
      d.className = 'vsl-sf-digit';
      d.setAttribute('data-sf-idx', String(idx));
      d.setAttribute('data-sf-val', ch);
      ['vsl-sf-half vsl-sf-top', 'vsl-sf-half vsl-sf-bottom', 'vsl-sf-half vsl-sf-flap-top', 'vsl-sf-half vsl-sf-flap-bottom'].forEach(function(cls) {
        var h = document.createElement('span');
        h.className = cls;
        var s = document.createElement('span');
        s.textContent = ch;
        h.appendChild(s);
        d.appendChild(h);
      });
      var seam = document.createElement('span'); seam.className = 'vsl-sf-seam'; d.appendChild(seam);
      var hl = document.createElement('span'); hl.className = 'vsl-sf-hinge vsl-sf-hinge-l'; d.appendChild(hl);
      var hr = document.createElement('span'); hr.className = 'vsl-sf-hinge vsl-sf-hinge-r'; d.appendChild(hr);
      return d;
    }

    function flipDigit(tile, nextCh) {
      var prevCh = tile.getAttribute('data-sf-val');
      if (prevCh === nextCh) return;
      tile.setAttribute('data-sf-val', nextCh);
      var topS = tile.querySelector('.vsl-sf-top span');
      var botS = tile.querySelector('.vsl-sf-bottom span');
      var fTopS = tile.querySelector('.vsl-sf-flap-top span');
      var fBotS = tile.querySelector('.vsl-sf-flap-bottom span');
      if (reduce || !prevCh) {
        if (topS) topS.textContent = nextCh;
        if (botS) botS.textContent = nextCh;
        if (fTopS) fTopS.textContent = nextCh;
        if (fBotS) fBotS.textContent = nextCh;
        return;
      }
      if (fTopS) fTopS.textContent = prevCh;
      if (botS) botS.textContent = prevCh;
      if (topS) topS.textContent = nextCh;
      if (fBotS) fBotS.textContent = nextCh;
      tile.classList.remove('is-flipping');
      void tile.offsetWidth;
      tile.classList.add('is-flipping');
      setTimeout(function() {
        if (botS) botS.textContent = nextCh;
        tile.classList.remove('is-flipping');
      }, 540);
    }

    function update() {
      var diff = Math.max(0, targetMs - Date.now());
      if (diff <= 0) {
        if (doneEl) doneEl.removeAttribute('hidden');
        if (grid) grid.style.opacity = '0.45';
      }
      var days = Math.floor(diff / 86400000);
      var hours = Math.floor((diff % 86400000) / 3600000);
      var mins = Math.floor((diff % 3600000) / 60000);
      var secs = Math.floor((diff % 60000) / 1000);
      var map = { days: [days, 365], hours: [hours, 24], minutes: [mins, 60], seconds: [secs, 60] };
      wrap.querySelectorAll('.vsl-cd-unit').forEach(function(u) {
        var key = u.getAttribute('data-unit');
        var pair = map[key];
        if (!pair) return;
        var str = String(pair[0]).padStart(2, '0');
        if (style === 'flip-cards') {
          var grp = u.querySelector('[data-sf-group]');
          if (grp) {
            var chars = str.split('');
            while (grp.children.length < chars.length) grp.appendChild(createSfDigit('0', grp.children.length));
            while (grp.children.length > chars.length) grp.removeChild(grp.lastChild);
            for (var i = 0; i < chars.length; i++) flipDigit(grp.children[i], chars[i]);
          }
          return;
        }
        var valEl = u.querySelector('.vsl-cd-val');
        if (valEl) valEl.textContent = str;
        var arc = u.querySelector('.vsl-cd-arc');
        if (arc) {
          var frac = Math.min(1, pair[0] / pair[1]);
          arc.style.strokeDashoffset = String((213.6 * (1 - frac)).toFixed(1));
        }
      });
    }
    update();
    setInterval(update, 1000);
  });
`);
  }

  if (flags.metricCard) {
    chunks.push(`
  // Metric Card Animated Count-Up Runtime
  document.querySelectorAll('[data-vsl-metric-cards="true"]').forEach(function(wrap) {
    var nums = wrap.querySelectorAll('[data-vsl-countup="1"]');
    if (!nums.length) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    function animateNode(el) {
      if (el.getAttribute('data-vsl-counted') === '1') return;
      el.setAttribute('data-vsl-counted', '1');
      var raw = el.getAttribute('data-raw') || el.textContent || '';
      var m = raw.match(/^([^0-9.-]*)(-?[0-9][0-9,]*(?:\\.[0-9]+)?)(.*)$/);
      if (!m) return;
      var prefix = m[1] || '';
      var numStr = m[2] || '';
      var suffix = m[3] || '';
      var target = parseFloat(numStr.replace(/,/g, ''));
      if (!Number.isFinite(target)) return;
      var decimals = numStr.indexOf('.') >= 0 ? numStr.split('.')[1].length : 0;
      var useComma = numStr.indexOf(',') >= 0;
      var start = performance.now();
      var dur = 900;
      function frame(now) {
        var t = Math.min(1, (now - start) / dur);
        var eased = 1 - Math.pow(1 - t, 3);
        var val = target * eased;
        var formatted = decimals > 0 ? val.toFixed(decimals) : String(Math.round(val));
        if (useComma) {
          var parts = formatted.split('.');
          parts[0] = parts[0].replace(/\\B(?=(\\d{3})+(?!\\d))/g, ',');
          formatted = parts.join('.');
        }
        el.textContent = prefix + formatted + suffix;
        if (t < 1) requestAnimationFrame(frame);
        else el.textContent = raw;
      }
      requestAnimationFrame(frame);
    }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
          if (entry.isIntersecting) {
            animateNode(entry.target);
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.2 });
      nums.forEach(function(n) { io.observe(n); });
    } else {
      nums.forEach(animateNode);
    }
  });
`);
  }

  if (flags.imageCompare) {
    chunks.push(`
  // Image Compare Slider Runtime
  document.querySelectorAll('[data-vsl-image-compare="true"]').forEach(function(wrap) {
    var stage = wrap.querySelector('.vsl-ic-stage');
    if (!stage) return;
    var orientation = wrap.getAttribute('data-orientation') || 'horizontal';
    var interaction = wrap.getAttribute('data-interaction') || 'drag';
    var pos = parseFloat(wrap.getAttribute('data-pos') || '50') || 50;
    var dragging = false;
    function setPos(next) {
      pos = Math.max(2, Math.min(98, next));
      wrap.style.setProperty('--vsl-ic-pos', pos.toFixed(2) + '%');
      stage.setAttribute('aria-valuenow', String(Math.round(pos)));
    }
    function updateFromClient(clientX, clientY) {
      var rect = stage.getBoundingClientRect();
      var pct = orientation === 'vertical'
        ? ((clientY - rect.top) / rect.height) * 100
        : ((clientX - rect.left) / rect.width) * 100;
      setPos(pct);
    }
    stage.addEventListener('pointerdown', function(e) { dragging = true; stage.setPointerCapture(e.pointerId); updateFromClient(e.clientX, e.clientY); });
    stage.addEventListener('pointermove', function(e) { if (dragging || interaction === 'hover') updateFromClient(e.clientX, e.clientY); });
    stage.addEventListener('pointerup', function() { dragging = false; });
    stage.addEventListener('keydown', function(e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); setPos(pos - 4); }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); setPos(pos + 4); }
    });
  });
`);
  }

  if (flags.cardStack) {
    chunks.push(`
  // Card Stack + Mouse Wheel Post Roller Runtime
  document.querySelectorAll('[data-vsl-card-stack="true"]').forEach(function(wrap) {
    var stage = wrap.querySelector('.vsl-cs-stage');
    var cards = Array.prototype.slice.call(wrap.querySelectorAll('.vsl-cs-card'));
    if (!stage || cards.length === 0) return;
    var wheelOn = wrap.getAttribute('data-wheel') !== '0';
    var dragOn = wrap.getAttribute('data-drag') !== '0';
    var depth = Math.max(2, parseInt(wrap.getAttribute('data-depth') || '4', 10));
    var autoMs = parseInt(wrap.getAttribute('data-autoplay') || '0', 10);
    var counter = wrap.querySelector('.vsl-cs-counter');
    var active = 0;
    var wheelLock = 0;

    function layout() {
      var total = cards.length;
      cards.forEach(function(card, idx) {
        var offset = (idx - active + total) % total;
        if (offset < depth) {
          var y = offset * 14;
          var scale = 1 - offset * 0.045;
          var rot = offset === 0 ? 0 : (offset % 2 === 0 ? 1.1 : -1.1);
          card.style.zIndex = String(total - offset);
          card.style.opacity = String(Math.max(0.25, 1 - offset * 0.18));
          card.style.transform = 'translateY(' + y + 'px) scale(' + scale.toFixed(3) + ') rotate(' + rot + 'deg)';
          card.style.pointerEvents = offset === 0 ? 'auto' : 'none';
        } else {
          card.style.zIndex = '0';
          card.style.opacity = '0';
          card.style.transform = 'translateY(36px) scale(0.84)';
          card.style.pointerEvents = 'none';
        }
      });
      if (counter) counter.textContent = (active + 1) + ' / ' + total;
    }

    function step(delta) {
      active = (active + delta + cards.length) % cards.length;
      layout();
    }

    var prevBtn = wrap.querySelector('.vsl-cs-prev');
    var nextBtn = wrap.querySelector('.vsl-cs-next');
    if (prevBtn) prevBtn.addEventListener('click', function() { step(-1); });
    if (nextBtn) nextBtn.addEventListener('click', function() { step(1); });

    if (wheelOn) {
      stage.addEventListener('wheel', function(e) {
        if (Math.abs(e.deltaY) < 6 && Math.abs(e.deltaX) < 6) return;
        e.preventDefault();
        var now = Date.now();
        if (now - wheelLock < 240) return;
        wheelLock = now;
        step((e.deltaY || e.deltaX) > 0 ? 1 : -1);
      }, { passive: false });
    }

    if (dragOn) {
      var startX = 0, down = false;
      stage.addEventListener('pointerdown', function(e) {
        if (e.target && e.target.closest && e.target.closest('a,button')) return;
        down = true; startX = e.clientX;
      });
      stage.addEventListener('pointerup', function(e) {
        if (!down) return;
        down = false;
        var dx = e.clientX - startX;
        if (Math.abs(dx) > 42) step(dx < 0 ? 1 : -1);
      });
    }

    stage.addEventListener('keydown', function(e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); step(-1); }
    });

    if (autoMs > 0) setInterval(function() { step(1); }, autoMs);
    layout();
  });
`);
  }

  if (flags.videoHero) {
    chunks.push(buildVideoHeroStaticJs());
  }

  if (flags.fullscreenMedia) {
    chunks.push(buildFullscreenMediaStaticJs());
  }

  if (flags.imgAutoParallax) {
    chunks.push(buildImgAutoParallaxStaticJs());
  }

  if (flags.mainMenu) {
    chunks.push(buildMainMenuStaticJs());
  }

  if (flags.videoStories) {
    chunks.push(buildVideoStoriesStaticJs());
  }

  if (flags.carousel3d) {
    chunks.push(buildCarousel3dStaticJs());
  }

  if (flags.kineticText) {
    chunks.push(buildKineticTextStaticJs());
  }

  if (flags.p5js) {
    chunks.push(buildP5jsStaticJs());
  }

  if (flags.audioReader) {
    chunks.push(buildAudioReaderFallbackStaticJs());
  }

  if (flags.vfxImage) {
    chunks.push(buildVfxImageStaticJs());
  }

  if (flags.vinylPlayer) {
    chunks.push(buildVinylPlayerStaticJs());
  }

  return chunks.join('\n');
}
