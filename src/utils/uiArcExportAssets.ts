import type { ThemeSwitchAnimation } from '../types/cms';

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
  megaMenuMorph: boolean;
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
.vsl-sb-align-center { justify-content: center; }
.vsl-sb-align-right { justify-content: flex-end; }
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
.vsl-sb-item { display: flex; align-items: flex-start; gap: 10px; padding: 9px 10px; border-radius: 8px; text-decoration: none; color: inherit; }
.vsl-sb-item:hover { background: color-mix(in srgb, var(--vsl-sb-accent) 11%, transparent); }
.vsl-sb-item-ico { margin-top: 2px; color: var(--vsl-sb-accent); flex-shrink: 0; }
.vsl-sb-item-body { display: flex; flex-direction: column; }
.vsl-sb-item-title { font-size: 0.84rem; font-weight: 600; }
.vsl-sb-item-desc { font-size: 0.72rem; opacity: 0.7; }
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
.vsl-ec-sub { font-size: 0.76rem; opacity: 0.7; }
.vsl-ec-btn { width: 32px; height: 32px; border-radius: 999px; border: 1px solid rgba(148,163,184,0.35); background: transparent; color: inherit; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; transition: transform 0.2s ease, background-color 0.2s ease; }
.vsl-ec-card.is-expanded .vsl-ec-plus-v { opacity: 0; }
.vsl-ec-summary { font-size: 0.86rem; opacity: 0.85; margin: 0.75rem 0 0; line-height: 1.5; }
.vsl-ec-body { margin-top: 0.85rem; padding-top: 0.85rem; border-top: 1px solid rgba(148,163,184,0.22); font-size: 0.85rem; line-height: 1.6; }
.vsl-ec-cta { display: inline-flex; align-items: center; gap: 4px; margin-top: 0.75rem; font-size: 0.8rem; font-weight: 600; color: var(--vsl-ec-accent); text-decoration: none; }
`);
  }

  if (flags.bubbleAnimation) {
    parts.push(`
/* Floating Bubble Animation Block (pamelys.com/tarifs style) */
.vsl-bub-wrap { position: relative; overflow: hidden; border-radius: 18px; padding: 2.4rem 1.75rem; background: var(--vsl-bub-bg, #0f172a); color: var(--vsl-bub-fg, #f8fafc); margin: 2rem 0; }
.vsl-bub-field { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.vsl-bub-orb { position: absolute; border-radius: 9999px; background: radial-gradient(circle at 30% 30%, rgba(255,255,255,0.75), var(--vsl-bub-col) 58%, transparent 100%); opacity: var(--vsl-bub-op, 0.42); filter: blur(var(--vsl-bub-blur, 2px)); box-shadow: inset 0 0 12px rgba(255,255,255,0.35); animation: vslBubbleFloat var(--vsl-bub-dur, 12s) ease-in-out var(--vsl-bub-del, 0s) infinite alternate; transition: transform 0.35s ease-out; }
@keyframes vslBubbleFloat { 0% { transform: translate3d(0, 0, 0) scale(1); } 50% { transform: translate3d(18px, -24px, 0) scale(1.09); } 100% { transform: translate3d(-16px, 16px, 0) scale(0.94); } }
.vsl-bub-content { position: relative; z-index: 2; }
.vsl-bub-header { text-align: center; max-width: 620px; margin: 0 auto 1.75rem; }
.vsl-bub-header h3 { margin: 0 0 0.5rem; font-size: 1.65rem; font-weight: 800; letter-spacing: -0.02em; }
.vsl-bub-header p { margin: 0; font-size: 0.92rem; opacity: 0.84; line-height: 1.55; }
.vsl-bub-plans { display: grid; grid-template-columns: repeat(auto-fit, minmax(225px, 1fr)); gap: 1rem; }
.vsl-bub-plan { background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16); backdrop-filter: blur(12px); border-radius: 14px; padding: 1.25rem; display: flex; flex-direction: column; gap: 0.65rem; }
.vsl-bub-plan.is-featured { background: rgba(255,255,255,0.14); border-color: rgba(56,189,248,0.65); transform: translateY(-4px); }
.vsl-bub-plan-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.vsl-bub-plan-ico { width: 32px; height: 32px; border-radius: 8px; background: rgba(255,255,255,0.14); display: inline-flex; align-items: center; justify-content: center; }
.vsl-bub-badge { font-size: 0.68rem; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: #38bdf8; color: #0f172a; }
.vsl-bub-plan-name { margin: 0; font-size: 1.05rem; font-weight: 700; }
.vsl-bub-price { display: flex; align-items: baseline; gap: 4px; font-variant-numeric: tabular-nums; }
.vsl-bub-amt { font-size: 1.85rem; font-weight: 800; }
.vsl-bub-cad { font-size: 0.78rem; opacity: 0.72; }
.vsl-bub-desc { margin: 0; font-size: 0.8rem; opacity: 0.82; line-height: 1.45; }
.vsl-bub-feats { list-style: none; padding: 0; margin: 0.3rem 0 auto; display: flex; flex-direction: column; gap: 6px; font-size: 0.8rem; }
.vsl-bub-feats li { display: flex; align-items: flex-start; gap: 6px; opacity: 0.92; }
.vsl-bub-cta { display: inline-flex; align-items: center; justify-content: center; padding: 0.58rem 0.95rem; border-radius: 9px; background: #ffffff; color: #0f172a; font-weight: 700; font-size: 0.82rem; text-decoration: none; margin-top: 0.5rem; }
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
/* Countdown Block */
.vsl-cd-wrap { border-radius: 16px; padding: 1.6rem 1.4rem; background: var(--vsl-cd-bg, #0f172a); color: var(--vsl-cd-fg, #f8fafc); margin: 1.75rem 0; display: flex; flex-direction: column; gap: 1.1rem; }
.vsl-cd-head { display: flex; align-items: flex-start; gap: 10px; }
.vsl-cd-ico { width: 34px; height: 34px; border-radius: 9px; background: color-mix(in srgb, var(--vsl-cd-accent) 22%, transparent); color: var(--vsl-cd-accent); display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
.vsl-cd-head h3 { margin: 0; font-size: 1.2rem; font-weight: 700; }
.vsl-cd-head p { margin: 3px 0 0; font-size: 0.84rem; opacity: 0.78; }
.vsl-cd-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(84px, 1fr)); gap: 0.75rem; }
.vsl-cd-unit { position: relative; border-radius: 12px; padding: 0.9rem 0.6rem; text-align: center; background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.12); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; }
.vsl-cd-style-minimal-digits .vsl-cd-unit { background: transparent; border-color: rgba(255,255,255,0.15); }
.vsl-cd-style-glass-deck .vsl-cd-unit { background: rgba(255,255,255,0.11); backdrop-filter: blur(12px); }
.vsl-cd-val { font-size: 1.85rem; font-weight: 800; font-family: ui-monospace, monospace; font-variant-numeric: tabular-nums; line-height: 1.1; }
.vsl-cd-lbl { font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.08em; opacity: 0.7; }
.vsl-cd-ring { min-height: 112px; }
.vsl-cd-svg { position: absolute; inset: 8px; width: calc(100% - 16px); height: calc(100% - 16px); transform: rotate(-90deg); pointer-events: none; }
.vsl-cd-track { fill: none; stroke: rgba(255,255,255,0.12); stroke-width: 5; }
.vsl-cd-arc { fill: none; stroke: var(--vsl-cd-accent); stroke-width: 5; stroke-linecap: round; transition: stroke-dashoffset 0.45s ease; }
.vsl-cd-done { font-size: 1rem; font-weight: 700; color: var(--vsl-cd-accent); }
.vsl-cd-cta { display: inline-flex; align-items: center; gap: 6px; padding: 0.52rem 1rem; border-radius: 9px; background: var(--vsl-cd-accent); color: #fff; font-size: 0.82rem; font-weight: 700; text-decoration: none; }
`);
  }

  if (flags.metricCard) {
    parts.push(`
/* Metric Card Block */
.vsl-mc-wrap { margin: 1.75rem 0; }
.vsl-mc-heading { margin: 0 0 0.9rem; font-size: 1.15rem; font-weight: 700; }
.vsl-mc-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 0.9rem; }
.vsl-mc-card { border-radius: 13px; padding: 1.1rem; border: 1px solid rgba(148,163,184,0.26); background: var(--canvas, #fff); display: flex; flex-direction: column; gap: 0.55rem; }
.vsl-mc-theme-dark .vsl-mc-card { background: #0f172a; color: #f8fafc; border-color: rgba(148,163,184,0.22); }
.vsl-mc-theme-glass .vsl-mc-card { background: color-mix(in srgb, var(--surface, #fff) 75%, transparent); backdrop-filter: blur(10px); }
.vsl-mc-theme-accent-top .vsl-mc-card { border-top: 3px solid var(--vsl-mc-accent); }
.vsl-mc-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.vsl-mc-lbl { font-size: 0.78rem; font-weight: 600; opacity: 0.75; }
.vsl-mc-ico { width: 28px; height: 28px; border-radius: 7px; background: color-mix(in srgb, var(--vsl-mc-accent) 13%, transparent); color: var(--vsl-mc-accent); display: inline-flex; align-items: center; justify-content: center; }
.vsl-mc-val-row { display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; }
.vsl-mc-val { font-size: 1.65rem; font-weight: 800; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; line-height: 1.1; }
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
.vsl-ic-stage { position: relative; width: 100%; aspect-ratio: var(--vsl-ic-aspect, 16 / 9); overflow: hidden; border-radius: 14px; border: 1px solid rgba(148,163,184,0.28); user-select: none; touch-action: none; cursor: ew-resize; background: #0f172a; }
.vsl-ic-ori-vertical .vsl-ic-stage { cursor: ns-resize; }
.vsl-ic-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none; }
.vsl-ic-before-clip { position: absolute; inset: 0; clip-path: inset(0 calc(100% - var(--vsl-ic-pos, 50%)) 0 0); }
.vsl-ic-ori-vertical .vsl-ic-before-clip { clip-path: inset(0 0 calc(100% - var(--vsl-ic-pos, 50%)) 0); }
.vsl-ic-divider { position: absolute; top: 0; bottom: 0; left: var(--vsl-ic-pos, 50%); width: 2px; background: #ffffff; box-shadow: 0 0 12px rgba(0,0,0,0.45); transform: translateX(-1px); pointer-events: none; }
.vsl-ic-ori-vertical .vsl-ic-divider { left: 0; right: 0; bottom: auto; top: var(--vsl-ic-pos, 50%); width: auto; height: 2px; transform: translateY(-1px); }
.vsl-ic-knob { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 38px; height: 38px; border-radius: 999px; background: var(--vsl-ic-accent, #2563eb); color: #ffffff; border: 2px solid #ffffff; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 6px 16px rgba(0,0,0,0.35); }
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
.vsl-cs-card { position: absolute; inset: 0; border-radius: 16px; border: 1px solid rgba(148,163,184,0.28); background: var(--canvas, #fff); color: var(--ink, #0f172a); overflow: hidden; display: grid; grid-template-columns: minmax(0, 1fr); box-shadow: 0 22px 44px -22px rgba(15,23,42,0.35); transition: transform 0.36s cubic-bezier(0.22,1,0.36,1), opacity 0.3s ease; will-change: transform, opacity; cursor: grab; }
.vsl-cs-surf-dark .vsl-cs-card { background: #0f172a; color: #f8fafc; border-color: rgba(148,163,184,0.24); }
.vsl-cs-surf-glass .vsl-cs-card { background: color-mix(in srgb, var(--surface, #fff) 86%, transparent); backdrop-filter: blur(14px); }
.vsl-cs-media { height: 48%; min-height: 150px; overflow: hidden; background: #1e293b; }
.vsl-cs-media img { width: 100%; height: 100%; object-fit: cover; display: block; }
.vsl-cs-body { padding: 1.15rem 1.3rem; display: flex; flex-direction: column; justify-content: center; gap: 0.45rem; }
.vsl-cs-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 0.74rem; }
.vsl-cs-badge { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; background: color-mix(in srgb, var(--vsl-cs-accent) 14%, transparent); color: var(--vsl-cs-accent); font-weight: 700; }
.vsl-cs-sub { opacity: 0.68; }
.vsl-cs-title { margin: 0; font-size: 1.25rem; font-weight: 800; line-height: 1.25; }
.vsl-cs-excerpt { margin: 0; font-size: 0.86rem; opacity: 0.82; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.vsl-cs-cta { display: inline-flex; align-items: center; gap: 4px; margin-top: 0.35rem; font-size: 0.82rem; font-weight: 700; color: var(--vsl-cs-accent); text-decoration: none; }
.vsl-cs-controls { display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 1.1rem; }
.vsl-cs-prev, .vsl-cs-next { padding: 0.42rem 0.9rem; border-radius: 8px; border: 1px solid rgba(148,163,184,0.34); background: var(--canvas, #fff); color: var(--ink, #0f172a); font-size: 0.8rem; font-weight: 600; cursor: pointer; }
.vsl-cs-counter { font-family: ui-monospace, monospace; font-size: 0.78rem; font-variant-numeric: tabular-nums; opacity: 0.75; }
`);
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
  // Split-Button Runtime
  document.querySelectorAll('[data-vsl-split-btn="true"]').forEach(function(wrap) {
    var btn = wrap.querySelector('.vsl-sb-toggle');
    var menu = wrap.querySelector('.vsl-sb-menu');
    if (!btn || !menu) return;
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      var open = !menu.hasAttribute('hidden');
      if (open) { menu.setAttribute('hidden', ''); btn.setAttribute('aria-expanded', 'false'); }
      else { menu.removeAttribute('hidden'); btn.setAttribute('aria-expanded', 'true'); }
    });
    document.addEventListener('click', function() {
      menu.setAttribute('hidden', '');
      btn.setAttribute('aria-expanded', 'false');
    });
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
  // Expandable Card Runtime
  document.querySelectorAll('[data-vsl-expandable-cards]').forEach(function(wrap) {
    wrap.querySelectorAll('[data-vsl-ec-item="true"]').forEach(function(card) {
      var btn = card.querySelector('.vsl-ec-btn');
      var body = card.querySelector('.vsl-ec-body');
      if (!btn || !body) return;
      btn.addEventListener('click', function() {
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
  // Floating Bubble Repel Runtime
  document.querySelectorAll('[data-vsl-bubbles="true"][data-repel="1"]').forEach(function(wrap) {
    var orbs = wrap.querySelectorAll('.vsl-bub-orb');
    wrap.addEventListener('pointermove', function(e) {
      var rect = wrap.getBoundingClientRect();
      var mx = e.clientX - rect.left;
      var my = e.clientY - rect.top;
      orbs.forEach(function(orb) {
        var r = orb.getBoundingClientRect();
        var ox = r.left - rect.left + r.width / 2;
        var oy = r.top - rect.top + r.height / 2;
        var dx = ox - mx, dy = oy - my;
        var dist = Math.hypot(dx, dy);
        if (dist < 130 && dist > 1) {
          var push = (1 - dist / 130) * 26;
          orb.style.marginLeft = ((dx / dist) * push).toFixed(1) + 'px';
          orb.style.marginTop = ((dy / dist) * push).toFixed(1) + 'px';
        } else {
          orb.style.marginLeft = '0px';
          orb.style.marginTop = '0px';
        }
      });
    });
  });
`);
  }

  if (flags.lottie) {
    chunks.push(`
  // Lottie / dotLottie Offline Canvas Player Runtime
  document.querySelectorAll('[data-vsl-lottie="true"]').forEach(function(el) {
    var canvas = el.querySelector('.vsl-lottie-canvas');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var preset = el.getAttribute('data-preset') || 'orbit-pulse';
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

    function drawFrame(t) {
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
  });
`);
  }

  if (flags.announcementBar) {
    chunks.push(`
  // Announcement Bar Runtime
  document.querySelectorAll('[data-vsl-announcement="true"]').forEach(function(bar) {
    var closeBtn = bar.querySelector('.vsl-ab-close');
    if (closeBtn) closeBtn.addEventListener('click', function() { bar.remove(); });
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
  // Countdown Runtime
  document.querySelectorAll('[data-vsl-countdown="true"]').forEach(function(wrap) {
    var targetMs = Date.parse(wrap.getAttribute('data-target') || '');
    if (!Number.isFinite(targetMs)) return;
    var doneEl = wrap.querySelector('.vsl-cd-done');
    var grid = wrap.querySelector('.vsl-cd-grid');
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
        var valEl = u.querySelector('.vsl-cd-val');
        if (valEl) valEl.textContent = String(pair[0]).padStart(2, '0');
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

  return chunks.join('\n');
}
