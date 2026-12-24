import type { ExportFeatureManifest } from './exportAnalyzer';

export function buildModernBlocksStaticCss(manifest: ExportFeatureManifest): string {
  const parts: string[] = [];

  // Enhanced Scroll Progress Bar (top/bottom, solid/gradient/glow, optional % pill)
  if (manifest.hasScrollProgressBar) {
    parts.push(`
.vsl-scroll-progress{position:fixed;left:0;right:0;top:0;height:var(--vsl-sp-h,4px);background:var(--vsl-sp-color,var(--accent,#2563eb));transform-origin:0 50%;transform:scaleX(0);z-index:2100;pointer-events:none;will-change:transform}
.vsl-scroll-progress.is-bottom{top:auto;bottom:0}
.vsl-scroll-progress.is-gradient{background:linear-gradient(90deg,var(--vsl-sp-color,#2563eb),#06b6d4,#10b981)}
.vsl-scroll-progress.is-glow{background:linear-gradient(90deg,var(--vsl-sp-color,#2563eb),#38bdf8);box-shadow:0 0 12px var(--vsl-sp-color,#2563eb)}
.vsl-scroll-pct{position:fixed;right:14px;top:10px;z-index:2101;padding:2px 8px;border-radius:6px;background:var(--surface,#fff);color:var(--ink,#0f172a);border:1px solid rgba(15,23,42,.15);font-size:11px;font-weight:700;font-variant-numeric:tabular-nums;pointer-events:none;opacity:0;transition:opacity .2s ease}
.vsl-scroll-pct.is-bottom{top:auto;bottom:10px}
.vsl-scroll-pct.is-visible{opacity:.92}`);
  }

  // HR Separator
  if (manifest.usedBlockTypes.includes('hr_separator')) {
    parts.push(`
.vsl-hr-wrap{display:flex;width:100%}
.vsl-hr-wrap.is-center{justify-content:center}
.vsl-hr-wrap.is-left{justify-content:flex-start}
.vsl-hr-wrap.is-right{justify-content:flex-end}
.vsl-hr-inner{display:flex;align-items:center;gap:12px;max-width:100%}
.vsl-hr-rule{width:100%;border:0;height:0;margin:0;border-top:var(--vsl-hr-h,2px) solid var(--vsl-hr-color,#2563eb)}
.vsl-hr-dashed .vsl-hr-rule{border-top-style:dashed}
.vsl-hr-dotted .vsl-hr-rule{border-top-style:dotted}
.vsl-hr-double .vsl-hr-rule{border-top-style:double;border-top-width:calc(var(--vsl-hr-h,2px) * 2)}
.vsl-hr-gradient .vsl-hr-rule{border:0;height:var(--vsl-hr-h,2px);border-radius:999px;background:linear-gradient(90deg,var(--vsl-hr-color,#2563eb),var(--vsl-hr-color-2,#06b6d4))}
.vsl-hr-fade-center .vsl-hr-rule{border:0;height:var(--vsl-hr-h,2px);background:linear-gradient(90deg,transparent,var(--vsl-hr-color,#2563eb),transparent)}
.vsl-hr-line{flex:1;height:var(--vsl-hr-h,2px);background:var(--vsl-hr-color,#2563eb);opacity:.72}
.vsl-hr-gradient .vsl-hr-line{background:linear-gradient(90deg,var(--vsl-hr-color,#2563eb),var(--vsl-hr-color-2,#06b6d4));opacity:1}
.vsl-hr-fade-center .vsl-hr-line{background:linear-gradient(90deg,transparent,var(--vsl-hr-color,#2563eb),transparent);opacity:1}
.vsl-hr-diamond{color:var(--vsl-hr-color,#2563eb);font-size:12px;line-height:1}
.vsl-hr-label{font-size:.74rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--vsl-hr-color,#2563eb);white-space:nowrap}
.vsl-hr-wave svg{width:100%;height:16px;display:block}`);
  }

  // Responsive Embed & Social Embed
  if (manifest.hasEmbeds) {
    parts.push(`
.vsl-embed-figure,.vsl-social-embed{margin:24px auto;width:100%}
.vsl-embed-frame{position:relative;width:100%;overflow:hidden;border-radius:var(--radius,10px);border:var(--border,1px solid rgba(15,23,42,.12));background:#0f172a}
.vsl-embed-frame.is-post{max-width:560px;margin:0 auto;background:var(--surface,#fff);border-radius:14px;min-height:180px}
.vsl-embed-frame.is-post.is-platform-x{background:transparent;border:0}
.vsl-embed-frame.is-post.is-platform-tiktok{max-width:360px}
.vsl-embed-frame.is-post.is-platform-linkedin{max-width:620px}
.vsl-social-embed.is-dark .vsl-embed-frame.is-post{background:#0f172a;border-color:rgba(148,163,184,.25)}
.vsl-social-embed.is-dark .vsl-embed-frame.is-post.is-platform-x{background:transparent;border:0}
.vsl-embed-frame.is-audio{background:transparent;border:0;border-radius:12px}
.vsl-embed-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.vsl-social-embed-meta{margin-top:8px;text-align:center}
.vsl-social-fallback-link{font-size:.78rem;font-weight:600;color:var(--accent,#2563eb);text-decoration:none;opacity:.85}
.vsl-social-fallback-link:hover{text-decoration:underline;opacity:1}
.vsl-embed-figure figcaption,.vsl-social-embed figcaption{margin-top:8px;font-size:.82rem;opacity:.72;text-align:center}
.vsl-social-card{margin:24px auto;width:100%;max-width:560px;border-radius:var(--radius,12px);border:var(--border,1px solid rgba(15,23,42,.14));background:var(--surface,#fff);padding:18px 20px;display:flex;flex-direction:column;gap:10px}
.vsl-social-card.is-dark{background:#0f172a;color:#f8fafc;border-color:rgba(148,163,184,.25)}
.vsl-social-card-head{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:.78rem}
.vsl-social-badge{font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--accent,#2563eb)}
.vsl-social-handle{opacity:.72;font-family:var(--font-mono,monospace)}
.vsl-social-card-body h4{margin:0;font-size:1.05rem}
.vsl-social-card-body p{margin:6px 0 0;font-size:.9rem;opacity:.85}
.vsl-social-card-foot a{font-size:.84rem;font-weight:600;color:var(--accent,#2563eb);text-decoration:none}
.vsl-social-card-foot a:hover{text-decoration:underline}`);
  }

  // CTA Action Button (colors, shapes, 3D, shadow, border beam, 10 gradient effects)
  if (manifest.hasCtaButton) {
    parts.push(`
@property --vsl-cta-beam-angle{syntax:"<angle>";initial-value:0deg;inherits:false}
@property --vsl-cta-grad-angle{syntax:"<angle>";initial-value:135deg;inherits:true}
.vsl-cta-wrap{display:flex;margin:20px 0}
.vsl-cta-wrap.is-left{justify-content:flex-start}
.vsl-cta-wrap.is-center{justify-content:center}
.vsl-cta-wrap.is-right{justify-content:flex-end}
.vsl-cta-btn{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;font-weight:700;background:transparent;color:var(--vsl-cta-color,#fff);border:var(--vsl-cta-border-w,1.5px) solid var(--vsl-cta-border,transparent);overflow:hidden;cursor:pointer;isolation:isolate;transition:transform .18s cubic-bezier(.22,1,.36,1),box-shadow .18s ease,filter .18s ease}
.vsl-cta-btn.is-full{width:100%}
.vsl-cta-face{position:absolute;inset:0;z-index:0;border-radius:inherit;background:var(--vsl-cta-bg,#2563eb);pointer-events:none}
.vsl-cta-content{position:relative;z-index:3;display:inline-flex;align-items:center;justify-content:center;gap:8px}
.vsl-cta-sub{display:block;font-size:.76em;font-weight:500;opacity:.82;margin-top:2px}
.vsl-cta-btn.has-border-beam{border:none}
.vsl-cta-btn.has-border-beam .vsl-cta-face{box-shadow:inset 0 0 0 var(--vsl-cta-border-w,1.5px) var(--vsl-cta-border,rgba(255,255,255,.18))}
.vsl-cta-beam-ring{position:absolute;inset:0;z-index:2;border-radius:inherit;padding:var(--vsl-cta-beam-size,3px);background:var(--vsl-cta-beam-grad,none);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;pointer-events:none;filter:drop-shadow(0 0 6px var(--vsl-cta-beam-glow,rgba(56,189,248,.65)));animation:vslCtaBeamSpin var(--vsl-cta-beam-speed,3.2s) linear infinite}
.vsl-cta-beam-rainbow .vsl-cta-beam-ring{filter:drop-shadow(0 0 7px rgba(168,85,247,.58))}
.vsl-cta-size-sm{padding:8px 16px;font-size:.84rem}
.vsl-cta-size-md{padding:11px 22px;font-size:.94rem}
.vsl-cta-size-lg{padding:14px 28px;font-size:1.04rem}
.vsl-cta-size-xl{padding:17px 34px;font-size:1.14rem}
.vsl-cta-shape-sharp,.vsl-cta-shape-square{border-radius:2px}
.vsl-cta-shape-rounded{border-radius:10px}
.vsl-cta-shape-pill{border-radius:999px}
.vsl-cta-shape-soft-tab{border-radius:14px 14px 4px 4px}
.vsl-cta-shape-chamfer{border-radius:4px;clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px)}
.vsl-cta-shape-leaf{border-radius:18px 4px 18px 4px}
.vsl-cta-shadow-none{box-shadow:none}
.vsl-cta-shadow-soft{box-shadow:0 8px 20px -6px rgba(15,23,42,.24)}
.vsl-cta-shadow-medium{box-shadow:0 12px 26px -8px rgba(15,23,42,.3)}
.vsl-cta-shadow-deep,.vsl-cta-shadow-elevated{box-shadow:0 18px 36px -10px rgba(15,23,42,.42)}
.vsl-cta-shadow-hard,.vsl-cta-shadow-hard-offset{box-shadow:5px 5px 0 var(--vsl-cta-depth,#0f172a)}
.vsl-cta-shadow-glow,.vsl-cta-shadow-neon{box-shadow:0 0 24px color-mix(in srgb,var(--vsl-cta-border,#2563eb) 65%,transparent)}
.vsl-cta-btn.is-3d{box-shadow:0 5px 0 var(--vsl-cta-depth,#1e3a8a),0 10px 18px -6px rgba(15,23,42,.32);transform:translateY(-2px)}
.vsl-cta-btn.is-3d:active{transform:translateY(3px);box-shadow:0 1px 0 var(--vsl-cta-depth,#1e3a8a)}
.vsl-cta-anim-lift:hover{transform:translateY(-3px);filter:brightness(1.05)}
.vsl-cta-anim-pulse{animation:vslCtaPulse 2.4s ease-in-out infinite}
.vsl-cta-anim-shimmer::after{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;background:linear-gradient(110deg,transparent 25%,rgba(255,255,255,.32) 50%,transparent 75%);transform:translateX(-110%);animation:vslCtaShimmer 3.2s ease-in-out infinite}
.vsl-cta-anim-bounce:hover{animation:vslCtaBounce .55s ease}
.vsl-cta-anim-glow:hover{box-shadow:0 0 24px color-mix(in srgb,var(--vsl-cta-border,#2563eb) 75%,transparent)}
.vsl-cta-anim-tilt-3d:hover{transform:perspective(420px) rotateX(6deg) rotateY(-6deg) translateY(-2px)}
.vsl-cta-anim-slide-arrow:hover .vsl-cta-icon{transform:translateX(4px)}
.vsl-cta-btn.is-rainbow:not(.has-border-beam){background-image:linear-gradient(var(--vsl-cta-bg,#0f172a),var(--vsl-cta-bg,#0f172a)),linear-gradient(90deg,#ff3d77,#ffb800,#00e5a0,#00c2ff,#7c3aed,#ff3d77);background-origin:border-box;background-clip:padding-box,border-box;background-size:100% 100%,240% 100%;border:2px solid transparent;animation:vslCtaRainbow 3.2s linear infinite;box-shadow:0 10px 26px -10px rgba(124,58,237,.5)}
.vsl-cta-btn.has-ripple{isolation:isolate}
.vsl-cta-ripple{position:absolute;z-index:4;border-radius:999px;pointer-events:none;background:var(--vsl-cta-ripple,#ffffff);opacity:.48;transform:translate(-50%,-50%) scale(0);animation:vslCtaRipple .62s cubic-bezier(.22,1,.36,1) forwards}
.vsl-cta-icon{display:inline-flex;align-items:center;transition:transform .18s ease}
.vsl-cta-gefx-reverse .vsl-cta-face{background-size:260% 260%;animation:vslCtaGradReverse var(--vsl-cta-grad-speed,5s) ease-in-out infinite alternate}
.vsl-cta-gefx-fluid .vsl-cta-face{background-size:320% 320%;animation:vslCtaGradFluid var(--vsl-cta-grad-speed,5s) ease-in-out infinite}
.vsl-cta-gefx-wave .vsl-cta-face{background-size:320% 180%;animation:vslCtaGradWave var(--vsl-cta-grad-speed,5s) ease-in-out infinite}
.vsl-cta-gefx-breathe .vsl-cta-face{background-size:180% 180%;animation:vslCtaGradBreathe var(--vsl-cta-grad-speed,5s) ease-in-out infinite}
.vsl-cta-gefx-orbit{animation:vslCtaGradOrbit var(--vsl-cta-grad-speed,5s) linear infinite}
.vsl-cta-gefx-shimmer .vsl-cta-face{background-size:260% 260%;animation:vslCtaGradShimmer var(--vsl-cta-grad-speed,5s) linear infinite}
.vsl-cta-gefx-prism .vsl-cta-face{background-size:220% 220%;animation:vslCtaGradPrism var(--vsl-cta-grad-speed,5s) ease-in-out infinite}
.vsl-cta-gefx-aurora .vsl-cta-face{background-size:300% 300%;animation:vslCtaGradAurora var(--vsl-cta-grad-speed,5s) ease-in-out infinite}
.vsl-cta-gefx-liquid-drift .vsl-cta-face{background-size:280% 280%;animation:vslCtaGradDrift var(--vsl-cta-grad-speed,5s) ease-in-out infinite}
.vsl-cta-gefx-pulse-sweep .vsl-cta-face{background-size:300% 200%;animation:vslCtaGradPulseSweep var(--vsl-cta-grad-speed,5s) cubic-bezier(.4,0,.2,1) infinite}
@keyframes vslCtaBeamSpin{from{--vsl-cta-beam-angle:0deg}to{--vsl-cta-beam-angle:360deg}}
@keyframes vslCtaGradReverse{0%{background-position:0% 50%}100%{background-position:100% 50%}}
@keyframes vslCtaGradFluid{0%{background-position:0% 20%}25%{background-position:85% 15%}50%{background-position:100% 90%}75%{background-position:15% 85%}100%{background-position:0% 20%}}
@keyframes vslCtaGradWave{0%{background-position:0% 50%;transform:scale(1)}50%{background-position:100% 25%;transform:scale(1.06)}100%{background-position:0% 50%;transform:scale(1)}}
@keyframes vslCtaGradBreathe{0%,100%{background-position:25% 50%;transform:scale(1);filter:brightness(1) saturate(1)}50%{background-position:75% 50%;transform:scale(1.14);filter:brightness(1.12) saturate(1.25)}}
@keyframes vslCtaGradOrbit{from{--vsl-cta-grad-angle:0deg}to{--vsl-cta-grad-angle:360deg}}
@keyframes vslCtaGradShimmer{0%{background-position:0% 50%;filter:brightness(1)}50%{background-position:100% 50%;filter:brightness(1.14)}100%{background-position:200% 50%;filter:brightness(1)}}
@keyframes vslCtaGradPrism{0%,100%{background-position:0% 50%;filter:hue-rotate(0deg) saturate(1.1)}50%{background-position:100% 50%;filter:hue-rotate(42deg) saturate(1.32)}}
@keyframes vslCtaGradAurora{0%{background-position:10% 0%;filter:brightness(1)}33%{background-position:90% 40%;filter:brightness(1.1) saturate(1.2)}66%{background-position:30% 100%;filter:brightness(1.05)}100%{background-position:10% 0%;filter:brightness(1)}}
@keyframes vslCtaGradDrift{0%{background-position:0% 0%;transform:scale(1.02)}50%{background-position:100% 100%;transform:scale(1.1)}100%{background-position:0% 0%;transform:scale(1.02)}}
@keyframes vslCtaGradPulseSweep{0%{background-position:0% 50%;filter:contrast(1)}45%{background-position:100% 50%;filter:contrast(1.15) brightness(1.12)}55%{background-position:100% 50%;filter:contrast(1.15) brightness(1.12)}100%{background-position:0% 50%;filter:contrast(1)}}
@keyframes vslCtaPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.03)}}
@keyframes vslCtaShimmer{0%{transform:translateX(-120%)}55%,100%{transform:translateX(120%)}}
@keyframes vslCtaBounce{0%,100%{transform:translateY(0)}40%{transform:translateY(-6px)}70%{transform:translateY(-2px)}}
@keyframes vslCtaRainbow{0%{background-position:0% 50%,0% 50%}100%{background-position:0% 50%,240% 50%}}
@keyframes vslCtaRipple{0%{transform:translate(-50%,-50%) scale(0);opacity:.5}100%{transform:translate(-50%,-50%) scale(1);opacity:0}}`);
  }

  // Share Buttons
  if (manifest.hasInteractiveShare) {
    parts.push(`
.vsl-share-bar{margin:24px 0;display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.vsl-share-bar.is-center{justify-content:center}
.vsl-share-bar.is-right{justify-content:flex-end}
.vsl-share-heading{font-size:.76rem;font-weight:700;text-transform:uppercase;letter-spacing:.07em;opacity:.7}
.vsl-share-list{display:flex;flex-wrap:wrap;gap:8px}
.vsl-share-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:7px 14px;border-radius:8px;font:inherit;font-size:.82rem;font-weight:600;text-decoration:none;cursor:pointer;border:1px solid rgba(15,23,42,.15);background:var(--surface,#fff);color:var(--ink,#0f172a);transition:transform .16s ease,border-color .16s ease,background .16s ease,color .16s ease}
.vsl-share-btn:hover{transform:translateY(-1px);border-color:var(--vsl-net-color,var(--vsl-share-accent,#2563eb));color:var(--vsl-net-color,var(--vsl-share-accent,#2563eb))}
.vsl-share-logo{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;flex-shrink:0}
.vsl-share-logo svg{width:15px;height:15px;display:block}
.vsl-share-text{line-height:1.1;white-space:nowrap}
.vsl-share-style-brand .vsl-share-btn:not(.is-transparent-pill){background:var(--vsl-net-color,var(--vsl-share-accent,#2563eb));color:#fff;border-color:transparent}
.vsl-share-style-brand .vsl-share-btn:not(.is-transparent-pill):hover{filter:brightness(1.08);color:#fff}
.vsl-share-btn.is-transparent-pill{border-radius:999px;background:var(--vsl-share-pill-bg,rgba(37,99,235,.16));border:1px solid var(--vsl-share-pill-border,rgba(37,99,235,.38));color:var(--vsl-net-color,var(--vsl-share-accent,#2563eb));backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.vsl-share-btn.is-transparent-pill:hover{filter:brightness(1.06);transform:translateY(-1px)}
.vsl-share-layout-pills .vsl-share-btn{border-radius:999px}
.vsl-share-btn.is-copied{background:#059669!important;color:#fff!important;border-color:#059669!important}`);
  }

  // QR Code Studio Block
  if (manifest.hasQrCode) {
    parts.push(`
.vsl-qr-wrap{margin:26px 0;display:flex}
.vsl-qr-wrap.is-center{justify-content:center}
.vsl-qr-wrap.is-left{justify-content:flex-start}
.vsl-qr-wrap.is-right{justify-content:flex-end}
.vsl-qr-card{display:inline-flex;flex-direction:column;align-items:center;gap:10px;padding:16px;border-radius:16px;background:var(--surface,#fff);border:var(--border,1px solid rgba(15,23,42,.14));transition:transform .22s ease,box-shadow .22s ease}
.vsl-qr-frame-none{padding:0;border:0;background:transparent}
.vsl-qr-frame-card{box-shadow:0 14px 32px -12px rgba(15,23,42,.2)}
.vsl-qr-frame-badge-bottom,.vsl-qr-frame-ticket{border:2px solid var(--vsl-qr-accent,#2563eb);box-shadow:0 12px 26px -10px rgba(15,23,42,.22)}
.vsl-qr-frame-minimal-border{border:1px solid rgba(15,23,42,.22)}
.vsl-qr-stage{position:relative;overflow:hidden;border-radius:10px;line-height:0}
.vsl-qr-stage svg{max-width:100%;height:auto;display:block}
.vsl-qr-frame-label{font-size:.76rem;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--vsl-qr-accent,#0f172a)}
.vsl-qr-caption{font-size:.82rem;opacity:.78;text-align:center;max-width:280px}
.vsl-qr-dl-btn{padding:6px 12px;border-radius:8px;border:var(--border,1px solid rgba(15,23,42,.18));background:transparent;color:var(--ink,#0f172a);font:inherit;font-size:.76rem;font-weight:600;cursor:pointer}
.vsl-qr-dl-btn:hover{border-color:var(--accent,#2563eb);color:var(--accent,#2563eb)}
.vsl-qr-scan-beam{position:absolute;left:0;right:0;height:3px;top:0;background:linear-gradient(90deg,transparent,var(--vsl-qr-accent,#2563eb),transparent);box-shadow:0 0 10px var(--vsl-qr-accent,#2563eb);animation:vslQrScan 2.6s ease-in-out infinite;pointer-events:none}
.vsl-qr-anim-float{animation:vslQrFloat 3.6s ease-in-out infinite}
.vsl-qr-anim-scan-laser{position:relative}
.vsl-qr-anim-pulse-ring{animation:vslQrGlow 2.8s ease-in-out infinite}
.vsl-qr-anim-tilt-3d:hover{transform:perspective(600px) rotateX(6deg) rotateY(-6deg) scale(1.02)}
@keyframes vslQrScan{0%,100%{transform:translateY(6px)}50%{transform:translateY(calc(100% + 160px))}}
@keyframes vslQrFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes vslQrGlow{0%,100%{box-shadow:0 8px 20px -8px rgba(15,23,42,.2)}50%{box-shadow:0 0 28px color-mix(in srgb,var(--vsl-qr-accent,#2563eb) 45%,transparent)}}`);
  }

  // Responsive Layout Grid
  if (manifest.hasLayoutGrid) {
    parts.push(`
.vsl-layout-grid{display:grid;grid-template-columns:var(--vsl-grid-cols,repeat(2,minmax(0,1fr)));margin:24px 0;width:100%;border-radius:var(--radius,12px)}
.vsl-layout-grid.vsl-align-start{align-items:start}
.vsl-layout-grid.vsl-align-center{align-items:center}
.vsl-layout-grid.vsl-align-stretch{align-items:stretch}
.vsl-layout-grid.vsl-surface-bordered .vsl-grid-col,.vsl-layout-grid.vsl-surface-card .vsl-grid-col{border:var(--border,1px solid rgba(15,23,42,.12));border-radius:var(--radius,10px);padding:16px;background:var(--surface,#fff)}
.vsl-grid-col{min-width:0}
.vsl-grid-col>*:first-child{margin-top:0}
.vsl-grid-col>*:last-child{margin-bottom:0}
@media(max-width:640px){.vsl-layout-grid.vsl-stack-sm{grid-template-columns:1fr!important}}
@media(max-width:768px){.vsl-layout-grid.vsl-stack-mobile{grid-template-columns:1fr!important}}
@media(max-width:960px){.vsl-layout-grid.vsl-stack-tablet{grid-template-columns:1fr!important}}`);
  }

  // Resizable Box & Per-Block Resizable Frame
  if (manifest.hasResizableBlocks) {
    parts.push(`
.vsl-resizable-box,.vsl-block-frame{position:relative;margin-top:22px;margin-bottom:22px;max-width:100%;border-radius:var(--radius,12px);transition:width .12s ease}
.vsl-rbox-surface-card{background:var(--surface,#fff);border:var(--border,1px solid rgba(15,23,42,.14));box-shadow:0 12px 28px -12px rgba(15,23,42,.18)}
.vsl-rbox-surface-bordered{border:var(--border,1px solid rgba(15,23,42,.18))}
.vsl-rbox-surface-subtle{background:var(--surface,#f8fafc)}
.vsl-rbox-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-bottom:10px;margin-bottom:12px;border-bottom:1px solid rgba(15,23,42,.1)}
.vsl-rbox-title{font-size:.76rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;opacity:.72}
.vsl-rbox-presets{display:inline-flex;gap:4px}
.vsl-rbox-presets button{padding:3px 8px;border-radius:6px;border:1px solid rgba(15,23,42,.16);background:transparent;color:inherit;font:inherit;font-size:.72rem;font-weight:600;cursor:pointer}
.vsl-rbox-presets button:hover{border-color:var(--accent,#2563eb);color:var(--accent,#2563eb)}
.vsl-rbox-body{min-width:0}
.vsl-rbox-body>*:first-child{margin-top:0}
.vsl-rbox-body>*:last-child{margin-bottom:0}
.vsl-resize-handle{position:absolute;top:50%;right:-8px;transform:translateY(-50%);width:16px;height:44px;border-radius:999px;border:1px solid rgba(15,23,42,.22);background:var(--surface,#fff);cursor:ew-resize;display:flex;align-items:center;justify-content:center;padding:0;box-shadow:0 4px 12px rgba(15,23,42,.14);opacity:.72;transition:opacity .15s ease,border-color .15s ease}
.vsl-resize-handle:hover{opacity:1;border-color:var(--accent,#2563eb)}
.vsl-resize-handle span{width:2px;height:18px;border-radius:99px;background:currentColor;opacity:.55}`);
  }

  // Bank & Crypto Asset Ticker — All 10 Designs + Animations
  if (manifest.hasAssetTicker) {
    parts.push(`
.vsl-asset-ticker{--at-bg:#ffffff;--at-card:#f8fafc;--at-ink:#0f172a;--at-muted:#64748b;--at-border:rgba(15,23,42,.12);margin:28px 0;padding:20px;border-radius:16px;background:var(--at-bg);color:var(--at-ink);border:1px solid var(--at-border);overflow:hidden}
.vsl-at-top{display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:14px}
.vsl-at-title-group{min-width:0;flex:1 1 220px}
.vsl-at-anim-pulse-ticks .vsl-at-price{transition:color .25s ease}
.vsl-at-title{margin:0;font-size:1.08rem;font-weight:700;color:var(--at-ink)}
.vsl-at-sub{margin:3px 0 0;font-size:.82rem;color:var(--at-muted)}
.vsl-at-status{display:flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:.74rem;font-weight:700}
.vsl-at-overall{padding:4px 9px;border-radius:6px;border:1px solid var(--at-border)}
.vsl-at-overall.is-bull{color:#059669;background:rgba(16,185,129,.12);border-color:rgba(16,185,129,.35)}
.vsl-at-overall.is-bear{color:#e11d48;background:rgba(244,63,94,.12);border-color:rgba(244,63,94,.35)}
.vsl-at-overall.is-neutral{color:var(--at-muted)}
.vsl-at-stamp{font-family:var(--font-mono,monospace);color:var(--at-muted);font-weight:500}
.vsl-at-filters{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px}
.vsl-at-filters button{padding:5px 11px;border-radius:8px;border:1px solid var(--at-border);background:transparent;color:var(--at-muted);font:inherit;font-size:.76rem;font-weight:600;cursor:pointer;transition:all .15s ease}
.vsl-at-filters button.is-active,.vsl-at-filters button:hover{background:var(--vsl-at-accent,#2563eb);color:#fff;border-color:transparent}
.vsl-at-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(235px,1fr));gap:12px}
.vsl-at-grid.is-single{grid-template-columns:1fr}
.vsl-at-marquee-viewport{overflow:hidden;width:100%;mask-image:linear-gradient(90deg,transparent,#000 3%,#000 97%,transparent)}
.vsl-at-marquee-track{display:flex;gap:12px;width:max-content;animation:vslAtMarquee var(--vsl-at-dur,34s) linear infinite;will-change:transform}
.vsl-at-marquee-track .vsl-at-item{min-width:255px;max-width:270px;flex-shrink:0}
.vsl-at-pause-hover:hover .vsl-at-marquee-track,.vsl-asset-ticker.vsl-at-paused .vsl-at-marquee-track{animation-play-state:paused}
@keyframes vslAtMarquee{from{transform:translate3d(0,0,0)}to{transform:translate3d(-50%,0,0)}}
.vsl-at-item{padding:14px;border-radius:12px;background:var(--at-card);border:1px solid var(--at-border);display:flex;flex-direction:column;gap:10px;transition:transform .18s ease,border-color .18s ease,box-shadow .18s ease}
.vsl-at-item[hidden]{display:none!important}
.vsl-at-item:hover{border-color:var(--vsl-at-accent,#2563eb);transform:translateY(-2px)}
.vsl-at-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}
.vsl-at-id{display:flex;flex-direction:column;min-width:0}
.vsl-at-sym{font-family:var(--font-mono,monospace);font-size:.95rem;font-weight:800;color:var(--at-ink)}
.vsl-at-name{font-size:.78rem;color:var(--at-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vsl-at-cat{font-size:.68rem;color:var(--at-muted);opacity:.85;margin-top:2px}
.vsl-at-regime{font-family:var(--font-mono,monospace);font-size:10px;font-weight:800;padding:2px 6px;border-radius:5px;white-space:nowrap;letter-spacing:.04em}
.vsl-at-regime.is-bull{background:rgba(16,185,129,.14);color:#059669}
.vsl-at-regime.is-bear{background:rgba(244,63,94,.14);color:#e11d48}
.vsl-at-regime.is-neutral{background:rgba(148,163,184,.18);color:var(--at-muted)}
.vsl-at-price-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.vsl-at-price{font-family:var(--font-mono,monospace);font-size:1.18rem;font-weight:800;font-variant-numeric:tabular-nums;color:var(--at-ink)}
.vsl-at-chg{font-family:var(--font-mono,monospace);font-size:.82rem;font-weight:700;font-variant-numeric:tabular-nums}
.vsl-at-chg.is-up{color:#10b981}
.vsl-at-chg.is-down{color:#f43f5e}
.vsl-at-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 10px;margin:0;padding-top:8px;border-top:1px solid var(--at-border)}
.vsl-at-metrics dt{font-size:.66rem;text-transform:uppercase;letter-spacing:.06em;color:var(--at-muted)}
.vsl-at-metrics dd{margin:2px 0 0;font-family:var(--font-mono,monospace);font-size:.76rem;font-weight:600;color:var(--at-ink)}
.vsl-at-metrics dd em{font-style:normal;opacity:.72;font-size:.7rem}
.vsl-at-item.vsl-at-flash-up{box-shadow:0 0 0 1.5px #10b981}
.vsl-at-item.vsl-at-flash-down{box-shadow:0 0 0 1.5px #f43f5e}
/* 20 Curated Asset Ticker Designs */
.vsl-at-design-bloomberg-terminal{--at-bg:#090d14;--at-card:#111827;--at-ink:#f8fafc;--at-muted:#94a3b8;--at-border:rgba(245,158,11,.28);font-family:var(--font-mono,monospace)}
.vsl-at-design-bloomberg-terminal .vsl-at-title{color:#f59e0b;text-transform:uppercase;letter-spacing:.06em}
.vsl-at-design-bloomberg-terminal .vsl-at-filters button.is-active,.vsl-at-design-bloomberg-terminal .vsl-at-periods button.is-active,.vsl-at-design-neo-crypto-dark .vsl-at-filters button.is-active,.vsl-at-design-neo-crypto-dark .vsl-at-periods button.is-active,.vsl-at-design-ticker-tape-led .vsl-at-filters button.is-active,.vsl-at-design-ticker-tape-led .vsl-at-periods button.is-active,.vsl-at-design-gold-bullion .vsl-at-filters button.is-active,.vsl-at-design-gold-bullion .vsl-at-periods button.is-active{color:#090d14}
.vsl-at-design-bloomberg-terminal .vsl-at-overall.is-bull,.vsl-at-design-bloomberg-terminal .vsl-at-regime.is-bull,.vsl-at-design-neo-crypto-dark .vsl-at-overall.is-bull,.vsl-at-design-neo-crypto-dark .vsl-at-regime.is-bull,.vsl-at-design-metallic-vault .vsl-at-overall.is-bull,.vsl-at-design-metallic-vault .vsl-at-regime.is-bull,.vsl-at-design-ticker-tape-led .vsl-at-overall.is-bull,.vsl-at-design-ticker-tape-led .vsl-at-regime.is-bull,.vsl-at-design-aurora-quant-deck .vsl-at-overall.is-bull,.vsl-at-design-aurora-quant-deck .vsl-at-regime.is-bull,.vsl-at-design-carbon-matte .vsl-at-overall.is-bull,.vsl-at-design-carbon-matte .vsl-at-regime.is-bull,.vsl-at-design-emerald-wealth .vsl-at-overall.is-bull,.vsl-at-design-emerald-wealth .vsl-at-regime.is-bull,.vsl-at-design-cobalt-desk .vsl-at-overall.is-bull,.vsl-at-design-cobalt-desk .vsl-at-regime.is-bull,.vsl-at-design-crimson-floor .vsl-at-overall.is-bull,.vsl-at-design-crimson-floor .vsl-at-regime.is-bull,.vsl-at-design-gold-bullion .vsl-at-overall.is-bull,.vsl-at-design-gold-bullion .vsl-at-regime.is-bull,.vsl-at-design-tokyo-neon-grid .vsl-at-overall.is-bull,.vsl-at-design-tokyo-neon-grid .vsl-at-regime.is-bull,.vsl-at-design-frost-glass-dark .vsl-at-overall.is-bull,.vsl-at-design-frost-glass-dark .vsl-at-regime.is-bull{color:#34d399}
.vsl-at-design-bloomberg-terminal .vsl-at-overall.is-bear,.vsl-at-design-bloomberg-terminal .vsl-at-regime.is-bear,.vsl-at-design-neo-crypto-dark .vsl-at-overall.is-bear,.vsl-at-design-neo-crypto-dark .vsl-at-regime.is-bear,.vsl-at-design-metallic-vault .vsl-at-overall.is-bear,.vsl-at-design-metallic-vault .vsl-at-regime.is-bear,.vsl-at-design-ticker-tape-led .vsl-at-overall.is-bear,.vsl-at-design-ticker-tape-led .vsl-at-regime.is-bear,.vsl-at-design-aurora-quant-deck .vsl-at-overall.is-bear,.vsl-at-design-aurora-quant-deck .vsl-at-regime.is-bear,.vsl-at-design-carbon-matte .vsl-at-overall.is-bear,.vsl-at-design-carbon-matte .vsl-at-regime.is-bear,.vsl-at-design-emerald-wealth .vsl-at-overall.is-bear,.vsl-at-design-emerald-wealth .vsl-at-regime.is-bear,.vsl-at-design-cobalt-desk .vsl-at-overall.is-bear,.vsl-at-design-cobalt-desk .vsl-at-regime.is-bear,.vsl-at-design-crimson-floor .vsl-at-overall.is-bear,.vsl-at-design-crimson-floor .vsl-at-regime.is-bear,.vsl-at-design-gold-bullion .vsl-at-overall.is-bear,.vsl-at-design-gold-bullion .vsl-at-regime.is-bear,.vsl-at-design-tokyo-neon-grid .vsl-at-overall.is-bear,.vsl-at-design-tokyo-neon-grid .vsl-at-regime.is-bear,.vsl-at-design-frost-glass-dark .vsl-at-overall.is-bear,.vsl-at-design-frost-glass-dark .vsl-at-regime.is-bear{color:#fb7185}
.vsl-at-design-swiss-private-bank{--at-bg:#faf8f5;--at-card:#ffffff;--at-ink:#1c1917;--at-muted:#78716c;--at-border:#e7e5e4;border-top:3px solid #0f766e}
.vsl-at-design-glass-ribbon{--at-bg:rgba(255,255,255,.78);--at-card:rgba(255,255,255,.92);--at-ink:#0f172a;--at-muted:#475569;--at-border:rgba(37,99,235,.22);backdrop-filter:blur(12px)}
.vsl-at-design-neo-crypto-dark{--at-bg:#050816;--at-card:#0b1120;--at-ink:#e0f2fe;--at-muted:#7dd3fc;--at-border:rgba(6,182,212,.34)}
.vsl-at-design-editorial-broadsheet{--at-bg:#fdfbf7;--at-card:#ffffff;--at-ink:#1c1917;--at-muted:#57534e;--at-border:#d6d3d1;border-top:3px double #1c1917;border-bottom:3px double #1c1917;border-radius:4px}
.vsl-at-design-minimal-hairline{--at-bg:#ffffff;--at-card:#f8fafc;--at-ink:#0f172a;--at-muted:#64748b;--at-border:rgba(15,23,42,.1)}
.vsl-at-design-metallic-vault{--at-bg:#18181b;--at-card:#27272a;--at-ink:#f4f4f5;--at-muted:#a1a1aa;--at-border:rgba(148,163,184,.28)}
.vsl-at-design-ticker-tape-led{--at-bg:#030712;--at-card:#0f172a;--at-ink:#f0fdf4;--at-muted:#86efac;--at-border:rgba(34,197,94,.32)}
.vsl-at-design-bento-market-cards{--at-bg:#f8fafc;--at-card:#ffffff;--at-ink:#0f172a;--at-muted:#64748b;--at-border:rgba(79,70,229,.18)}
.vsl-at-design-aurora-quant-deck{--at-bg:linear-gradient(135deg,#0f172a,#1e1b4b);--at-card:rgba(255,255,255,.07);--at-ink:#f8fafc;--at-muted:#cbd5e1;--at-border:rgba(99,102,241,.34)}
.vsl-at-design-carbon-matte{--at-bg:#111317;--at-card:#1a1d24;--at-ink:#f1f5f9;--at-muted:#94a3b8;--at-border:rgba(161,161,170,.24)}
.vsl-at-design-ivory-ledger{--at-bg:#fdfcf7;--at-card:#ffffff;--at-ink:#14241e;--at-muted:#5c6b63;--at-border:#e2e4dc;border-top:3px solid #047857}
.vsl-at-design-emerald-wealth{--at-bg:linear-gradient(135deg,#041c15,#062f23);--at-card:rgba(16,185,129,.08);--at-ink:#ecfdf5;--at-muted:#6ee7b7;--at-border:rgba(16,185,129,.32)}
.vsl-at-design-cobalt-desk{--at-bg:linear-gradient(135deg,#081530,#0f2557);--at-card:rgba(56,189,248,.08);--at-ink:#f0f9ff;--at-muted:#93c5fd;--at-border:rgba(56,189,248,.3)}
.vsl-at-design-crimson-floor{--at-bg:linear-gradient(135deg,#19060d,#2c0a16);--at-card:rgba(244,63,94,.08);--at-ink:#fff1f2;--at-muted:#fda4af;--at-border:rgba(244,63,94,.32)}
.vsl-at-design-nordic-slate{--at-bg:#f1f5f9;--at-card:#ffffff;--at-ink:#1e293b;--at-muted:#64748b;--at-border:#cbd5e1}
.vsl-at-design-gold-bullion{--at-bg:linear-gradient(135deg,#120f08,#1f1a0d);--at-card:rgba(234,179,8,.08);--at-ink:#fefce8;--at-muted:#fde047;--at-border:rgba(234,179,8,.34);border-top:3px solid #eab308}
.vsl-at-design-tokyo-neon-grid{--at-bg:linear-gradient(135deg,#09071a,#1b0d2e);--at-card:rgba(236,72,153,.08);--at-ink:#fdf2f8;--at-muted:#f9a8d4;--at-border:rgba(236,72,153,.34)}
.vsl-at-design-parchment-times{--at-bg:#fff1e5;--at-card:#fffaf5;--at-ink:#1c1917;--at-muted:#78716c;--at-border:#e6d5c5;border-top:3px double #92400e;border-radius:4px}
.vsl-at-design-frost-glass-dark{--at-bg:rgba(9,13,22,.82);--at-card:rgba(30,41,59,.56);--at-ink:#f8fafc;--at-muted:#93c5fd;--at-border:rgba(96,165,250,.3);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
.vsl-at-sym-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.vsl-at-mic{font-family:var(--font-mono,monospace);font-size:10px;font-weight:700;padding:1px 5px;border-radius:4px;border:1px solid var(--at-border);color:var(--at-muted);letter-spacing:.04em}
.vsl-at-item{cursor:pointer}
.vsl-at-item.is-chart-active{border-color:var(--vsl-at-accent,#2563eb);box-shadow:0 0 0 1px var(--vsl-at-accent,#2563eb)}
.vsl-at-chart-box{margin-bottom:14px;padding:12px 14px;border-radius:12px;background:var(--at-card);border:1px solid var(--at-border)}
.vsl-at-chart-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:10px}
.vsl-at-chart-meta{display:flex;align-items:center;flex-wrap:wrap;gap:10px;min-width:0;max-width:100%}
.vsl-at-chart-select{padding:5px 10px;border-radius:8px;border:1px solid var(--at-border);background:var(--at-bg);color:var(--at-ink);font:inherit;font-size:.78rem;font-weight:700;max-width:100%;min-width:0}
.vsl-at-chart-chg{font-family:var(--font-mono,monospace);font-size:.8rem;font-weight:800;font-variant-numeric:tabular-nums}
.vsl-at-chart-chg.is-up{color:#10b981}
.vsl-at-chart-chg.is-down{color:#f43f5e}
.vsl-at-chart-range{font-family:var(--font-mono,monospace);font-size:.74rem;color:var(--at-muted);font-variant-numeric:tabular-nums}
.vsl-at-periods{display:inline-flex;flex-wrap:wrap;gap:4px}
.vsl-at-periods button{padding:4px 8px;border-radius:6px;border:1px solid var(--at-border);background:transparent;color:var(--at-muted);font-family:var(--font-mono,monospace);font-size:.72rem;font-weight:700;cursor:pointer;transition:all .15s ease}
.vsl-at-periods button:hover{border-color:var(--vsl-at-accent,#2563eb);color:var(--at-ink)}
.vsl-at-periods button.is-active{background:var(--vsl-at-accent,#2563eb);color:#fff;border-color:transparent}
.vsl-at-chart-stage{position:relative;user-select:none;touch-action:pan-y}
.vsl-at-chart-stage svg{width:100%;height:auto;display:block;cursor:crosshair}
.vsl-at-chart-tip{position:absolute;top:10px;z-index:20;pointer-events:none;min-width:154px;padding:8px 11px;border-radius:10px;background:rgba(15,23,42,.95);color:#f8fafc;border:1px solid rgba(148,163,184,.34);box-shadow:0 12px 28px -10px rgba(2,6,23,.55);font-size:.74rem;line-height:1.35;transform:translateX(-50%);white-space:nowrap}
.vsl-at-chart-tip[hidden]{display:none!important}
.vsl-at-chart-tip-date{font-family:var(--font-mono,monospace);font-size:10px;color:#94a3b8;margin-bottom:2px}
.vsl-at-chart-tip-price{font-family:var(--font-mono,monospace);font-size:.94rem;font-weight:800;font-variant-numeric:tabular-nums;color:#ffffff}
.vsl-at-chart-tip-delta{font-family:var(--font-mono,monospace);font-size:11px;font-weight:700;font-variant-numeric:tabular-nums;margin-top:2px}
.vsl-at-chart-tip-delta.is-up{color:#34d399}
.vsl-at-chart-tip-delta.is-down{color:#fb7185}`);
  }

  // Customizable Stock Ticker Block (10 Themes + Pure CSS Marquee)
  if (manifest.hasStockTicker) {
    parts.push(`
.vsl-stock-ticker{--st-bg:#05080f;--st-ink:#f8fafc;--st-muted:#94a3b8;--st-border:rgba(34,197,94,.28);--st-up:#22c55e;--st-down:#f43f5e;--st-sep:rgba(148,163,184,.35);--st-badge-bg:rgba(34,197,94,.16);--st-badge-ink:#4ade80;margin:24px 0;display:flex;align-items:center;gap:12px;padding:10px 14px;border-radius:12px;background:var(--st-bg);color:var(--st-ink);border:1px solid var(--st-border);overflow:hidden;font-family:var(--font-mono,ui-monospace,monospace)}
.vsl-st-size-compact{padding:7px 12px;font-size:.76rem}
.vsl-st-size-standard,.vsl-st-size-normal{padding:10px 14px;font-size:.84rem}
.vsl-st-size-large{padding:14px 18px;font-size:.96rem}
.vsl-st-live{display:inline-flex;align-items:center;gap:7px;padding:4px 9px;border-radius:7px;background:var(--st-badge-bg);color:var(--st-badge-ink);font-size:.68rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;white-space:nowrap;flex-shrink:0}
.vsl-st-live i{width:7px;height:7px;border-radius:999px;background:currentColor;display:inline-block;animation:vslStPulse 1.8s ease-in-out infinite}
.vsl-st-viewport{position:relative;flex:1;min-width:0;overflow:hidden;mask-image:linear-gradient(90deg,transparent,#000 3%,#000 97%,transparent);-webkit-mask-image:linear-gradient(90deg,transparent,#000 3%,#000 97%,transparent)}
.vsl-st-track{display:flex;width:max-content;animation:vslStMarquee var(--vsl-st-dur,30s) linear infinite;will-change:transform}
.vsl-stock-ticker.is-reverse .vsl-st-track{animation-direction:reverse}
.vsl-stock-ticker.is-pause-hover:hover .vsl-st-track,.vsl-stock-ticker.vsl-st-paused .vsl-st-track,.vsl-tab-hidden .vsl-st-track{animation-play-state:paused}
.vsl-st-group{display:inline-flex;align-items:center;gap:18px;padding-right:18px;flex-shrink:0}
.vsl-st-item{display:inline-flex;align-items:baseline;gap:8px;white-space:nowrap;font-variant-numeric:tabular-nums}
.vsl-st-sym{font-weight:800;letter-spacing:.03em;color:var(--st-ink)}
.vsl-st-ex{font-size:.68em;font-weight:700;padding:1px 5px;border-radius:4px;border:1px solid var(--st-border);color:var(--st-muted)}
.vsl-st-name{font-family:var(--font-sans,system-ui,sans-serif);font-size:.82em;color:var(--st-muted)}
.vsl-st-price{font-weight:700;color:var(--st-ink)}
.vsl-st-chg{font-weight:800;font-size:.86em}
.vsl-st-chg.is-up{color:var(--st-up)}
.vsl-st-chg.is-down{color:var(--st-down)}
.vsl-st-vol{font-size:.76em;color:var(--st-muted)}
.vsl-st-sep{color:var(--st-sep);font-weight:700}
@keyframes vslStMarquee{from{transform:translate3d(0,0,0)}to{transform:translate3d(-50%,0,0)}}
@keyframes vslStPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(.82)}}
/* 20 Customizable Stock Ticker Themes */
.vsl-st-theme-wall-street-led{--st-bg:#05080f;--st-ink:#ecfdf5;--st-muted:#86efac;--st-border:rgba(34,197,94,.34);--st-up:#4ade80;--st-down:#fb7185;--st-badge-bg:rgba(34,197,94,.16);--st-badge-ink:#4ade80}
.vsl-st-theme-bloomberg-amber{--st-bg:#090b10;--st-ink:#fef3c7;--st-muted:#d97706;--st-border:rgba(245,158,11,.36);--st-up:#34d399;--st-down:#fb7185;--st-badge-bg:rgba(245,158,11,.18);--st-badge-ink:#fbbf24}
.vsl-st-theme-swiss-editorial{--st-bg:#ffffff;--st-ink:#0a0a0a;--st-muted:#525252;--st-border:#d4d4d4;--st-up:#059669;--st-down:#dc2626;--st-badge-bg:#fee2e2;--st-badge-ink:#b91c1c;border-radius:4px;border-top:2px solid var(--vsl-st-accent,#dc2626)}
.vsl-st-theme-glass-ribbon{--st-bg:rgba(255,255,255,.82);--st-ink:#0f172a;--st-muted:#475569;--st-border:rgba(37,99,235,.26);--st-up:#059669;--st-down:#e11d48;--st-badge-bg:rgba(37,99,235,.12);--st-badge-ink:#1d4ed8;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
.vsl-st-theme-minimal-slate{--st-bg:#f8fafc;--st-ink:#0f172a;--st-muted:#64748b;--st-border:rgba(15,23,42,.12);--st-up:#059669;--st-down:#e11d48;--st-badge-bg:#e2e8f0;--st-badge-ink:#1e293b}
.vsl-st-theme-emerald-desk{--st-bg:#041f18;--st-ink:#ecfdf5;--st-muted:#6ee7b7;--st-border:rgba(16,185,129,.34);--st-up:#34d399;--st-down:#fb7185;--st-badge-bg:rgba(16,185,129,.18);--st-badge-ink:#34d399}
.vsl-st-theme-obsidian-neon{--st-bg:#090517;--st-ink:#f5f3ff;--st-muted:#a5b4fc;--st-border:rgba(6,182,212,.36);--st-up:#22d3ee;--st-down:#f472b6;--st-badge-bg:rgba(6,182,212,.18);--st-badge-ink:#22d3ee}
.vsl-st-theme-broadsheet-ink{--st-bg:#fbf8f1;--st-ink:#1c1917;--st-muted:#57534e;--st-border:#d6d3d1;--st-up:#15803d;--st-down:#b91c1c;--st-badge-bg:#e7e5e4;--st-badge-ink:#1c1917;border-radius:3px;border-top:3px double #1c1917;border-bottom:3px double #1c1917}
.vsl-st-theme-cobalt-pulse{--st-bg:linear-gradient(90deg,#0f172a,#1e3a8a,#0f172a);--st-ink:#eff6ff;--st-muted:#93c5fd;--st-border:rgba(96,165,250,.35);--st-up:#4ade80;--st-down:#fda4af;--st-badge-bg:rgba(96,165,250,.2);--st-badge-ink:#bfdbfe}
.vsl-st-theme-warm-monograph{--st-bg:#f5f0e6;--st-ink:#292524;--st-muted:#78716c;--st-border:#d6ccc2;--st-up:#0f766e;--st-down:#be123c;--st-badge-bg:#e7dfd3;--st-badge-ink:#7c2d12}
.vsl-st-theme-tokyo-exchange{--st-bg:#090b1a;--st-ink:#f8fafc;--st-muted:#fda4af;--st-border:rgba(244,63,94,.34);--st-up:#34d399;--st-down:#fb7185;--st-badge-bg:rgba(244,63,94,.18);--st-badge-ink:#fb7185}
.vsl-st-theme-zurich-private{--st-bg:#fafaf7;--st-ink:#14241e;--st-muted:#5c6b63;--st-border:#dcded6;--st-up:#0f766e;--st-down:#be123c;--st-badge-bg:rgba(15,118,110,.12);--st-badge-ink:#0f766e;border-top:2px solid #0f766e}
.vsl-st-theme-london-ftse{--st-bg:#fff1e5;--st-ink:#1c1917;--st-muted:#78716c;--st-border:#e6d5c5;--st-up:#15803d;--st-down:#9f1239;--st-badge-bg:rgba(159,18,57,.12);--st-badge-ink:#9f1239}
.vsl-st-theme-carbon-stripe{--st-bg:#111317;--st-ink:#e2e8f0;--st-muted:#94a3b8;--st-border:rgba(148,163,184,.24);--st-up:#34d399;--st-down:#fb7185;--st-badge-bg:rgba(148,163,184,.16);--st-badge-ink:#e2e8f0}
.vsl-st-theme-emerald-tape{--st-bg:#042f2e;--st-ink:#ecfdf5;--st-muted:#5eead4;--st-border:rgba(52,211,153,.32);--st-up:#34d399;--st-down:#fda4af;--st-badge-bg:rgba(52,211,153,.18);--st-badge-ink:#6ee7b7}
.vsl-st-theme-amber-matrix{--st-bg:#120e07;--st-ink:#fde68a;--st-muted:#d97706;--st-border:rgba(251,191,36,.34);--st-up:#4ade80;--st-down:#fb7185;--st-badge-bg:rgba(251,191,36,.16);--st-badge-ink:#fbbf24}
.vsl-st-theme-frost-minimal{--st-bg:rgba(240,249,255,.88);--st-ink:#0c4a6e;--st-muted:#0369a1;--st-border:rgba(2,132,199,.24);--st-up:#059669;--st-down:#e11d48;--st-badge-bg:rgba(2,132,199,.12);--st-badge-ink:#0284c7;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
.vsl-st-theme-midnight-indigo{--st-bg:linear-gradient(90deg,#111638,#1e1b4b,#111638);--st-ink:#eef2ff;--st-muted:#a5b4fc;--st-border:rgba(129,140,248,.34);--st-up:#4ade80;--st-down:#fb7185;--st-badge-bg:rgba(129,140,248,.2);--st-badge-ink:#c7d2fe}
.vsl-st-theme-copper-desk{--st-bg:#1c1410;--st-ink:#fef3c7;--st-muted:#d97706;--st-border:rgba(217,119,6,.36);--st-up:#4ade80;--st-down:#fb7185;--st-badge-bg:rgba(217,119,6,.2);--st-badge-ink:#fbbf24}
.vsl-st-theme-rose-quartz{--st-bg:#fdf2f8;--st-ink:#3f1d2e;--st-muted:#9d174d;--st-border:rgba(190,24,93,.22);--st-up:#059669;--st-down:#be123c;--st-badge-bg:rgba(190,24,93,.12);--st-badge-ink:#be185d}
@media(prefers-reduced-motion:reduce){.vsl-st-viewport{overflow-x:auto;mask-image:none;-webkit-mask-image:none}.vsl-st-track{animation:none!important}.vsl-st-group[aria-hidden="true"]{display:none}}`);
  }

  // Picture Block Pixel Image Reveal Animation
  if (manifest.hasPixelImage) {
    parts.push(`
.vsl-pixel-img-wrap{position:relative;display:block;overflow:hidden}
.vsl-pixel-base{display:block;width:100%;height:auto;opacity:0;transition:opacity .25s ease}
.vsl-pixel-tile{position:absolute;inset:0;opacity:0;pointer-events:none;transition:opacity var(--vsl-px-dur,420ms) cubic-bezier(.22,1,.36,1) var(--vsl-px-delay,0ms)}
.vsl-pixel-tile img{width:100%;height:100%;object-fit:cover;display:block}
.vsl-pixel-img-wrap.has-pixel-gray .vsl-pixel-tile img{filter:grayscale(100%) contrast(1.06);transition:filter var(--vsl-px-color-dur,1200ms) ease-out var(--vsl-px-delay,0ms)}
.vsl-pixel-img-wrap.is-revealed .vsl-pixel-tile{opacity:1}
.vsl-pixel-img-wrap.is-revealed.has-pixel-gray .vsl-pixel-tile img{filter:grayscale(0%) contrast(1)}
@media(prefers-reduced-motion:reduce){.vsl-pixel-base{opacity:1!important}.vsl-pixel-tile{display:none!important}}`);
  }

  // Packery-Style Draggable Masonry Mosaic
  if (manifest.hasPackeryMasonry) {
    parts.push(`
.vsl-packery-toolbar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin:20px 0 8px;font-size:.76rem;color:var(--muted,#64748b)}
.vsl-packery-reset{padding:4px 10px;border-radius:7px;border:1px solid rgba(15,23,42,.18);background:var(--surface,#fff);color:var(--ink,#0f172a);font:inherit;font-size:.72rem;font-weight:600;cursor:pointer}
.vsl-packery-reset:hover{border-color:var(--accent,#2563eb);color:var(--accent,#2563eb)}
.vsl-mosaic-grid.is-packery{grid-auto-flow:dense}
.vsl-mosaic-grid.is-packery-draggable .vsl-mosaic-tile[draggable="true"]{cursor:grab;position:relative;transition:transform .18s ease,box-shadow .18s ease,opacity .18s ease}
.vsl-mosaic-grid.is-packery-draggable .vsl-mosaic-tile.is-dragging{opacity:.48;transform:scale(.96);cursor:grabbing}
.vsl-mosaic-grid.is-packery-draggable .vsl-mosaic-tile.is-drop-target{outline:2px dashed var(--accent,#2563eb);outline-offset:3px}
.vsl-packery-handle,.vsl-packery-pin{position:absolute;top:10px;right:10px;z-index:4;padding:3px 7px;border-radius:6px;background:rgba(15,23,42,.74);color:#fff;font-size:10px;font-weight:700;letter-spacing:.06em;pointer-events:none}
.vsl-packery-pin{background:rgba(217,119,6,.9)}`);
  }

  // Flickity-Style Interactive Physics Slider
  if (manifest.hasFlickitySlider) {
    parts.push(`
.vsl-flickity{margin:28px 0;position:relative;outline:none}
.vsl-flickity.is-full-width{width:100vw;max-width:100vw;margin-left:calc(50% - 50vw);margin-right:calc(50% - 50vw)}
.vsl-flickity.is-full-width .vsl-flk-header{max-width:1200px;margin-left:auto;margin-right:auto;padding:0 20px}
.vsl-flickity.is-full-width .vsl-flk-stage,.vsl-flickity.is-full-width .vsl-flk-cell{border-radius:0}
.vsl-flk-header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px}
.vsl-flk-header h3{margin:0;font-size:1.05rem;font-weight:700}
.vsl-flk-counter{font-family:var(--font-mono,monospace);font-size:.78rem;font-variant-numeric:tabular-nums;opacity:.72}
.vsl-flk-frame{position:relative;display:flex;align-items:stretch;gap:12px}
.vsl-flk-stage{position:relative;flex:1;min-width:0;border-radius:var(--radius,14px);overflow:hidden;background:#0f172a}
.vsl-flk-viewport{overflow:hidden;width:100%;height:var(--vsl-flk-h,420px);touch-action:pan-y;user-select:none}
.vsl-flickity.is-draggable .vsl-flk-viewport{cursor:grab}
.vsl-flickity.is-dragging .vsl-flk-viewport{cursor:grabbing}
.vsl-flk-track{display:flex;height:100%;gap:var(--vsl-flk-gap,14px);transition:transform .45s cubic-bezier(.22,1,.36,1);will-change:transform}
.vsl-flickity.is-dragging .vsl-flk-track{transition:none}
.vsl-flk-cell{position:relative;flex:0 0 calc((100% - (var(--vsl-flk-groups,1) - 1) * var(--vsl-flk-gap,14px)) / var(--vsl-flk-groups,1));height:100%;overflow:hidden;border-radius:var(--radius,12px);background:#0f172a}
.vsl-flickity.is-fade .vsl-flk-track{display:block;position:relative;transform:none!important}
.vsl-flickity.is-fade .vsl-flk-cell{position:absolute;inset:0;opacity:0;pointer-events:none;transition:opacity .45s ease}
.vsl-flickity.is-fade .vsl-flk-cell.is-selected{opacity:1;pointer-events:auto;z-index:2}
.vsl-flk-media{position:absolute;inset:0;overflow:hidden}
.vsl-flk-media img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .45s cubic-bezier(.22,1,.36,1)}
.vsl-flickity.has-parallax .vsl-flk-media img{width:116%;max-width:none;margin-left:-8%;will-change:transform}
.vsl-flk-caption{position:absolute;left:0;right:0;bottom:0;padding:24px 22px 20px;background:linear-gradient(180deg,transparent,rgba(2,6,23,.84) 70%);color:#f8fafc;display:flex;flex-direction:column;gap:4px}
.vsl-flk-badge{align-self:flex-start;font-family:var(--font-mono,monospace);font-size:10px;font-weight:800;letter-spacing:.08em;padding:2px 7px;border-radius:5px;background:var(--vsl-flk-accent,#2563eb);color:#fff}
.vsl-flk-caption h4{margin:2px 0 0;font-size:1.1rem;font-weight:700;color:#fff}
.vsl-flk-caption p{margin:0;font-size:.86rem;color:rgba(241,245,249,.88);max-width:62ch}
.vsl-flk-link{margin-top:6px;align-self:flex-start;font-size:.8rem;font-weight:700;color:#93c5fd;text-decoration:none}
.vsl-flk-link:hover{text-decoration:underline}
.vsl-flk-nav{position:absolute;top:50%;transform:translateY(-50%);z-index:6;width:40px;height:40px;border-radius:999px;border:1px solid rgba(255,255,255,.28);background:rgba(15,23,42,.64);color:#fff;font-size:24px;line-height:1;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;backdrop-filter:blur(6px);transition:background .15s ease,transform .15s ease}
.vsl-flk-nav:hover{background:var(--vsl-flk-accent,#2563eb);transform:translateY(-50%) scale(1.06)}
.vsl-flk-prev{left:12px}
.vsl-flk-next{right:12px}
.vsl-flk-selectors{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;z-index:6}
.vsl-flk-selectors.is-pos-bottom-outside{margin-top:12px}
.vsl-flk-selectors.is-pos-bottom-inside{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);padding:6px 10px;border-radius:999px;background:rgba(15,23,42,.56);backdrop-filter:blur(6px)}
.vsl-flk-selectors.is-pos-top-inside{position:absolute;left:50%;top:12px;transform:translateX(-50%);padding:6px 10px;border-radius:999px;background:rgba(15,23,42,.56);backdrop-filter:blur(6px)}
.vsl-flk-selectors.is-pos-left,.vsl-flk-selectors.is-pos-right{flex-direction:column;justify-content:center;padding:8px 4px}
.vsl-flk-sel-btn{border:0;padding:0;cursor:pointer;transition:all .18s ease}
.vsl-flk-sel-dots{width:9px;height:9px;border-radius:999px;background:rgba(148,163,184,.55)}
.vsl-flk-sel-dots.is-active{width:24px;background:var(--vsl-flk-accent,#2563eb)}
.vsl-flk-selectors.is-pos-left .vsl-flk-sel-dots.is-active,.vsl-flk-selectors.is-pos-right .vsl-flk-sel-dots.is-active{width:9px;height:24px}
.vsl-flk-sel-bars{width:30px;height:4px;border-radius:99px;background:rgba(148,163,184,.45)}
.vsl-flk-sel-bars.is-active{width:46px;background:var(--vsl-flk-accent,#2563eb)}
.vsl-flk-sel-num{padding:4px 9px;border-radius:7px;font-family:var(--font-mono,monospace);font-size:.74rem;font-weight:700;background:rgba(148,163,184,.22);color:var(--ink,#0f172a)}
.vsl-flk-selectors.is-pos-bottom-inside .vsl-flk-sel-num,.vsl-flk-selectors.is-pos-top-inside .vsl-flk-sel-num{color:#f8fafc}
.vsl-flk-sel-num.is-active{background:var(--vsl-flk-accent,#2563eb);color:#fff}
.vsl-flk-sel-thumb{width:54px;height:36px;border-radius:6px;overflow:hidden;border:2px solid transparent;opacity:.65}
.vsl-flk-sel-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.vsl-flk-sel-thumb.is-active{border-color:var(--vsl-flk-accent,#2563eb);opacity:1}
@media(max-width:768px){.vsl-flk-cell{flex:0 0 100%!important}.vsl-flk-frame{flex-direction:column}.vsl-flk-selectors.is-pos-left,.vsl-flk-selectors.is-pos-right{flex-direction:row}}`);
  }

  // Infinite Scroll Post Reader (with Paywall Custom/Default Picture & Unlock CTA)
  if (manifest.hasInfiniteScroll) {
    parts.push(`
.vsl-inf-scroll{margin:30px 0}
.vsl-inf-head{margin-bottom:18px}
.vsl-inf-head h3{margin:0;font-size:1.25rem;font-weight:700}
.vsl-inf-head p{margin:4px 0 0;font-size:.88rem;opacity:.75}
.vsl-inf-list{display:grid;gap:18px}
.vsl-inf-layout-cards .vsl-inf-list{grid-template-columns:repeat(auto-fill,minmax(280px,1fr))}
.vsl-inf-layout-editorial .vsl-inf-list{grid-template-columns:1fr}
.vsl-inf-layout-compact .vsl-inf-list{grid-template-columns:1fr;gap:12px}
.vsl-inf-card{border-radius:var(--radius,14px);border:var(--border,1px solid rgba(15,23,42,.12));background:var(--surface,#fff);overflow:hidden;display:flex;flex-direction:column;transition:transform .18s ease,box-shadow .18s ease}
.vsl-inf-card:hover{transform:translateY(-2px);box-shadow:0 12px 28px -12px rgba(15,23,42,.18)}
.vsl-inf-layout-editorial .vsl-inf-card{display:grid;grid-template-columns:minmax(220px,34%) 1fr}
.vsl-inf-thumb,.vsl-inf-pw-media{position:relative;display:block;overflow:hidden;background:#0f172a;min-height:190px}
.vsl-inf-thumb img,.vsl-inf-pw-media img{width:100%;height:100%;object-fit:cover;display:block}
.vsl-inf-body{padding:18px 20px;display:flex;flex-direction:column;gap:8px;justify-content:center}
.vsl-inf-meta{display:flex;flex-wrap:wrap;gap:10px;font-size:.74rem;opacity:.7;font-family:var(--font-mono,monospace)}
.vsl-inf-title{margin:0;font-size:1.08rem;line-height:1.35}
.vsl-inf-title a{color:inherit;text-decoration:none}
.vsl-inf-title a:hover{color:var(--vsl-inf-accent,#2563eb)}
.vsl-inf-excerpt{margin:0;font-size:.88rem;opacity:.82;line-height:1.55}
.vsl-inf-read{align-self:flex-start;margin-top:4px;font-size:.82rem;font-weight:700;color:var(--vsl-inf-accent,#2563eb);text-decoration:none}
.vsl-inf-paywall-card{border-color:rgba(217,119,6,.45);background:linear-gradient(135deg,var(--surface,#fff),rgba(251,191,36,.08))}
.vsl-inf-pw-badge{position:absolute;top:12px;left:12px;padding:4px 10px;border-radius:6px;background:rgba(15,23,42,.86);color:#fde68a;font-size:.72rem;font-weight:700;letter-spacing:.04em}
.vsl-inf-pw-heading{margin:2px 0 0;font-size:.88rem;font-weight:700;color:#b45309}
.vsl-inf-pw-btn{align-self:flex-start;margin-top:6px;padding:8px 16px;border-radius:8px;background:var(--vsl-inf-accent,#2563eb);color:#fff;font-size:.82rem;font-weight:700;text-decoration:none;transition:filter .15s ease}
.vsl-inf-pw-btn:hover{filter:brightness(1.08)}
.vsl-inf-footer{margin-top:18px;text-align:center}
.vsl-inf-more-btn{padding:10px 20px;border-radius:10px;border:1px solid var(--vsl-inf-accent,#2563eb);background:transparent;color:var(--vsl-inf-accent,#2563eb);font:inherit;font-size:.84rem;font-weight:700;cursor:pointer}
.vsl-inf-more-btn:hover{background:var(--vsl-inf-accent,#2563eb);color:#fff}
.vsl-inf-sentinel{height:4px;width:100%}
.vsl-inf-status{margin:10px 0 0;font-size:.8rem;opacity:.68}
@media(max-width:768px){.vsl-inf-layout-editorial .vsl-inf-card{grid-template-columns:1fr}}`);
  }

  // Interactive Tabs Block
  if (manifest.hasTabsBlock) {
    parts.push(`
.vsl-tabs{margin:28px 0;border-radius:var(--radius,14px);border:var(--border,1px solid rgba(15,23,42,.12));background:var(--surface,#fff);padding:18px 20px}
.vsl-tabs-header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}
.vsl-tabs-header h3{margin:0;font-size:1.08rem;font-weight:700}
.vsl-tabs-hide-btn{padding:5px 11px;border-radius:7px;border:1px solid rgba(15,23,42,.18);background:transparent;color:inherit;font:inherit;font-size:.74rem;font-weight:600;cursor:pointer}
.vsl-tabs-hide-btn:hover{border-color:var(--vsl-tabs-accent,#2563eb);color:var(--vsl-tabs-accent,#2563eb)}
.vsl-tabs-list{display:flex;flex-wrap:wrap;gap:6px}
.vsl-tabs-layout-underline .vsl-tabs-list{border-bottom:1px solid rgba(15,23,42,.14);padding-bottom:0;gap:16px}
.vsl-tab-btn{display:inline-flex;align-items:center;gap:7px;padding:9px 14px;border:0;background:transparent;color:inherit;opacity:.72;font:inherit;font-size:.86rem;font-weight:600;cursor:pointer;position:relative;transition:all .16s ease;text-align:left}
.vsl-tab-btn:hover,.vsl-tab-btn.is-active{opacity:1;color:var(--vsl-tabs-accent,#2563eb)}
.vsl-tabs-layout-underline .vsl-tab-btn{padding:10px 2px 11px;border-bottom:2px solid transparent;margin-bottom:-1px}
.vsl-tabs-layout-underline .vsl-tab-btn.is-active{border-bottom-color:var(--vsl-tabs-accent,#2563eb)}
.vsl-tabs-layout-pills .vsl-tab-btn{border-radius:999px;border:1px solid rgba(15,23,42,.14)}
.vsl-tabs-layout-pills .vsl-tab-btn.is-active{background:var(--vsl-tabs-accent,#2563eb);color:#fff;border-color:transparent}
.vsl-tabs-layout-boxed .vsl-tab-btn{border-radius:9px 9px 0 0;border:1px solid transparent}
.vsl-tabs-layout-boxed .vsl-tab-btn.is-active{border-color:rgba(15,23,42,.14);border-bottom-color:var(--surface,#fff);background:var(--surface,#fff)}
.vsl-tabs-layout-vertical .vsl-tabs-shell{display:grid;grid-template-columns:minmax(180px,240px) 1fr;gap:18px;align-items:start}
.vsl-tabs-layout-vertical .vsl-tabs-list{flex-direction:column;border-right:1px solid rgba(15,23,42,.12);padding-right:12px}
.vsl-tabs-layout-vertical .vsl-tab-btn{width:100%;border-radius:9px}
.vsl-tabs-layout-vertical .vsl-tab-btn.is-active{background:color-mix(in srgb,var(--vsl-tabs-accent,#2563eb) 12%,transparent)}
.vsl-tab-label{line-height:1.25}
.vsl-tab-badge{font-family:var(--font-mono,monospace);font-size:10px;font-weight:700;padding:1px 6px;border-radius:4px;background:rgba(148,163,184,.2)}
.vsl-tab-sub{display:none}
.vsl-tabs-panels{padding-top:16px}
.vsl-tabs-layout-vertical .vsl-tabs-panels{padding-top:0}
.vsl-tab-panel[hidden],.vsl-tabs-placeholder[hidden]{display:none!important}
.vsl-tab-panel>*:first-child{margin-top:0}
.vsl-tab-panel>*:last-child{margin-bottom:0}
.vsl-tabs-placeholder{padding:18px;border-radius:10px;border:1px dashed rgba(148,163,184,.45);font-size:.84rem;opacity:.75;text-align:center}
@media(max-width:768px){.vsl-tabs-layout-vertical .vsl-tabs-shell{grid-template-columns:1fr}.vsl-tabs-layout-vertical .vsl-tabs-list{flex-direction:row;border-right:0;border-bottom:1px solid rgba(15,23,42,.12);padding-right:0;padding-bottom:10px}}`);
  }

  // Interactive Poll Block — 10 Customizable Designs + Unique IP Vote
  if (manifest.hasPollBlock) {
    parts.push(`
.vsl-poll{--poll-bg:#ffffff;--poll-ink:#0f172a;--poll-muted:#475569;--poll-border:rgba(15,23,42,.14);--poll-opt-bg:rgba(248,250,252,.9);margin:28px 0;position:relative;border-radius:16px;overflow:hidden;background:var(--poll-bg);color:var(--poll-ink);border:1px solid var(--poll-border)}
.vsl-poll-scrim{position:absolute;inset:0;background:var(--vsl-poll-scrim,rgba(2,6,23,.62));pointer-events:none;z-index:1}
.vsl-poll-inner{position:relative;z-index:2;padding:22px 24px;display:flex;flex-direction:column;gap:16px}
.vsl-poll.has-custom-bg{--poll-ink:#f8fafc;--poll-muted:rgba(226,232,240,.85);--poll-border:rgba(255,255,255,.22);--poll-opt-bg:rgba(15,23,42,.52)}
.vsl-poll-head{display:flex;align-items:flex-start;gap:12px}
.vsl-poll-icon{width:42px;height:42px;border-radius:11px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;background:color-mix(in srgb,var(--vsl-poll-accent,#2563eb) 16%,transparent);color:var(--vsl-poll-accent,#2563eb)}
.vsl-poll.has-custom-bg .vsl-poll-icon{background:rgba(255,255,255,.15);color:#ffffff}
.vsl-poll-question{margin:0;font-size:1.12rem;font-weight:700;line-height:1.35;color:var(--poll-ink)}
.vsl-poll-desc{margin:4px 0 0;font-size:.84rem;color:var(--poll-muted);line-height:1.5}
.vsl-poll-ballot{display:flex;flex-direction:column;gap:9px}
.vsl-poll-ballot[hidden],.vsl-poll-results[hidden]{display:none!important}
.vsl-poll-opt{width:100%;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:11px;border:1.5px solid var(--poll-border);background:var(--poll-opt-bg);color:var(--poll-ink);text-align:left;font:inherit;cursor:pointer;transition:border-color .16s ease,transform .15s ease,background .16s ease}
.vsl-poll-opt:hover{border-color:var(--vsl-poll-accent,#2563eb);transform:translateX(2px)}
.vsl-poll-opt.is-selected{border-color:var(--vsl-poll-accent,#2563eb);box-shadow:0 0 0 2px color-mix(in srgb,var(--vsl-poll-accent,#2563eb) 28%,transparent)}
.vsl-poll-radio{width:18px;height:18px;border-radius:999px;border:2px solid var(--poll-muted);flex-shrink:0;position:relative;transition:border-color .15s ease}
.vsl-poll-opt.is-selected .vsl-poll-radio{border-color:var(--vsl-poll-accent,#2563eb)}
.vsl-poll-opt.is-selected .vsl-poll-radio::after{content:"";position:absolute;inset:3px;border-radius:999px;background:var(--vsl-poll-accent,#2563eb)}
.vsl-poll-opt-copy{display:flex;flex-direction:column;gap:2px}
.vsl-poll-opt-copy strong{font-size:.9rem;font-weight:600}
.vsl-poll-opt-copy small{font-size:.76rem;color:var(--poll-muted)}
.vsl-poll-actions{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-top:6px}
.vsl-poll-submit{padding:10px 22px;border-radius:10px;border:0;background:var(--vsl-poll-accent,#2563eb);color:#ffffff;font:inherit;font-size:.86rem;font-weight:700;cursor:pointer;transition:opacity .15s ease,transform .15s ease}
.vsl-poll-submit:disabled{opacity:.45;cursor:not-allowed}
.vsl-poll-submit:not(:disabled):hover{filter:brightness(1.08);transform:translateY(-1px)}
.vsl-poll-hint{font-size:.76rem;color:var(--poll-muted)}
.vsl-poll-results{display:flex;flex-direction:column;gap:12px}
.vsl-poll-res-row{display:flex;flex-direction:column;gap:5px}
.vsl-poll-res-top{display:flex;align-items:baseline;justify-content:space-between;gap:10px;font-size:.86rem}
.vsl-poll-res-label{font-weight:600;color:var(--poll-ink)}
.vsl-poll-res-stat{font-family:var(--font-mono,monospace);font-size:.78rem;font-weight:700;font-variant-numeric:tabular-nums;color:var(--poll-muted)}
.vsl-poll-res-track{height:10px;border-radius:999px;background:rgba(148,163,184,.24);overflow:hidden}
.vsl-poll-res-fill{height:100%;border-radius:999px;background:var(--vsl-poll-accent,#2563eb);transition:width .6s cubic-bezier(.22,1,.36,1)}
.vsl-poll-res-row.is-chosen .vsl-poll-res-label::after{content:"Your vote";display:inline-block;margin-left:8px;padding:1px 7px;border-radius:999px;font-size:.68rem;font-weight:700;background:color-mix(in srgb,var(--vsl-poll-accent,#2563eb) 14%,transparent);color:var(--vsl-poll-accent,#2563eb);vertical-align:middle}
.vsl-poll.has-custom-bg .vsl-poll-res-row.is-chosen .vsl-poll-res-label::after,.vsl-poll-design-midnight-glass .vsl-poll-res-row.is-chosen .vsl-poll-res-label::after,.vsl-poll-design-gradient-aurora .vsl-poll-res-row.is-chosen .vsl-poll-res-label::after,.vsl-poll-design-split-visual .vsl-poll-res-row.is-chosen .vsl-poll-res-label::after,.vsl-poll-design-cyber-slate .vsl-poll-res-row.is-chosen .vsl-poll-res-label::after,.vsl-poll-design-forest-botanical .vsl-poll-res-row.is-chosen .vsl-poll-res-label::after,.vsl-poll-design-royal-velvet .vsl-poll-res-row.is-chosen .vsl-poll-res-label::after,.vsl-poll-design-solar-ember .vsl-poll-res-row.is-chosen .vsl-poll-res-label::after,.vsl-poll-design-oceanic-depth .vsl-poll-res-row.is-chosen .vsl-poll-res-label::after,.vsl-poll-design-copper-industrial .vsl-poll-res-row.is-chosen .vsl-poll-res-label::after{background:rgba(255,255,255,.2);color:#ffffff}
.vsl-poll-foot{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding-top:10px;border-top:1px solid var(--poll-border);font-size:.76rem;color:var(--poll-muted)}
.vsl-poll-total{font-family:var(--font-mono,monospace);font-weight:700;font-variant-numeric:tabular-nums}
/* 20 Poll Designs */
.vsl-poll-design-editorial-card{--poll-bg:#ffffff;--poll-ink:#0f172a;--poll-muted:#475569;--poll-border:rgba(15,23,42,.14);--poll-opt-bg:#f8fafc;box-shadow:0 10px 28px -14px rgba(15,23,42,.18)}
.vsl-poll-design-midnight-glass{--poll-bg:linear-gradient(135deg,#090d16,#111827);--poll-ink:#f8fafc;--poll-muted:#94a3b8;--poll-border:rgba(56,189,248,.28);--poll-opt-bg:rgba(255,255,255,.06)}
.vsl-poll-design-swiss-minimal{--poll-bg:#ffffff;--poll-ink:#0a0a0a;--poll-muted:#525252;--poll-border:#d4d4d4;--poll-opt-bg:#ffffff;border-radius:4px;border-top:3px solid var(--vsl-poll-accent,#dc2626)}
.vsl-poll-design-gradient-aurora{--poll-bg:linear-gradient(135deg,#1e1b4b,#4c1d95,#1d4ed8);--poll-ink:#ffffff;--poll-muted:rgba(224,231,255,.86);--poll-border:rgba(255,255,255,.22);--poll-opt-bg:rgba(255,255,255,.1)}
.vsl-poll-design-brutalist-ink{--poll-bg:#fffbeb;--poll-ink:#09090b;--poll-muted:#3f3f46;--poll-border:#09090b;--poll-opt-bg:#ffffff;border-width:2px;border-radius:6px;box-shadow:5px 5px 0 #09090b}
.vsl-poll-design-emerald-ledger{--poll-bg:#f0fdf4;--poll-ink:#052e16;--poll-muted:#166534;--poll-border:rgba(5,150,105,.28);--poll-opt-bg:#ffffff}
.vsl-poll-design-warm-monograph{--poll-bg:#faf7f2;--poll-ink:#1c1917;--poll-muted:#57534e;--poll-border:#d6d3d1;--poll-opt-bg:#ffffff;font-family:var(--font-display,Georgia,serif)}
.vsl-poll-design-cobalt-modern{--poll-bg:#eff6ff;--poll-ink:#0f172a;--poll-muted:#1e40af;--poll-border:rgba(37,99,235,.26);--poll-opt-bg:#ffffff}
.vsl-poll-design-compact-strip{--poll-bg:#ffffff;--poll-ink:#0f172a;--poll-muted:#64748b;--poll-border:rgba(15,23,42,.14);--poll-opt-bg:#f8fafc}
.vsl-poll-design-compact-strip .vsl-poll-inner{padding:16px 18px;gap:12px}
.vsl-poll-design-compact-strip .vsl-poll-opt{padding:9px 12px}
.vsl-poll-design-split-visual{--poll-bg:#0f172a;--poll-ink:#f8fafc;--poll-muted:#cbd5e1;--poll-border:rgba(245,158,11,.35);--poll-opt-bg:rgba(255,255,255,.06);border-top:4px solid var(--vsl-poll-accent,#f59e0b)}
.vsl-poll-design-cyber-slate{--poll-bg:#0b1117;--poll-ink:#f1f5f9;--poll-muted:#94a3b8;--poll-border:rgba(20,184,166,.32);--poll-opt-bg:rgba(20,184,166,.08);font-family:var(--font-mono,monospace)}
.vsl-poll-design-linen-journal{--poll-bg:#f7f4ec;--poll-ink:#1f291c;--poll-muted:#4d5e48;--poll-border:#d9d4c5;--poll-opt-bg:#ffffff}
.vsl-poll-design-forest-botanical{--poll-bg:linear-gradient(135deg,#052117,#0a3625);--poll-ink:#ecfdf5;--poll-muted:#a7f3d0;--poll-border:rgba(52,211,153,.3);--poll-opt-bg:rgba(255,255,255,.07)}
.vsl-poll-design-royal-velvet{--poll-bg:linear-gradient(135deg,#240a34,#431156,#1b0b29);--poll-ink:#fdf4ff;--poll-muted:#e9d5ff;--poll-border:rgba(234,179,8,.34);--poll-opt-bg:rgba(255,255,255,.08)}
.vsl-poll-design-solar-ember{--poll-bg:linear-gradient(135deg,#7c2d12,#c2410c,#9a3412);--poll-ink:#fff7ed;--poll-muted:#fed7aa;--poll-border:rgba(255,255,255,.24);--poll-opt-bg:rgba(255,255,255,.1)}
.vsl-poll-design-oceanic-depth{--poll-bg:linear-gradient(135deg,#082032,#0c3554);--poll-ink:#f0f9ff;--poll-muted:#bae6fd;--poll-border:rgba(56,189,248,.32);--poll-opt-bg:rgba(255,255,255,.07)}
.vsl-poll-design-monochrome-swiss{--poll-bg:#fafafa;--poll-ink:#111827;--poll-muted:#6b7280;--poll-border:#111827;--poll-opt-bg:#ffffff;border-radius:3px}
.vsl-poll-design-pastel-studio{--poll-bg:linear-gradient(135deg,#fdf2f8,#f5f3ff);--poll-ink:#3f1d2e;--poll-muted:#831843;--poll-border:rgba(219,39,119,.24);--poll-opt-bg:rgba(255,255,255,.88)}
.vsl-poll-design-copper-industrial{--poll-bg:#181615;--poll-ink:#fafaf9;--poll-muted:#d6d3d1;--poll-border:rgba(217,119,6,.36);--poll-opt-bg:rgba(255,255,255,.06);border-left:4px solid var(--vsl-poll-accent,#d97706)}
.vsl-poll-design-arctic-frost{--poll-bg:linear-gradient(135deg,#f0f9ff,#e0f2fe);--poll-ink:#0c4a6e;--poll-muted:#0369a1;--poll-border:rgba(2,132,199,.28);--poll-opt-bg:rgba(255,255,255,.88)}`);
  }

  if (manifest.hasBackgroundBlock) {
    parts.push(`
.vsl-bg-block{position:relative;overflow:hidden;min-height:var(--vsl-bg-h,360px);border-radius:var(--vsl-bg-rad,16px);background:var(--vsl-bg-base,#0b1120);color:var(--vsl-bg-ink,#f8fafc);display:flex;align-items:center;justify-content:center;padding:clamp(28px,5vw,56px) clamp(20px,4vw,44px);margin:28px 0;isolation:isolate;border:1px solid rgba(148,163,184,.16)}
.vsl-bg-block.vsl-bg-v-blank{background:transparent;border:1px dashed rgba(148,163,184,.32)}
.vsl-bg-layer,.vsl-bg-video,.vsl-bg-canvas,.vsl-bg-noise-svg,.vsl-bg-scrim{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.vsl-bg-video{object-fit:cover;z-index:0}
.vsl-bg-video-fallback{background:radial-gradient(circle at 25% 25%,var(--vsl-bg-c1,#38bdf8),transparent 55%),radial-gradient(circle at 80% 75%,var(--vsl-bg-c2,#6366f1),transparent 60%),var(--vsl-bg-base,#0b1120)}
.vsl-bg-canvas{display:block;z-index:1}
.vsl-bg-scrim{background:#020617;opacity:var(--vsl-bg-scrim,0.28);z-index:2}
.vsl-bg-content{position:relative;z-index:3;width:100%;max-width:740px;display:flex;flex-direction:column;gap:14px}
.vsl-bg-content.vsl-bg-align-left{align-items:flex-start;text-align:left;margin-right:auto}
.vsl-bg-content.vsl-bg-align-center{align-items:center;text-align:center;margin:0 auto}
.vsl-bg-content.vsl-bg-align-right{align-items:flex-end;text-align:right;margin-left:auto}
.vsl-bg-title{margin:0;font-size:clamp(1.5rem,3.4vw,2.6rem);line-height:1.12;letter-spacing:-.025em;color:var(--vsl-bg-ink,#f8fafc)}
.vsl-bg-sub{margin:0;font-size:clamp(.95rem,1.4vw,1.1rem);line-height:1.58;opacity:.88;max-width:60ch;color:var(--vsl-bg-ink,#f8fafc)}
.vsl-bg-actions{margin-top:6px;display:flex;gap:10px;flex-wrap:wrap}
.vsl-bg-cta{display:inline-flex;align-items:center;justify-content:center;padding:10px 20px;border-radius:10px;background:var(--vsl-bg-c1,#38bdf8);color:#090d16;font-weight:700;font-size:.9rem;text-decoration:none;box-shadow:0 10px 24px -10px color-mix(in srgb,var(--vsl-bg-c1,#38bdf8) 70%,transparent);transition:transform .2s ease,filter .2s ease}
.vsl-bg-cta:hover{transform:translateY(-1px);filter:brightness(1.08)}
.vsl-bg-block.vsl-bg-v-spotlight-shader{background:radial-gradient(ellipse 85% 60% at 50% -10%,color-mix(in srgb,var(--vsl-bg-c1,#38bdf8) 26%,transparent),transparent 70%),var(--vsl-bg-base,#0b1120)}
.vsl-bg-spotlight{overflow:hidden;z-index:0}
.vsl-bg-spot-cone{position:absolute;top:-32%;left:var(--vsl-spot-x,50%);width:130%;height:150%;transform:translateX(-50%) rotate(-14deg);background:conic-gradient(from 180deg at 50% 0%,transparent 0deg,color-mix(in srgb,var(--vsl-bg-c1,#38bdf8) 46%,transparent) 26deg,color-mix(in srgb,var(--vsl-bg-c2,#6366f1) 34%,transparent) 42deg,transparent 68deg);filter:blur(26px);opacity:calc(.55 + var(--vsl-bg-pop,.55) * .45);transition:left .22s ease-out}
.vsl-bg-spot-orb{position:absolute;top:-16%;left:var(--vsl-spot-x,50%);width:48%;height:60%;transform:translateX(-50%);background:radial-gradient(circle,color-mix(in srgb,var(--vsl-bg-c1,#38bdf8) 55%,transparent) 0%,color-mix(in srgb,var(--vsl-bg-c3,#a855f7) 20%,transparent) 45%,transparent 72%);filter:blur(32px);transition:left .22s ease-out}
.vsl-bg-block.is-animated .vsl-bg-spot-cone{animation:vslSpotSweep var(--vsl-bg-dur,12s) ease-in-out infinite alternate}
@keyframes vslSpotSweep{0%{transform:translateX(-56%) rotate(-18deg)}100%{transform:translateX(-44%) rotate(-6deg)}}
.vsl-bg-fallback-ribbon-gradient-shader{background:radial-gradient(ellipse 75% 50% at 20% 30%,color-mix(in srgb,var(--vsl-bg-c1,#38bdf8) 45%,transparent),transparent 65%),radial-gradient(ellipse 70% 50% at 80% 70%,color-mix(in srgb,var(--vsl-bg-c2,#6366f1) 42%,transparent),transparent 65%),linear-gradient(120deg,var(--vsl-bg-base,#0b1120),color-mix(in srgb,var(--vsl-bg-c3,#a855f7) 20%,var(--vsl-bg-base,#0b1120)))}
.vsl-bg-fallback-dot-distortion-shader{background-image:radial-gradient(color-mix(in srgb,var(--vsl-bg-c1,#38bdf8) 55%,transparent) 1.5px,transparent 1.5px);background-size:var(--vsl-bg-scale,28px) var(--vsl-bg-scale,28px);opacity:var(--vsl-bg-pop,.65)}
.vsl-bg-fallback-line-gradient-shader{background-image:repeating-linear-gradient(125deg,color-mix(in srgb,var(--vsl-bg-c1,#38bdf8) 28%,transparent) 0 2px,transparent 2px var(--vsl-bg-scale,28px));opacity:var(--vsl-bg-pop,.65)}
.vsl-bg-pat-vector-grid,.vsl-bg-pat-grid{opacity:var(--vsl-bg-pop,.55);background-image:linear-gradient(to right,color-mix(in srgb,var(--vsl-bg-c1,#38bdf8) 34%,transparent) 1px,transparent 1px),linear-gradient(to bottom,color-mix(in srgb,var(--vsl-bg-c1,#38bdf8) 34%,transparent) 1px,transparent 1px);background-size:var(--vsl-bg-scale,28px) var(--vsl-bg-scale,28px)}
.vsl-bg-pat-grid-dots{opacity:var(--vsl-bg-pop,.65);background-image:radial-gradient(circle,var(--vsl-bg-c2,#6366f1) 2px,transparent 2px),linear-gradient(to right,color-mix(in srgb,var(--vsl-bg-c1,#38bdf8) 24%,transparent) 1px,transparent 1px),linear-gradient(to bottom,color-mix(in srgb,var(--vsl-bg-c1,#38bdf8) 24%,transparent) 1px,transparent 1px);background-size:var(--vsl-bg-scale,28px) var(--vsl-bg-scale,28px);background-position:-1px -1px,0 0,0 0}
.vsl-bg-pat-dots-masked{opacity:var(--vsl-bg-pop,.75);background-image:radial-gradient(circle,var(--vsl-bg-c1,#38bdf8) 1.7px,transparent 1.7px);background-size:var(--vsl-bg-scale,24px) var(--vsl-bg-scale,24px);-webkit-mask-image:radial-gradient(ellipse 68% 68% at 50% 50%,#000 32%,transparent 92%);mask-image:radial-gradient(ellipse 68% 68% at 50% 50%,#000 32%,transparent 92%)}
.vsl-bg-pat-vector-dots{opacity:var(--vsl-bg-pop,.68);background-image:radial-gradient(circle,var(--vsl-bg-c1,#38bdf8) 1.6px,transparent 1.6px),radial-gradient(circle,var(--vsl-bg-c2,#6366f1) 1.2px,transparent 1.2px);background-size:var(--vsl-bg-scale,26px) var(--vsl-bg-scale,26px);background-position:0 0,calc(var(--vsl-bg-scale,26px) / 2) calc(var(--vsl-bg-scale,26px) / 2)}
.vsl-bg-pat-vector-lines{opacity:var(--vsl-bg-pop,.58);background-image:repeating-linear-gradient(-45deg,color-mix(in srgb,var(--vsl-bg-c1,#38bdf8) 38%,transparent) 0 1px,transparent 1px var(--vsl-bg-scale,24px)),repeating-linear-gradient(45deg,color-mix(in srgb,var(--vsl-bg-c2,#6366f1) 20%,transparent) 0 1px,transparent 1px calc(var(--vsl-bg-scale,24px) * 2))}
.vsl-bg-block.is-animated .vsl-bg-pat-vector-grid,.vsl-bg-block.is-animated .vsl-bg-pat-grid-dots,.vsl-bg-block.is-animated .vsl-bg-pat-vector-dots,.vsl-bg-block.is-animated .vsl-bg-pat-vector-lines{animation:vslBgPan var(--vsl-bg-dur,12s) linear infinite}
@keyframes vslBgPan{0%{background-position:0 0}100%{background-position:var(--vsl-bg-scale,28px) var(--vsl-bg-scale,28px)}}
.vsl-bg-noise-svg{z-index:1;mix-blend-mode:overlay}
.vsl-bg-ripple-grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));grid-template-rows:repeat(6,minmax(0,1fr));gap:2px;padding:2px;z-index:1;pointer-events:auto}
.vsl-bg-rbox{display:block;border-radius:4px;border:1px solid color-mix(in srgb,var(--vsl-bg-c1,#38bdf8) 18%,transparent);background:color-mix(in srgb,var(--vsl-bg-c1,#38bdf8) 5%,transparent);transition:background-color .35s ease,transform .35s ease,box-shadow .35s ease;cursor:pointer}
.vsl-bg-rbox:hover{background:color-mix(in srgb,var(--vsl-bg-c1,#38bdf8) 34%,transparent);border-color:color-mix(in srgb,var(--vsl-bg-c1,#38bdf8) 60%,transparent)}
.vsl-bg-rbox.is-rippling{background:color-mix(in srgb,var(--vsl-bg-c1,#38bdf8) 46%,transparent);border-color:var(--vsl-bg-c2,#6366f1);box-shadow:0 0 18px color-mix(in srgb,var(--vsl-bg-c1,#38bdf8) 48%,transparent);transform:scale(.94)}
.vsl-bg-block.vsl-bg-v-ripple-boxes .vsl-bg-content{pointer-events:none}
.vsl-bg-block.vsl-bg-v-ripple-boxes .vsl-bg-cta{pointer-events:auto}`);
  }

  if (manifest.hasLampEffect) {
    parts.push(`
.vsl-lamp-block{position:relative;overflow:hidden;min-height:var(--vsl-lamp-h,440px);border-radius:18px;background:var(--vsl-lamp-bg,#020617);color:var(--vsl-lamp-ink,#f8fafc);display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:clamp(140px,22vw,200px) clamp(20px,4vw,44px) clamp(36px,6vw,64px);margin:32px 0;isolation:isolate;border:1px solid rgba(148,163,184,.14)}
.vsl-lamp-stage{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:0}
.vsl-lamp-cone{position:absolute;top:52px;width:calc(var(--vsl-lamp-w,68%) * 0.62);max-width:460px;height:340px;opacity:.42;-webkit-mask-image:linear-gradient(to bottom,#000 0%,#000 40%,transparent 100%);mask-image:linear-gradient(to bottom,#000 0%,#000 40%,transparent 100%);transition:width .9s cubic-bezier(.16,1,.3,1),opacity .9s ease}
.vsl-lamp-cone.is-left{right:50%;background:conic-gradient(from 70deg at center top,var(--vsl-lamp-c1,#06b6d4),transparent 42%,transparent);transform-origin:right top}
.vsl-lamp-cone.is-right{left:50%;background:conic-gradient(from 290deg at center top,transparent,transparent 58%,var(--vsl-lamp-c1,#06b6d4));transform-origin:left top}
.vsl-lamp-block.is-lit .vsl-lamp-cone{width:calc(var(--vsl-lamp-w,68%) * 0.85);opacity:.92}
.vsl-lamp-orb{position:absolute;top:16px;left:50%;width:min(420px,calc(var(--vsl-lamp-w,68%) * 0.9));height:140px;transform:translateX(-50%) scale(.75);border-radius:999px;background:radial-gradient(ellipse at center,var(--vsl-lamp-c1,#06b6d4) 0%,var(--vsl-lamp-c2,#22d3ee) 38%,transparent 74%);filter:blur(46px);opacity:.48;transition:transform .9s cubic-bezier(.16,1,.3,1),opacity .9s ease}
.vsl-lamp-block.is-lit .vsl-lamp-orb{transform:translateX(-50%) scale(1.06);opacity:.82}
.vsl-lamp-bar{position:absolute;top:52px;left:50%;width:min(240px,42%);height:3px;transform:translateX(-50%);border-radius:999px;background:linear-gradient(90deg,transparent,var(--vsl-lamp-c2,#22d3ee),var(--vsl-lamp-c1,#06b6d4),var(--vsl-lamp-c2,#22d3ee),transparent);box-shadow:0 0 24px 3px var(--vsl-lamp-c1,#06b6d4),0 0 60px 8px color-mix(in srgb,var(--vsl-lamp-c1,#06b6d4) 55%,transparent);transition:width .9s cubic-bezier(.16,1,.3,1)}
.vsl-lamp-block.is-lit .vsl-lamp-bar{width:min(520px,var(--vsl-lamp-w,68%))}
.vsl-lamp-mask-top{position:absolute;top:0;left:0;right:0;height:52px;background:var(--vsl-lamp-bg,#020617);z-index:1}
.vsl-lamp-mask-bottom{position:absolute;bottom:0;left:0;right:0;height:42%;background:linear-gradient(to top,var(--vsl-lamp-bg,#020617) 18%,transparent 100%);z-index:1}
.vsl-lamp-content{position:relative;z-index:2;width:100%;max-width:700px;display:flex;flex-direction:column;gap:12px;opacity:.55;transform:translateY(22px);transition:opacity .85s cubic-bezier(.16,1,.3,1),transform .85s cubic-bezier(.16,1,.3,1)}
.vsl-lamp-block.is-lit .vsl-lamp-content{opacity:1;transform:translateY(0)}
.vsl-lamp-content.vsl-lamp-align-left{align-items:flex-start;text-align:left;margin-right:auto}
.vsl-lamp-content.vsl-lamp-align-center{align-items:center;text-align:center;margin:0 auto}
.vsl-lamp-content.vsl-lamp-align-right{align-items:flex-end;text-align:right;margin-left:auto}
.vsl-lamp-kicker{margin:0;font-size:.76rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--vsl-lamp-c2,#22d3ee)}
.vsl-lamp-title{margin:0;font-size:clamp(1.8rem,4.2vw,3.1rem);line-height:1.1;letter-spacing:-.03em;background:linear-gradient(180deg,var(--vsl-lamp-ink,#f8fafc) 20%,color-mix(in srgb,var(--vsl-lamp-ink,#f8fafc) 56%,var(--vsl-lamp-c1,#06b6d4)) 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
.vsl-lamp-sub{margin:0;font-size:clamp(.95rem,1.4vw,1.1rem);line-height:1.58;color:color-mix(in srgb,var(--vsl-lamp-ink,#f8fafc) 76%,transparent);max-width:56ch}
.vsl-lamp-actions{margin-top:8px}
.vsl-lamp-cta{display:inline-flex;align-items:center;padding:10px 22px;border-radius:10px;background:var(--vsl-lamp-c1,#06b6d4);color:#020617;font-weight:700;font-size:.9rem;text-decoration:none;box-shadow:0 12px 30px -10px color-mix(in srgb,var(--vsl-lamp-c1,#06b6d4) 75%,transparent);transition:transform .2s ease,filter .2s ease}
.vsl-lamp-cta:hover{transform:translateY(-1px);filter:brightness(1.1)}
html,body{overflow-x:clip}
.vsl-lamp-block.is-full-width{width:100vw;max-width:100vw;margin-left:calc(50% - 50vw);margin-right:calc(50% - 50vw);border-radius:0;border-left:0;border-right:0}`);
  }

  if (manifest.hasChromaticImage) {
    parts.push(`
.vsl-chromatic-wrap{position:relative;display:block;overflow:hidden;border-radius:12px;isolation:isolate;background:#050811;transform-style:preserve-3d;transition:transform .22s ease-out,box-shadow .3s ease}
.vsl-chromatic-wrap img{display:block;width:100%;height:auto}
.vsl-chromatic-wrap .vsl-chr-base{position:relative;z-index:1;opacity:1;transition:opacity .28s ease}
.vsl-chromatic-wrap .vsl-chr-layer{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;mix-blend-mode:screen;will-change:transform,opacity;transition:transform .26s cubic-bezier(.16,1,.3,1),opacity .26s ease}
.vsl-chromatic-wrap .vsl-chr-layer img{width:100%;height:100%;object-fit:cover}
.vsl-chromatic-wrap .vsl-chr-layer.is-r img{filter:contrast(1.15) saturate(2.8) hue-rotate(-24deg) brightness(.9)}
.vsl-chromatic-wrap .vsl-chr-layer.is-g img{filter:contrast(1.1) saturate(2.4) hue-rotate(96deg) brightness(.85)}
.vsl-chromatic-wrap .vsl-chr-layer.is-b img{filter:contrast(1.15) saturate(2.8) hue-rotate(196deg) brightness(.9)}
.vsl-chromatic-wrap:hover .vsl-chr-base,.vsl-chromatic-wrap.is-chromatic-always .vsl-chr-base,.vsl-chromatic-wrap.is-chromatic-active .vsl-chr-base{opacity:.52}
.vsl-chromatic-wrap:hover .vsl-chr-layer,.vsl-chromatic-wrap.is-chromatic-always .vsl-chr-layer,.vsl-chromatic-wrap.is-chromatic-active .vsl-chr-layer{opacity:.82}
.vsl-chromatic-wrap:hover .vsl-chr-layer.is-r,.vsl-chromatic-wrap.is-chromatic-always .vsl-chr-layer.is-r,.vsl-chromatic-wrap.is-chromatic-active .vsl-chr-layer.is-r{transform:translate3d(calc(var(--vsl-chr-dx,8px) * -1),calc(var(--vsl-chr-dy,0px) * -1),0)}
.vsl-chromatic-wrap:hover .vsl-chr-layer.is-g,.vsl-chromatic-wrap.is-chromatic-always .vsl-chr-layer.is-g,.vsl-chromatic-wrap.is-chromatic-active .vsl-chr-layer.is-g{transform:translate3d(calc(var(--vsl-chr-dx,8px) * 0.2),calc(var(--vsl-chr-dy,0px) * -0.5),0)}
.vsl-chromatic-wrap:hover .vsl-chr-layer.is-b,.vsl-chromatic-wrap.is-chromatic-always .vsl-chr-layer.is-b,.vsl-chromatic-wrap.is-chromatic-active .vsl-chr-layer.is-b{transform:translate3d(var(--vsl-chr-dx,8px),var(--vsl-chr-dy,0px),0)}
.vsl-chromatic-wrap.has-chromatic-wave:hover .vsl-chr-layer.is-r,.vsl-chromatic-wrap.has-chromatic-wave.is-chromatic-always .vsl-chr-layer.is-r{animation:vslChrWave 2.8s ease-in-out infinite alternate}
@keyframes vslChrWave{0%{transform:translate3d(calc(var(--vsl-chr-dx,8px) * -1),calc(var(--vsl-chr-dy,0px) * -1),0) skewX(0deg)}100%{transform:translate3d(calc(var(--vsl-chr-dx,8px) * -1.35),calc(var(--vsl-chr-dy,0px) * -1.1),0) skewX(1.2deg)}}
.vsl-chromatic-wrap.has-chromatic-glow:hover,.vsl-chromatic-wrap.has-chromatic-glow.is-chromatic-active{box-shadow:-6px 0 28px -8px rgba(244,63,94,.45),6px 0 28px -8px rgba(56,189,248,.48)}`);
  }

  if (manifest.hasPin3d) {
    parts.push(`
.vsl-pin3d-wrap{display:flex;padding:56px 12px 24px;margin:16px 0}
.vsl-pin3d-wrap.vsl-pin3d-align-left{justify-content:flex-start}
.vsl-pin3d-wrap.vsl-pin3d-align-center{justify-content:center}
.vsl-pin3d-wrap.vsl-pin3d-align-right{justify-content:flex-end}
.vsl-pin3d-container{position:relative;display:block;width:min(100%,380px);text-decoration:none;color:inherit;cursor:pointer;outline:none}
.vsl-pin3d-stage{perspective:1000px}
.vsl-pin3d-card{position:relative;border-radius:18px;padding:22px;background:var(--pin-bg,#090d16);color:var(--pin-ink,#f8fafc);border:1px solid var(--pin-border,rgba(148,163,184,.2));box-shadow:0 22px 48px -20px rgba(2,6,23,.65);transform:rotateX(0deg) scale(1);transform-style:preserve-3d;transition:transform .55s cubic-bezier(.16,1,.3,1),border-color .35s ease,box-shadow .45s ease}
.vsl-pin3d-container:hover .vsl-pin3d-card,.vsl-pin3d-container:focus-visible .vsl-pin3d-card{transform:rotateX(var(--vsl-pin-tilt,40deg)) scale(.88);border-color:color-mix(in srgb,var(--vsl-pin-accent,#38bdf8) 55%,transparent);box-shadow:0 36px 60px -24px color-mix(in srgb,var(--vsl-pin-accent,#38bdf8) 38%,rgba(2,6,23,.8))}
.vsl-pin3d-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:8px}
.vsl-pin3d-card h3{margin:0;font-size:1.12rem;font-weight:700;line-height:1.25;color:var(--pin-ink,#f8fafc)}
.vsl-pin3d-card p{margin:0 0 16px;font-size:.86rem;line-height:1.5;color:var(--pin-muted,#94a3b8)}
.vsl-pin3d-metric{display:flex;flex-direction:column;align-items:flex-end;flex-shrink:0;text-align:right}
.vsl-pin3d-metric span{font-size:.66rem;text-transform:uppercase;letter-spacing:.08em;color:var(--pin-muted,#94a3b8)}
.vsl-pin3d-metric strong{font-family:var(--font-mono,monospace);font-size:.95rem;font-weight:700;color:var(--vsl-pin-accent,#38bdf8);font-variant-numeric:tabular-nums}
.vsl-pin3d-media{border-radius:12px;overflow:hidden;height:164px;border:1px solid rgba(255,255,255,.08)}
.vsl-pin3d-media img{width:100%;height:100%;object-fit:cover;display:block}
.vsl-pin3d-media.is-art{background:linear-gradient(135deg,color-mix(in srgb,var(--vsl-pin-accent,#38bdf8) 72%,#0f172a),color-mix(in srgb,var(--vsl-pin-accent,#38bdf8) 28%,#4f46e5),#0f172a)}
.vsl-pin3d-beacon{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;pointer-events:none;z-index:4;opacity:0;transform:translateY(14px);transition:opacity .45s ease,transform .5s cubic-bezier(.16,1,.3,1)}
.vsl-pin3d-container:hover .vsl-pin3d-beacon,.vsl-pin3d-container:focus-visible .vsl-pin3d-beacon{opacity:1;transform:translateY(-44px)}
.vsl-pin3d-badge{position:relative;display:inline-flex;align-items:center;padding:5px 14px;border-radius:999px;background:#090d16;color:#f8fafc;font-size:.76rem;font-weight:700;letter-spacing:.02em;border:1px solid color-mix(in srgb,var(--vsl-pin-accent,#38bdf8) 55%,rgba(255,255,255,.2));box-shadow:0 8px 24px -6px color-mix(in srgb,var(--vsl-pin-accent,#38bdf8) 60%,transparent);white-space:nowrap}
.vsl-pin3d-badge::after{content:"";position:absolute;left:16%;right:16%;bottom:-1px;height:2px;background:linear-gradient(90deg,transparent,var(--vsl-pin-accent,#38bdf8),transparent)}
.vsl-pin3d-beam{width:2px;height:96px;background:linear-gradient(to bottom,var(--vsl-pin-accent,#38bdf8),color-mix(in srgb,var(--vsl-pin-accent,#38bdf8) 15%,transparent));box-shadow:0 0 12px var(--vsl-pin-accent,#38bdf8)}
.vsl-pin3d-dot{width:8px;height:8px;border-radius:999px;background:var(--vsl-pin-accent,#38bdf8);box-shadow:0 0 16px 4px var(--vsl-pin-accent,#38bdf8);margin-top:-3px}
.vsl-pin3d-ring{position:absolute;top:120px;left:50%;width:120px;height:120px;border-radius:999px;border:1px solid color-mix(in srgb,var(--vsl-pin-accent,#38bdf8) 45%,transparent);background:radial-gradient(circle,color-mix(in srgb,var(--vsl-pin-accent,#38bdf8) 14%,transparent),transparent 70%);transform:translate(-50%,-50%) rotateX(68deg) scale(.2);opacity:0}
.vsl-pin3d-container:hover .vsl-pin3d-ring,.vsl-pin3d-container:focus-visible .vsl-pin3d-ring{animation:vslPinPulse 2.8s cubic-bezier(.16,1,.3,1) infinite}
.vsl-pin3d-ring.is-r2{animation-delay:.9s!important}
.vsl-pin3d-ring.is-r3{animation-delay:1.8s!important}
@keyframes vslPinPulse{0%{transform:translate(-50%,-50%) rotateX(68deg) scale(.18);opacity:.9}100%{transform:translate(-50%,-50%) rotateX(68deg) scale(1.35);opacity:0}}
.vsl-pin3d-theme-obsidian{--pin-bg:#090d16;--pin-ink:#f8fafc;--pin-muted:#94a3b8;--pin-border:rgba(148,163,184,.22)}
.vsl-pin3d-theme-slate{--pin-bg:#1e293b;--pin-ink:#f8fafc;--pin-muted:#cbd5e1;--pin-border:rgba(148,163,184,.3)}
.vsl-pin3d-theme-midnight{--pin-bg:linear-gradient(145deg,#0f172a,#1e1b4b);--pin-ink:#f8fafc;--pin-muted:#c7d2fe;--pin-border:rgba(129,140,248,.34)}
.vsl-pin3d-theme-emerald{--pin-bg:linear-gradient(145deg,#022c22,#064e3b);--pin-ink:#ecfdf5;--pin-muted:#a7f3d0;--pin-border:rgba(52,211,153,.32)}
.vsl-pin3d-theme-amber{--pin-bg:linear-gradient(145deg,#1c1917,#451a03);--pin-ink:#fffbeb;--pin-muted:#fde68a;--pin-border:rgba(251,191,36,.32)}
.vsl-pin3d-theme-light{--pin-bg:#ffffff;--pin-ink:#0f172a;--pin-muted:#475569;--pin-border:rgba(15,23,42,.15)}`);
  }

  if (manifest.hasDisintegratingGallery) {
    parts.push(`
.vsl-dg-block{position:relative;border-radius:18px;background:var(--vsl-dg-bg,#060913);color:#f8fafc;border:1px solid rgba(148,163,184,.2);overflow:hidden;margin:28px 0;padding:18px}
.vsl-dg-header{display:flex;align-items:flex-end;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:14px}
.vsl-dg-header h3{margin:0;font-size:1.15rem;color:#f8fafc;letter-spacing:-.02em}
.vsl-dg-header p{margin:3px 0 0;font-size:.84rem;color:#94a3b8}
.vsl-dg-controls{display:inline-flex;align-items:center;gap:6px}
.vsl-dg-controls.is-floating{position:absolute;top:14px;right:14px;z-index:4}
.vsl-dg-btn{height:32px;min-width:32px;padding:0 10px;border-radius:8px;border:1px solid rgba(148,163,184,.28);background:rgba(15,23,42,.78);color:#f8fafc;font:inherit;font-size:.78rem;font-weight:600;cursor:pointer;transition:background-color .15s ease,border-color .15s ease}
.vsl-dg-btn:hover{border-color:var(--vsl-dg-accent,#38bdf8);background:rgba(30,41,59,.95)}
.vsl-dg-stage{position:relative;width:100%;height:var(--vsl-dg-h,340px);border-radius:12px;overflow:hidden;background:radial-gradient(ellipse at center,rgba(56,189,248,.07),transparent 70%)}
.vsl-dg-canvas{display:block;width:100%;height:100%;cursor:pointer}
.vsl-dg-fallback-strip{position:absolute;inset:0;display:flex;align-items:center;gap:14px;overflow-x:auto;padding:16px;transition:opacity .25s ease}
.vsl-dg-block.is-canvas-ready .vsl-dg-fallback-strip{opacity:0;pointer-events:none;visibility:hidden}
.vsl-dg-fallback-card{flex:0 0 220px;margin:0;border-radius:12px;overflow:hidden;border:1px solid rgba(148,163,184,.2);background:rgba(15,23,42,.8)}
.vsl-dg-fallback-card img{width:100%;height:180px;object-fit:cover;display:block}
.vsl-dg-fallback-card figcaption{padding:8px 10px;font-size:.76rem;display:flex;flex-direction:column;gap:2px}
.vsl-dg-fallback-card figcaption strong{color:#f8fafc}
.vsl-dg-fallback-card figcaption span{color:#94a3b8}`);
  }

  // Respect prefers-reduced-motion & background tab GPU pause
  if (parts.length > 0) {
    parts.push(`
.vsl-tab-hidden .vsl-at-marquee-track,.vsl-tab-hidden .vsl-st-track,.vsl-tab-hidden .vsl-qr-scan-beam,.vsl-tab-hidden .vsl-qr-anim-float,.vsl-tab-hidden .vsl-cta-anim-pulse,.vsl-tab-hidden .vsl-cta-btn.is-rainbow,.vsl-tab-hidden .vsl-bg-spot-cone,.vsl-tab-hidden .vsl-pin3d-ring{animation-play-state:paused!important}
@media(prefers-reduced-motion:reduce){.vsl-at-marquee-track,.vsl-st-track,.vsl-qr-scan-beam,.vsl-qr-anim-float,.vsl-qr-anim-pulse-glow,.vsl-cta-anim-pulse,.vsl-cta-anim-shimmer::after,.vsl-cta-btn.is-rainbow,.vsl-flk-track,.vsl-poll-res-fill,.vsl-bg-spot-cone,.vsl-bg-pat-vector-grid,.vsl-bg-pat-grid-dots,.vsl-bg-pat-vector-dots,.vsl-bg-pat-vector-lines,.vsl-pin3d-ring,.vsl-chr-layer{animation:none!important;transition:none!important}}`);
  }

  return parts.join('\n');
}

export function buildModernBlocksRuntimeJs(manifest: ExportFeatureManifest): string {
  const chunks: string[] = [];

  if (manifest.hasInteractiveShare) {
    chunks.push(`
  // Share Buttons (auto-hydrate current URL/title, Copy Link, Web Share API)
  each(document.querySelectorAll('[data-vsl-share-bar]'), function(bar){
    var pageUrl = window.location.href;
    var pageTitle = document.title || '';
    each(bar.querySelectorAll('[data-vsl-share-net]'), function(a){
      var net = a.getAttribute('data-vsl-share-net');
      var u = a.getAttribute('data-share-url') || pageUrl;
      var t = a.getAttribute('data-share-title') || pageTitle;
      var eu = encodeURIComponent(u), et = encodeURIComponent(t);
      var map = {
        x: 'https://twitter.com/intent/tweet?url=' + eu + '&text=' + et,
        linkedin: 'https://www.linkedin.com/sharing/share-offsite/?url=' + eu,
        facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + eu,
        mastodon: 'https://mastodonshare.com/?text=' + et + '&url=' + eu,
        reddit: 'https://www.reddit.com/submit?url=' + eu + '&title=' + et,
        whatsapp: 'https://wa.me/?text=' + encodeURIComponent(t + ' ' + u),
        telegram: 'https://t.me/share/url?url=' + eu + '&text=' + et,
        email: 'mailto:?subject=' + et + '&body=' + encodeURIComponent(t + '\\n\\n' + u)
      };
      if (map[net]) a.setAttribute('href', map[net]);
    });
    each(bar.querySelectorAll('[data-vsl-share-copy]'), function(btn){
      btn.addEventListener('click', function(){
        var u = btn.getAttribute('data-share-url') || window.location.href;
        var span = btn.querySelector('span');
        var orig = span ? span.textContent : 'Copy Link';
        function ok(){
          btn.classList.add('is-copied');
          if (span) span.textContent = 'Copied ✓';
          setTimeout(function(){ btn.classList.remove('is-copied'); if (span) span.textContent = orig; }, 1800);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(u).then(ok).catch(ok);
        } else { ok(); }
      });
    });
    each(bar.querySelectorAll('[data-vsl-share-native]'), function(btn){
      btn.addEventListener('click', function(){
        var u = btn.getAttribute('data-share-url') || window.location.href;
        var t = btn.getAttribute('data-share-title') || document.title;
        if (navigator.share) {
          navigator.share({ title: t, url: u }).catch(function(){});
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(u).catch(function(){});
        }
      });
    });
  });`);
  }

  if (manifest.hasQrCode) {
    chunks.push(`
  // QR Code Visitor SVG Download
  each(document.querySelectorAll('[data-vsl-qr-download]'), function(btn){
    btn.addEventListener('click', function(){
      var card = btn.closest ? btn.closest('[data-vsl-qr-card]') : null;
      var svg = card ? card.querySelector('svg') : null;
      if (!svg) return;
      var xml = new XMLSerializer().serializeToString(svg);
      var blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'verselio-qrcode.svg';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
    });
  });`);
  }

  if (manifest.hasResizableBlocks) {
    chunks.push(`
  // Responsive Resizable Containers & Block Frames (width presets + drag handle)
  each(document.querySelectorAll('[data-vsl-resizable="true"]'), function(box){
    var minW = Number(box.getAttribute('data-min-w')) || 240;
    var maxW = Number(box.getAttribute('data-max-w')) || 1200;
    each(box.querySelectorAll('[data-vsl-rbox-width]'), function(btn){
      btn.addEventListener('click', function(){
        var pct = Number(btn.getAttribute('data-vsl-rbox-width')) || 100;
        box.style.width = pct + '%';
      });
    });
    var handle = box.querySelector('[data-vsl-resize-handle]');
    if (handle) {
      handle.addEventListener('pointerdown', function(ev){
        ev.preventDefault();
        var startX = ev.clientX;
        var startW = box.getBoundingClientRect().width;
        function onMove(mv){
          var nextW = Math.max(minW, Math.min(maxW, Math.round(startW + (mv.clientX - startX))));
          box.style.width = nextW + 'px';
        }
        function onUp(){
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
        }
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    }
  });`);
  }

  if (manifest.hasAssetTicker) {
    chunks.push(`
  // Bank & Crypto Asset Ticker (Category filters, off-screen GPU pause, optional live CoinGecko refresh)
  var assetTickers = document.querySelectorAll('[data-vsl-asset-ticker]');
  if (assetTickers.length) {
    var atIo = ('IntersectionObserver' in window) ? new IntersectionObserver(function(entries){
      each(entries, function(entry){
        entry.target.classList.toggle('vsl-at-paused', !entry.isIntersecting);
      });
    }, { threshold: 0.01 }) : null;

    each(assetTickers, function(sec){
      if (atIo) atIo.observe(sec);
      var cfgNode = sec.querySelector('.vsl-at-config');
      var atCfg = {};
      try { atCfg = JSON.parse(cfgNode ? cfgNode.textContent : '{}'); } catch (_e) {}

      each(sec.querySelectorAll('[data-at-filter]'), function(btn){
        btn.addEventListener('click', function(){
          var filter = btn.getAttribute('data-at-filter') || 'all';
          each(sec.querySelectorAll('[data-at-filter]'), function(b){ b.classList.toggle('is-active', b === btn); });
          each(sec.querySelectorAll('.vsl-at-item'), function(card){
            var cat = card.getAttribute('data-at-cat');
            card.hidden = filter !== 'all' && cat !== filter;
          });
        });
      });

      // Interactive Historical Chart switcher (Periods: 24H, 7D, 1M, 3M, YTD, 1Y, MAX + asset selector)
      var histNode = sec.querySelector('.vsl-at-history-data');
      var histMap = null;
      try { if (histNode) histMap = JSON.parse(histNode.textContent || '{}'); } catch (_e) {}
      if (histMap) {
        var curAssetId = atCfg.selectedAssetId || Object.keys(histMap)[0];
        var curPeriod = atCfg.defaultPeriod || '1M';
        var chartSelect = sec.querySelector('[data-at-chart-select]');
        var chartStage = sec.querySelector('[data-at-chart-stage]');
        var chartChg = sec.querySelector('[data-at-chart-chg]');
        var chartRange = sec.querySelector('[data-at-chart-range]');
        var svgNs = 'http://www.w3.org/2000/svg';

        function fmtP(v){
          var n = Number(v || 0);
          if (n >= 1000) return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
          if (n >= 10) return '$' + n.toFixed(2);
          if (n >= 0.01) return '$' + n.toFixed(4);
          if (n > 0) return '$' + n.toFixed(6);
          return '$0.00';
        }

        function redrawHistoryChart(){
          var asset = histMap[curAssetId];
          if (!asset || !chartStage) return;
          var series = asset.periods[curPeriod] || asset.periods['1M'];
          if (!series || !series.values || !series.values.length) return;
          var vals = series.values;
          var labels = series.labels || [];
          var minV = Math.min.apply(null, vals);
          var maxV = Math.max.apply(null, vals);
          var span = maxV - minV || 1;
          var W = 700, H = 200, padL = 82, padR = 16, padT = 16, padB = 28;
          var cw = W - padL - padR, ch = H - padT - padB;
          var pts = [];
          var coords = [];
          for (var i = 0; i < vals.length; i++) {
            var x = padL + (i / Math.max(1, vals.length - 1)) * cw;
            var y = padT + ch - ((vals[i] - minV) / span) * ch;
            pts.push(x.toFixed(1) + ',' + y.toFixed(1));
            coords.push({ x: x, y: y, v: vals[i] });
          }
          var up = series.changePct >= 0;
          var stroke = up ? '#10b981' : '#f43f5e';
          var svg = document.createElementNS(svgNs, 'svg');
          svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
          svg.setAttribute('role', 'img');
          svg.setAttribute('aria-label', asset.symbol + ' ' + curPeriod + ' historical chart');

          for (var g = 0; g <= 3; g++) {
            var gy = padT + (ch / 3) * g;
            var gl = document.createElementNS(svgNs, 'line');
            gl.setAttribute('x1', String(padL));
            gl.setAttribute('x2', String(W - padR));
            gl.setAttribute('y1', gy.toFixed(1));
            gl.setAttribute('y2', gy.toFixed(1));
            gl.setAttribute('stroke', 'currentColor');
            gl.setAttribute('stroke-opacity', '0.12');
            gl.setAttribute('stroke-dasharray', '3 3');
            svg.appendChild(gl);
            var gv = maxV - (span / 3) * g;
            var gt = document.createElementNS(svgNs, 'text');
            gt.setAttribute('x', String(padL - 6));
            gt.setAttribute('y', (gy + 3).toFixed(1));
            gt.setAttribute('text-anchor', 'end');
            gt.setAttribute('fill', 'currentColor');
            gt.setAttribute('fill-opacity', '0.6');
            gt.setAttribute('font-size', '10');
            gt.textContent = fmtP(gv);
            svg.appendChild(gt);
          }

          function buildSmoothPath(list, minY, maxY){
            if (!list.length) return '';
            if (list.length === 1) return 'M ' + list[0].x.toFixed(1) + ' ' + list[0].y.toFixed(1);
            if (list.length === 2) return 'M ' + list[0].x.toFixed(1) + ' ' + list[0].y.toFixed(1) + ' L ' + list[1].x.toFixed(1) + ' ' + list[1].y.toFixed(1);
            var clamp = function(v){ return Math.max(minY, Math.min(maxY, v)); };
            var segs = ['M ' + list[0].x.toFixed(1) + ' ' + list[0].y.toFixed(1)];
            var k = 0.55 / 3;
            for (var s = 0; s < list.length - 1; s++) {
              var p0 = list[Math.max(0, s - 1)];
              var p1 = list[s];
              var p2 = list[s + 1];
              var p3 = list[Math.min(list.length - 1, s + 2)];
              var cp1x = p1.x + (p2.x - p0.x) * k;
              var cp1y = clamp(p1.y + (p2.y - p0.y) * k);
              var cp2x = p2.x - (p3.x - p1.x) * k;
              var cp2y = clamp(p2.y - (p3.y - p1.y) * k);
              segs.push('C ' + cp1x.toFixed(1) + ' ' + cp1y.toFixed(1) + ' ' + cp2x.toFixed(1) + ' ' + cp2y.toFixed(1) + ' ' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1));
            }
            return segs.join(' ');
          }

          var smoothLineD = buildSmoothPath(coords, padT, padT + ch);
          var smoothAreaD = smoothLineD + ' L ' + coords[coords.length - 1].x.toFixed(1) + ' ' + (padT + ch).toFixed(1) + ' L ' + coords[0].x.toFixed(1) + ' ' + (padT + ch).toFixed(1) + ' Z';

          var areaPathEl = document.createElementNS(svgNs, 'path');
          areaPathEl.setAttribute('d', smoothAreaD);
          areaPathEl.setAttribute('fill', stroke);
          areaPathEl.setAttribute('fill-opacity', '0.14');
          svg.appendChild(areaPathEl);

          var linePathEl = document.createElementNS(svgNs, 'path');
          linePathEl.setAttribute('d', smoothLineD);
          linePathEl.setAttribute('fill', 'none');
          linePathEl.setAttribute('stroke', stroke);
          linePathEl.setAttribute('stroke-width', '2.5');
          linePathEl.setAttribute('stroke-linecap', 'round');
          linePathEl.setAttribute('stroke-linejoin', 'round');
          svg.appendChild(linePathEl);

          var tickIdxs = [0, Math.floor(vals.length / 2), vals.length - 1];
          for (var t = 0; t < tickIdxs.length; t++) {
            var ti = tickIdxs[t];
            var tx = padL + (ti / Math.max(1, vals.length - 1)) * cw;
            var lt = document.createElementNS(svgNs, 'text');
            lt.setAttribute('x', tx.toFixed(1));
            lt.setAttribute('y', String(H - 6));
            lt.setAttribute('text-anchor', t === 0 ? 'start' : t === 2 ? 'end' : 'middle');
            lt.setAttribute('fill', 'currentColor');
            lt.setAttribute('fill-opacity', '0.6');
            lt.setAttribute('font-size', '10');
            lt.textContent = labels[ti] || '';
            svg.appendChild(lt);
          }

          // Interactive CoinGecko-style hover crosshair + glowing active dot + floating info box
          var hoverGroup = document.createElementNS(svgNs, 'g');
          hoverGroup.setAttribute('style', 'display:none;pointer-events:none');
          var crossV = document.createElementNS(svgNs, 'line');
          crossV.setAttribute('y1', String(padT));
          crossV.setAttribute('y2', String(padT + ch));
          crossV.setAttribute('stroke', 'currentColor');
          crossV.setAttribute('stroke-opacity', '0.42');
          crossV.setAttribute('stroke-dasharray', '3 3');
          hoverGroup.appendChild(crossV);

          var dotHalo = document.createElementNS(svgNs, 'circle');
          dotHalo.setAttribute('r', '8');
          dotHalo.setAttribute('fill', stroke);
          dotHalo.setAttribute('fill-opacity', '0.24');
          hoverGroup.appendChild(dotHalo);

          var dotCore = document.createElementNS(svgNs, 'circle');
          dotCore.setAttribute('r', '4.2');
          dotCore.setAttribute('fill', stroke);
          dotCore.setAttribute('stroke', '#ffffff');
          dotCore.setAttribute('stroke-width', '1.8');
          hoverGroup.appendChild(dotCore);
          svg.appendChild(hoverGroup);

          var tipEl = chartStage.querySelector('[data-at-chart-tip]');
          if (!tipEl) {
            tipEl = document.createElement('div');
            tipEl.className = 'vsl-at-chart-tip';
            tipEl.setAttribute('data-at-chart-tip', 'true');
            tipEl.hidden = true;
          }
          var pLabels = series.pointLabels || labels;
          var startVal = vals[0] || 1;

          function showHoverAt(clientX){
            var rect = svg.getBoundingClientRect();
            if (!rect.width) return;
            var svgX = ((clientX - rect.left) / rect.width) * W;
            var ratio = Math.max(0, Math.min(1, (svgX - padL) / cw));
            var idx = Math.round(ratio * Math.max(0, vals.length - 1));
            var pt = coords[idx];
            if (!pt) return;
            crossV.setAttribute('x1', pt.x.toFixed(1));
            crossV.setAttribute('x2', pt.x.toFixed(1));
            dotHalo.setAttribute('cx', pt.x.toFixed(1));
            dotHalo.setAttribute('cy', pt.y.toFixed(1));
            dotCore.setAttribute('cx', pt.x.toFixed(1));
            dotCore.setAttribute('cy', pt.y.toFixed(1));
            hoverGroup.setAttribute('style', 'display:inline;pointer-events:none');

            var deltaPct = startVal > 0 ? ((pt.v - startVal) / startVal) * 100 : 0;
            var dUp = deltaPct >= 0;
            while (tipEl.firstChild) tipEl.removeChild(tipEl.firstChild);
            var dDate = document.createElement('div');
            dDate.className = 'vsl-at-chart-tip-date';
            dDate.textContent = (pLabels[idx] || curPeriod) + ' · ' + asset.symbol;
            var dPrice = document.createElement('div');
            dPrice.className = 'vsl-at-chart-tip-price';
            dPrice.textContent = fmtP(pt.v);
            var dDelta = document.createElement('div');
            dDelta.className = 'vsl-at-chart-tip-delta ' + (dUp ? 'is-up' : 'is-down');
            dDelta.textContent = (dUp ? '▲ +' : '▼ ') + deltaPct.toFixed(2) + '% vs ' + curPeriod + ' open';
            tipEl.appendChild(dDate);
            tipEl.appendChild(dPrice);
            tipEl.appendChild(dDelta);

            var pctLeft = (pt.x / W) * 100;
            var clampedLeft = Math.max(16, Math.min(84, pctLeft));
            tipEl.style.left = clampedLeft.toFixed(1) + '%';
            tipEl.hidden = false;
          }

          function hideHover(){
            hoverGroup.setAttribute('style', 'display:none;pointer-events:none');
            tipEl.hidden = true;
          }

          svg.addEventListener('pointermove', function(ev){ showHoverAt(ev.clientX); });
          svg.addEventListener('pointerdown', function(ev){ showHoverAt(ev.clientX); });
          svg.addEventListener('pointerleave', hideHover);

          while (chartStage.firstChild) chartStage.removeChild(chartStage.firstChild);
          chartStage.appendChild(svg);
          chartStage.appendChild(tipEl);

          if (chartChg) {
            chartChg.textContent = (up ? '+' : '') + Number(series.changePct).toFixed(2) + '% (' + curPeriod + ')';
            chartChg.classList.toggle('is-up', up);
            chartChg.classList.toggle('is-down', !up);
          }
          if (chartRange) {
            chartRange.textContent = 'H ' + fmtP(series.high) + ' · L ' + fmtP(series.low);
          }
          each(sec.querySelectorAll('.vsl-at-item'), function(card){
            card.classList.toggle('is-chart-active', card.getAttribute('data-at-asset-id') === curAssetId);
          });
        }

        // Live real historical values fetcher (CoinGecko for crypto + /api/market/history when hosted on Verselio)
        var liveHistCache = {};
        function formatHistLabel(tsMs, period, shortAxis) {
          var d = new Date(tsMs);
          if (!isFinite(d.getTime())) return '';
          var m = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
          if (period === '24H') {
            var hh = String(d.getUTCHours()).padStart(2, '0');
            var mm = String(d.getUTCMinutes()).padStart(2, '0');
            return shortAxis ? (hh + ':' + mm) : (m[d.getUTCMonth()] + ' ' + d.getUTCDate() + ' ' + hh + ':' + mm + ' UTC');
          }
          if (period === 'MAX') {
            return shortAxis ? (m[d.getUTCMonth()] + " '" + String(d.getUTCFullYear()).slice(-2)) : (m[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear());
          }
          return shortAxis ? (m[d.getUTCMonth()] + ' ' + d.getUTCDate()) : (m[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear());
        }

        function applyRealHistory(aid, period, values, timestamps) {
          var a = histMap[aid];
          if (!a || !Array.isArray(values) || values.length < 2) return;
          var startP = values[0], endP = values[values.length - 1];
          var chgPct = startP > 0 ? Math.round(((endP - startP) / startP) * 10000) / 100 : 0;
          var hi = Math.max.apply(null, values), lo = Math.min.apply(null, values);
          var lbls = timestamps.map(function(ts, idx){
            return (idx === 0 || idx === Math.floor(timestamps.length / 2) || idx === timestamps.length - 1) ? formatHistLabel(ts, period, true) : '';
          });
          var pLbls = timestamps.map(function(ts){ return formatHistLabel(ts, period, false); });
          a.periods[period] = { labels: lbls, pointLabels: pLbls, values: values, changePct: chgPct, high: hi, low: lo };
          if (curAssetId === aid && curPeriod === period) redrawHistoryChart();
        }

        function fetchLiveHistoryIfAvailable(aid, period) {
          if (!window.fetch) return;
          var key = aid + ':' + period;
          if (liveHistCache[key]) return;
          liveHistCache[key] = true;
          var card = sec.querySelector('.vsl-at-item[data-at-asset-id="' + aid + '"]');
          if (!card) return;
          var sym = card.getAttribute('data-at-symbol') || '';
          var cat = card.getAttribute('data-at-cat') || 'crypto';
          var cgId = card.getAttribute('data-at-cg') || '';
          var mic = card.getAttribute('data-at-mic') || '';

          // 1) Try same-origin /api/market/history when running inside Verselio preview/server
          var qs = '?symbol=' + encodeURIComponent(sym) + '&category=' + encodeURIComponent(cat) + '&period=' + encodeURIComponent(period) + (cgId ? '&coingeckoId=' + encodeURIComponent(cgId) : '') + (mic ? '&mic=' + encodeURIComponent(mic) : '');
          fetch('/api/market/history' + qs).then(function(r){ return r.ok ? r.json() : null; }).then(function(d){
            if (d && d.ok && Array.isArray(d.values) && d.values.length >= 2 && Array.isArray(d.timestamps)) {
              applyRealHistory(aid, period, d.values, d.timestamps);
              return;
            }
            // 2) Fallback on standalone static hosts: direct CoinGecko public market_chart for crypto/stablecoins
            if (cgId) {
              var daysMap = { '24H': '1', '7D': '7', '1M': '30', '3M': '90', 'YTD': '180', '1Y': '365', 'MAX': '365' };
              var cgUrl = 'https://api.coingecko.com/api/v3/coins/' + encodeURIComponent(cgId) + '/market_chart?vs_currency=usd&days=' + (daysMap[period] || '30');
              fetch(cgUrl).then(function(r2){ return r2.ok ? r2.json() : null; }).then(function(cg){
                if (!cg || !Array.isArray(cg.prices) || cg.prices.length < 2) return;
                var step = Math.max(1, Math.floor(cg.prices.length / 40));
                var vals = [], tss = [];
                for (var j = 0; j < cg.prices.length; j += step) {
                  tss.push(cg.prices[j][0]); vals.push(cg.prices[j][1]);
                }
                var lastP = cg.prices[cg.prices.length - 1];
                if (tss[tss.length - 1] !== lastP[0]) { tss.push(lastP[0]); vals.push(lastP[1]); }
                applyRealHistory(aid, period, vals, tss);
              }).catch(function(){});
            }
          }).catch(function(){});
        }

        // Hydrate interactive hover immediately on initial mount & pull live real history
        redrawHistoryChart();
        fetchLiveHistoryIfAvailable(curAssetId, curPeriod);

        if (chartSelect) {
          chartSelect.addEventListener('change', function(){
            curAssetId = chartSelect.value;
            redrawHistoryChart();
            fetchLiveHistoryIfAvailable(curAssetId, curPeriod);
          });
        }
        each(sec.querySelectorAll('[data-at-period]'), function(pBtn){
          pBtn.addEventListener('click', function(){
            curPeriod = pBtn.getAttribute('data-at-period') || '1M';
            each(sec.querySelectorAll('[data-at-period]'), function(b){ b.classList.toggle('is-active', b === pBtn); });
            redrawHistoryChart();
            fetchLiveHistoryIfAvailable(curAssetId, curPeriod);
          });
        });
        each(sec.querySelectorAll('.vsl-at-item'), function(card){
          card.addEventListener('click', function(){
            var aid = card.getAttribute('data-at-asset-id');
            if (aid && histMap[aid]) {
              curAssetId = aid;
              if (chartSelect) chartSelect.value = aid;
              redrawHistoryChart();
              fetchLiveHistoryIfAvailable(curAssetId, curPeriod);
            }
          });
        });
      }

      if (atCfg.enableLiveRefresh && window.fetch) {
        var ids = [];
        each(sec.querySelectorAll('.vsl-at-item'), function(card){
          var cid = card.getAttribute('data-at-cg');
          if (cid && ids.indexOf(cid) === -1) ids.push(cid);
        });
        var vs = String(atCfg.currency || 'USD').toLowerCase();
        var sym = vs === 'eur' ? '€' : vs === 'gbp' ? '£' : vs === 'chf' ? 'CHF ' : '$';
        function pullPrices(){
          if (!ids.length || document.hidden) return;
          var url = 'https://api.coingecko.com/api/v3/simple/price?ids=' + encodeURIComponent(ids.join(',')) + '&vs_currencies=' + encodeURIComponent(vs) + '&include_24hr_change=true';
          fetch(url).then(function(r){ return r.ok ? r.json() : null; }).then(function(data){
            if (!data) return;
            each(sec.querySelectorAll('.vsl-at-item'), function(card){
              var cid = card.getAttribute('data-at-cg');
              var row = cid ? data[cid] : null;
              if (!row || typeof row[vs] !== 'number') return;
              var price = row[vs];
              var chg = typeof row[vs + '_24h_change'] === 'number' ? row[vs + '_24h_change'] : Number(card.getAttribute('data-at-chg') || 0);
              var pEl = card.querySelector('[data-at-price-el]');
              var cEl = card.querySelector('[data-at-chg-el]');
              if (pEl) pEl.textContent = sym + (price >= 1000 ? price.toLocaleString('en-US', { maximumFractionDigits: 2 }) : price < 0.01 ? price.toFixed(6) : price.toFixed(price < 10 ? 4 : 2));
              if (cEl) {
                cEl.textContent = (chg >= 0 ? '+' : '') + chg.toFixed(2) + '%';
                cEl.classList.toggle('is-up', chg >= 0);
                cEl.classList.toggle('is-down', chg < 0);
              }
              card.classList.add(chg >= 0 ? 'vsl-at-flash-up' : 'vsl-at-flash-down');
              setTimeout(function(){ card.classList.remove('vsl-at-flash-up', 'vsl-at-flash-down'); }, 900);
            });
            var stamp = sec.querySelector('[data-at-stamp]');
            if (stamp) stamp.textContent = 'Live · ' + new Date().toLocaleTimeString();
          }).catch(function(){});
        }
        pullPrices();
        var intervalMs = Math.max(15, Number(atCfg.refreshIntervalSec) || 60) * 1000;
        setInterval(pullPrices, intervalMs);
      }
    });
  }`);
  }

  if (manifest.hasPackeryMasonry) {
    chunks.push(`
  // Packery-Style Draggable Masonry Mosaic (drag-and-drop reorder + dense bin-packing + reset)
  each(document.querySelectorAll('[data-vsl-packery="true"]'), function(grid){
    if (grid.getAttribute('data-packery-drag') !== 'true') return;
    var originalOrder = [];
    each(grid.querySelectorAll('.vsl-mosaic-tile'), function(t){ originalOrder.push(t); });
    var draggedTile = null;
    var suppressClickUntil = 0;

    each(grid.querySelectorAll('.vsl-mosaic-tile[draggable="true"]'), function(tile){
      tile.addEventListener('dragstart', function(ev){
        draggedTile = tile;
        tile.classList.add('is-dragging');
        if (ev.dataTransfer) {
          ev.dataTransfer.effectAllowed = 'move';
          try { ev.dataTransfer.setData('text/plain', tile.getAttribute('data-tile-id') || 'tile'); } catch (_e) {}
        }
      });
      tile.addEventListener('dragend', function(){
        tile.classList.remove('is-dragging');
        each(grid.querySelectorAll('.vsl-mosaic-tile'), function(t){ t.classList.remove('is-drop-target'); });
        draggedTile = null;
        suppressClickUntil = Date.now() + 260;
      });
      tile.addEventListener('dragover', function(ev){
        if (!draggedTile || draggedTile === tile || tile.getAttribute('data-packery-stamped') === 'true') return;
        ev.preventDefault();
        tile.classList.add('is-drop-target');
      });
      tile.addEventListener('dragleave', function(){
        tile.classList.remove('is-drop-target');
      });
      tile.addEventListener('drop', function(ev){
        ev.preventDefault();
        tile.classList.remove('is-drop-target');
        if (!draggedTile || draggedTile === tile || tile.getAttribute('data-packery-stamped') === 'true') return;
        var all = Array.prototype.slice.call(grid.children);
        var fromIdx = all.indexOf(draggedTile);
        var toIdx = all.indexOf(tile);
        if (fromIdx < 0 || toIdx < 0) return;
        if (fromIdx < toIdx) {
          grid.insertBefore(draggedTile, tile.nextSibling);
        } else {
          grid.insertBefore(draggedTile, tile);
        }
        suppressClickUntil = Date.now() + 260;
      });
      tile.addEventListener('click', function(ev){
        if (Date.now() < suppressClickUntil) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
        }
      });
    });

    var prevEl = grid.previousElementSibling;
    var resetBtn = prevEl ? prevEl.querySelector('[data-vsl-packery-reset]') : null;
    if (resetBtn) {
      resetBtn.addEventListener('click', function(){
        each(originalOrder, function(t){ grid.appendChild(t); });
      });
    }
  });`);
  }

  if (manifest.hasFlickitySlider) {
    chunks.push(`
  // Flickity-Style Interactive Physics Slider (swipe/drag, parallax, groupCells, autoPlay, wrapAround)
  var flickityNodes = document.querySelectorAll('[data-vsl-flickity="true"]');
  if (flickityNodes.length) {
    each(flickityNodes, function(sec){
      var cfgEl = sec.querySelector('.vsl-flk-config');
      var fCfg = {};
      try { fCfg = JSON.parse(cfgEl ? cfgEl.textContent : '{}'); } catch (_e) {}
      var viewport = sec.querySelector('[data-flk-viewport]');
      var track = sec.querySelector('[data-flk-track]');
      var cells = sec.querySelectorAll('.vsl-flk-cell');
      var selBtns = sec.querySelectorAll('[data-flk-go]');
      var counterEl = sec.querySelector('[data-flk-counter]');
      if (!viewport || !track || !cells.length) return;

      var groupSize = Math.max(1, Number(fCfg.groupCells) || 1);
      var totalGroups = Math.max(1, Math.ceil(cells.length / groupSize));
      var index = 0;
      var dragging = false;
      var startX = 0;
      var deltaX = 0;
      var timer = null;
      var hovered = false;
      var inView = true;

      function updateParallax(offsetPx){
        if (!fCfg.parallax || fCfg.fade || reduce) return;
        var vw = viewport.getBoundingClientRect().width || 1;
        each(cells, function(cell, cIdx){
          var img = cell.querySelector('.vsl-flk-media img');
          if (!img) return;
          var rel = (cIdx / groupSize - index) + (offsetPx / vw);
          var shift = Math.max(-24, Math.min(24, rel * 18));
          img.style.transform = 'translate3d(' + shift.toFixed(1) + 'px,0,0)';
        });
      }

      function render(extraPx){
        var dx = extraPx || 0;
        var vw = viewport.getBoundingClientRect().width || 1;
        var gap = parseFloat(getComputedStyle(track).gap || '0') || 0;
        var stride = vw + gap;
        if (!fCfg.fade) {
          var tx = -(index * stride) + dx;
          track.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,0,0)';
        }
        each(cells, function(cell, cIdx){
          var startC = index * groupSize;
          var active = cIdx >= startC && cIdx < startC + groupSize;
          cell.classList.toggle('is-selected', active);
        });
        each(selBtns, function(btn, bIdx){
          btn.classList.toggle('is-active', bIdx === index);
          btn.setAttribute('aria-selected', bIdx === index ? 'true' : 'false');
        });
        if (counterEl) {
          counterEl.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(totalGroups).padStart(2, '0');
        }
        updateParallax(dx);
      }

      function goTo(next){
        if (fCfg.wrapAround) {
          index = ((next % totalGroups) + totalGroups) % totalGroups;
        } else {
          index = Math.max(0, Math.min(totalGroups - 1, next));
        }
        render(0);
      }

      var prevBtn = sec.querySelector('[data-flk-prev]');
      var nextBtn = sec.querySelector('[data-flk-next]');
      if (prevBtn) prevBtn.addEventListener('click', function(){ goTo(index - 1); });
      if (nextBtn) nextBtn.addEventListener('click', function(){ goTo(index + 1); });
      each(selBtns, function(btn){
        btn.addEventListener('click', function(){
          goTo(Number(btn.getAttribute('data-flk-go')) || 0);
        });
      });

      sec.addEventListener('keydown', function(ev){
        if (ev.key === 'ArrowLeft') { ev.preventDefault(); goTo(index - 1); }
        else if (ev.key === 'ArrowRight') { ev.preventDefault(); goTo(index + 1); }
      });

      if (fCfg.draggable) {
        viewport.addEventListener('pointerdown', function(ev){
          if (ev.button && ev.button !== 0) return;
          dragging = true;
          startX = ev.clientX;
          deltaX = 0;
          sec.classList.add('is-dragging');
        });
        window.addEventListener('pointermove', function(ev){
          if (!dragging) return;
          deltaX = ev.clientX - startX;
          render(deltaX);
        });
        window.addEventListener('pointerup', function(){
          if (!dragging) return;
          dragging = false;
          sec.classList.remove('is-dragging');
          if (Math.abs(deltaX) > 48) {
            goTo(deltaX < 0 ? index + 1 : index - 1);
          } else {
            render(0);
          }
          deltaX = 0;
        });
      }

      function startAuto(){
        if (timer) { clearInterval(timer); timer = null; }
        var ms = Number(fCfg.autoPlayMs) || 0;
        if (ms < 800 || reduce || totalGroups <= 1) return;
        timer = setInterval(function(){
          if (document.hidden || !inView || (fCfg.pauseAutoPlayOnHover && hovered)) return;
          goTo(index + 1);
        }, ms);
      }

      sec.addEventListener('mouseenter', function(){ hovered = true; });
      sec.addEventListener('mouseleave', function(){ hovered = false; });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function(entries){
          each(entries, function(entry){ inView = entry.isIntersecting; });
        }, { threshold: 0.05 }).observe(sec);
      }
      window.addEventListener('resize', function(){ render(0); }, { passive: true });
      render(0);
      startAuto();
    });
  }`);
  }

  if (manifest.hasInfiniteScroll) {
    chunks.push(`
  // Infinite Scroll Post Feed (IntersectionObserver + Load More + Paywall replacement cards)
  each(document.querySelectorAll('[data-vsl-infinite-scroll="true"]'), function(sec){
    var dataNode = sec.querySelector('.vsl-inf-data');
    var listEl = sec.querySelector('[data-inf-list]');
    var moreBtn = sec.querySelector('[data-inf-more]');
    var sentinel = sec.querySelector('[data-inf-sentinel]');
    var statusEl = sec.querySelector('[data-inf-status]');
    if (!dataNode || !listEl) return;
    var cfgData = null;
    try { cfgData = JSON.parse(dataNode.textContent || '{}'); } catch (_e) {}
    if (!cfgData || !Array.isArray(cfgData.posts)) return;

    var rendered = Number(sec.getAttribute('data-inf-rendered')) || 0;
    var batchSize = Math.max(1, Number(cfgData.batchSize) || 3);

    function el(tag, cls, txt){
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (typeof txt === 'string') n.textContent = txt;
      return n;
    }

    function buildCard(item){
      var card = el('article', item.paywalled ? 'vsl-inf-card vsl-inf-paywall-card' : 'vsl-inf-card');
      if (item.paywalled) {
        var media = el('div', 'vsl-inf-pw-media');
        var img = document.createElement('img');
        img.src = cfgData.paywallImageUrl || '';
        img.alt = cfgData.paywallHeading || 'Premium content';
        img.loading = 'lazy';
        media.appendChild(img);
        media.appendChild(el('span', 'vsl-inf-pw-badge', (cfgData.paywallBadgeLabel || 'Premium') + ' · $' + Number(item.paywallPrice || 0).toFixed(2) + ' ' + (item.paywallCurrency || 'USD')));
        card.appendChild(media);
        var body = el('div', 'vsl-inf-body');
        var meta = el('div', 'vsl-inf-meta');
        if (cfgData.showDate && item.monthFolder) meta.appendChild(el('span', '', item.monthFolder));
        if (cfgData.showAuthor && item.author) meta.appendChild(el('span', '', item.author));
        body.appendChild(meta);
        var h4 = el('h4', 'vsl-inf-title');
        var tl = el('a', '', item.title);
        tl.href = item.href;
        h4.appendChild(tl);
        body.appendChild(h4);
        body.appendChild(el('p', 'vsl-inf-pw-heading', cfgData.paywallHeading || 'Unlock this article'));
        body.appendChild(el('p', 'vsl-inf-excerpt', cfgData.paywallDescription || ''));
        var cta = el('a', 'vsl-inf-pw-btn', (cfgData.paywallButtonLabel || 'Unlock Article') + ' →');
        cta.href = item.href;
        body.appendChild(cta);
        card.appendChild(body);
        return card;
      }
      if (item.heroImage) {
        var th = el('a', 'vsl-inf-thumb');
        th.href = item.href;
        var timg = document.createElement('img');
        timg.src = item.heroImage;
        timg.alt = item.title;
        timg.loading = 'lazy';
        th.appendChild(timg);
        card.appendChild(th);
      }
      var b = el('div', 'vsl-inf-body');
      var m = el('div', 'vsl-inf-meta');
      if (cfgData.showDate && item.monthFolder) m.appendChild(el('span', '', item.monthFolder));
      if (cfgData.showAuthor && item.author) m.appendChild(el('span', '', item.author));
      if (cfgData.showReadTime && item.readMin) m.appendChild(el('span', '', item.readMin + ' min read'));
      b.appendChild(m);
      var titleH = el('h4', 'vsl-inf-title');
      var link = el('a', '', item.title);
      link.href = item.href;
      titleH.appendChild(link);
      b.appendChild(titleH);
      if (cfgData.showExcerpt && item.excerpt) b.appendChild(el('p', 'vsl-inf-excerpt', item.excerpt));
      var rd = el('a', 'vsl-inf-read', 'Read Article →');
      rd.href = item.href;
      b.appendChild(rd);
      card.appendChild(b);
      return card;
    }

    function appendNextBatch(){
      if (rendered >= cfgData.posts.length) return;
      var slice = cfgData.posts.slice(rendered, rendered + batchSize);
      for (var i = 0; i < slice.length; i++) {
        listEl.appendChild(buildCard(slice[i]));
      }
      rendered += slice.length;
      sec.setAttribute('data-inf-rendered', String(rendered));
      var left = Math.max(0, cfgData.posts.length - rendered);
      if (moreBtn) {
        if (left > 0) {
          moreBtn.textContent = 'Load More Posts (' + left + ' remaining)';
        } else {
          moreBtn.hidden = true;
        }
      }
      if (left === 0 && statusEl) statusEl.hidden = false;
    }

    if (moreBtn) moreBtn.addEventListener('click', appendNextBatch);
    if (cfgData.loadMode === 'auto' && sentinel && 'IntersectionObserver' in window) {
      var infIo = new IntersectionObserver(function(entries){
        each(entries, function(entry){
          if (entry.isIntersecting) appendNextBatch();
        });
      }, { rootMargin: '160px 0px' });
      infIo.observe(sentinel);
    }
  });`);
  }

  if (manifest.hasTabsBlock) {
    chunks.push(`
  // Interactive Tabs Block (show-selected, collapsible, hidden-until-selected, keyboard arrows)
  each(document.querySelectorAll('[data-vsl-tabs="true"]'), function(sec){
    var mode = sec.getAttribute('data-tabs-mode') || 'show-selected';
    var allowHide = sec.getAttribute('data-allow-hide') === 'true' || mode !== 'show-selected';
    var btns = sec.querySelectorAll('[data-vsl-tab-idx]');
    var panels = sec.querySelectorAll('[data-vsl-panel-idx]');
    var hideBtn = sec.querySelector('[data-vsl-tabs-hide]');
    var emptyEl = sec.querySelector('[data-vsl-tabs-empty]');

    function getActive(){
      for (var i = 0; i < btns.length; i++) {
        if (btns[i].classList.contains('is-active')) return i;
      }
      return -1;
    }

    function setActive(idx){
      each(btns, function(b, i){
        var on = i === idx;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      each(panels, function(p, i){
        var on = i === idx;
        p.classList.toggle('is-active', on);
        p.hidden = !on;
      });
      if (emptyEl) emptyEl.hidden = idx !== -1;
      if (hideBtn) hideBtn.hidden = idx === -1;
    }

    each(btns, function(btn, idx){
      btn.addEventListener('click', function(){
        var cur = getActive();
        if (cur === idx && allowHide) {
          setActive(-1);
        } else {
          setActive(idx);
        }
      });
      btn.addEventListener('keydown', function(ev){
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') {
          ev.preventDefault();
          var next = (idx + 1) % btns.length;
          btns[next].focus();
          setActive(next);
        } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') {
          ev.preventDefault();
          var prev = (idx - 1 + btns.length) % btns.length;
          btns[prev].focus();
          setActive(prev);
        }
      });
    });

    if (hideBtn) {
      hideBtn.addEventListener('click', function(){ setActive(-1); });
    }
  });`);
  }

  if (manifest.hasPollBlock) {
    chunks.push(`
  // Interactive Poll Block (modify selection before Vote button, 1 unique IP vote via /api/polls/:id)
  each(document.querySelectorAll('[data-vsl-poll="true"]'), function(sec){
    var dataNode = sec.querySelector('.vsl-poll-data');
    if (!dataNode) return;
    var poll = null;
    try { poll = JSON.parse(dataNode.textContent || '{}'); } catch (_e) {}
    if (!poll || !poll.pollId) return;

    var ballotEl = sec.querySelector('[data-poll-ballot]');
    var resultsEl = sec.querySelector('[data-poll-results]');
    var submitBtn = sec.querySelector('[data-poll-submit]');
    var hintEl = sec.querySelector('[data-poll-hint]');
    var totalEl = sec.querySelector('[data-poll-total]');
    var msgEl = sec.querySelector('[data-poll-msg]');
    var optBtns = sec.querySelectorAll('[data-poll-opt-id]');
    var selectedOptId = null;
    var locked = false;

    function renderResults(counts, chosenId, note){
      var total = 0;
      each(poll.options || [], function(o){ total += Math.max(0, Number((counts || {})[o.id]) || 0); });
      each(sec.querySelectorAll('[data-poll-res-id]'), function(row){
        var oid = row.getAttribute('data-poll-res-id');
        var v = Math.max(0, Number((counts || {})[oid]) || 0);
        var pct = total > 0 ? Math.round((v / total) * 1000) / 10 : 0;
        var stat = row.querySelector('[data-poll-res-stat]');
        var fill = row.querySelector('[data-poll-res-fill]');
        if (stat) stat.textContent = (poll.showPercentages !== false ? pct + '% · ' : '') + v + (v === 1 ? ' vote' : ' votes');
        if (fill) fill.style.width = pct + '%';
        row.classList.toggle('is-chosen', Boolean(chosenId && oid === chosenId));
      });
      if (totalEl) totalEl.textContent = total + (total === 1 ? ' total vote' : ' total votes');
      if (msgEl && note) msgEl.textContent = note;
      if (ballotEl) ballotEl.hidden = true;
      if (resultsEl) resultsEl.hidden = false;
      locked = true;
    }

    each(optBtns, function(btn){
      btn.addEventListener('click', function(){
        if (locked) return;
        selectedOptId = btn.getAttribute('data-poll-opt-id');
        each(optBtns, function(b){
          var isSel = b === btn;
          b.classList.toggle('is-selected', isSel);
          b.setAttribute('aria-checked', isSel ? 'true' : 'false');
        });
        if (submitBtn) submitBtn.disabled = false;
        if (hintEl) hintEl.textContent = 'Choice ready — click another option to change, or click Vote to submit.';
      });
    });

    if (submitBtn) {
      submitBtn.addEventListener('click', function(){
        if (locked || !selectedOptId) return;
        submitBtn.disabled = true;
        var origTxt = submitBtn.textContent;
        submitBtn.textContent = 'Submitting...';
        var payload = {
          optionId: selectedOptId,
          question: poll.question,
          options: poll.options
        };
        if (window.fetch) {
          fetch('/api/polls/' + encodeURIComponent(poll.pollId) + '/vote', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          }).then(function(r){
            return r.json().then(function(body){ return { ok: r.ok, status: r.status, body: body }; });
          }).then(function(res){
            if (res.body && res.body.counts) {
              var note = res.status === 409
                ? 'This IP address has already voted in this poll.'
                : 'Vote validated · One vote per unique IP';
              renderResults(res.body.counts, selectedOptId, note);
            } else {
              var localCounts = Object.assign({}, poll.counts || {});
              localCounts[selectedOptId] = (Number(localCounts[selectedOptId]) || 0) + 1;
              renderResults(localCounts, selectedOptId, 'Vote recorded locally (static preview)');
            }
          }).catch(function(){
            var localCounts = Object.assign({}, poll.counts || {});
            localCounts[selectedOptId] = (Number(localCounts[selectedOptId]) || 0) + 1;
            renderResults(localCounts, selectedOptId, 'Vote recorded for this static session');
          });
        } else {
          submitBtn.textContent = origTxt;
          var fallbackCounts = Object.assign({}, poll.counts || {});
          fallbackCounts[selectedOptId] = (Number(fallbackCounts[selectedOptId]) || 0) + 1;
          renderResults(fallbackCounts, selectedOptId, 'Vote recorded');
        }
      });
    }

    // Check server IP status on mount so repeat visitors from the same IP see live results directly
    if (window.fetch) {
      fetch('/api/polls/' + encodeURIComponent(poll.pollId))
        .then(function(r){ return r.ok ? r.json() : null; })
        .then(function(status){
          if (!status) return;
          if (status.counts) poll.counts = status.counts;
          if (status.hasVoted) {
            renderResults(status.counts || poll.counts, null, 'Your IP address has already voted in this poll.');
          }
        })
        .catch(function(){});
    }
  });`);
  }

  if (manifest.hasStockTicker) {
    chunks.push(`
  // Stock Ticker off-screen GPU pause
  var stockTickers = document.querySelectorAll('[data-vsl-stock-ticker="true"]');
  if (stockTickers.length && 'IntersectionObserver' in window) {
    var stIo = new IntersectionObserver(function(entries){
      each(entries, function(entry){
        entry.target.classList.toggle('vsl-st-paused', !entry.isIntersecting);
      });
    }, { threshold: 0.01 });
    each(stockTickers, function(el){ stIo.observe(el); });
  }`);
  }

  if (manifest.hasCtaRipple) {
    chunks.push(`
  // CTA Button Click Ripple Effect (MagicUI-inspired)
  each(document.querySelectorAll('[data-vsl-ripple="true"]'), function(btn){
    btn.addEventListener('click', function(ev){
      if (reduce) return;
      var rect = btn.getBoundingClientRect();
      var size = Math.max(rect.width, rect.height) * 2.15;
      var x = (ev.clientX ? ev.clientX - rect.left : rect.width / 2);
      var y = (ev.clientY ? ev.clientY - rect.top : rect.height / 2);
      var wave = document.createElement('span');
      wave.className = 'vsl-cta-ripple';
      wave.style.width = size + 'px';
      wave.style.height = size + 'px';
      wave.style.left = x + 'px';
      wave.style.top = y + 'px';
      btn.appendChild(wave);
      wave.addEventListener('animationend', function(){
        if (wave.parentNode) wave.parentNode.removeChild(wave);
      });
      setTimeout(function(){
        if (wave.parentNode) wave.parentNode.removeChild(wave);
      }, 750);
    });
  });`);
  }

  if (manifest.hasPixelImage) {
    chunks.push(`
  // Picture Block Pixel Image Reveal Animation
  var pixelImgs = document.querySelectorAll('[data-vsl-pixel-img="true"]');
  if (pixelImgs.length) {
    var pxIo = (!reduce && 'IntersectionObserver' in window) ? new IntersectionObserver(function(entries){
      each(entries, function(entry){
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          pxIo.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14 }) : null;
    each(pixelImgs, function(wrap){
      if (reduce || wrap.getAttribute('data-pixel-scroll') === 'false' || !pxIo) {
        requestAnimationFrame(function(){ wrap.classList.add('is-revealed'); });
      } else {
        pxIo.observe(wrap);
      }
    });
  }`);
  }

  if (manifest.hasBackgroundBlock) {
    chunks.push(`
  // Background Studio Runtime (Shader Canvases, Spotlight Tracker, Ripple Boxes)
  each(document.querySelectorAll('[data-vsl-background="true"]'), function(block){
    var variant = block.getAttribute('data-bg-variant') || '';
    var interactive = block.classList.contains('is-interactive');

    if (variant === 'spotlight-shader' && interactive) {
      block.addEventListener('pointermove', function(ev){
        var r = block.getBoundingClientRect();
        if (r.width <= 0) return;
        var pct = Math.max(15, Math.min(85, ((ev.clientX - r.left) / r.width) * 100));
        block.style.setProperty('--vsl-spot-x', pct.toFixed(1) + '%');
      }, { passive: true });
    }

    if (variant === 'ripple-boxes') {
      var grid = block.querySelector('[data-vsl-bg-ripple-grid="true"]');
      if (grid) {
        var cells = grid.querySelectorAll('.vsl-bg-rbox');
        var cols = 12;
        function triggerRipple(idx){
          var row0 = Math.floor(idx / cols);
          var col0 = idx % cols;
          each(cells, function(cell, i){
            var d = Math.abs(Math.floor(i / cols) - row0) + Math.abs((i % cols) - col0);
            if (d > 6) return;
            setTimeout(function(){
              cell.classList.add('is-rippling');
              setTimeout(function(){ cell.classList.remove('is-rippling'); }, 420);
            }, d * 42);
          });
        }
        grid.addEventListener('click', function(ev){
          var target = ev.target && ev.target.closest ? ev.target.closest('.vsl-bg-rbox') : null;
          if (!target) return;
          var idx = parseInt(target.getAttribute('data-rbox') || '0', 10);
          triggerRipple(idx);
        });
        if (interactive) {
          var lastHover = -1;
          grid.addEventListener('pointermove', function(ev){
            var target = ev.target && ev.target.closest ? ev.target.closest('.vsl-bg-rbox') : null;
            if (!target) return;
            var idx = parseInt(target.getAttribute('data-rbox') || '-1', 10);
            if (idx >= 0 && idx !== lastHover) {
              lastHover = idx;
              target.classList.add('is-rippling');
              setTimeout(function(){ target.classList.remove('is-rippling'); }, 340);
            }
          }, { passive: true });
        }
      }
    }

    var canvas = block.querySelector('[data-vsl-bg-canvas="true"]');
    var cfgScript = block.querySelector('.vsl-bg-shader-cfg');
    if (canvas && cfgScript && canvas.getContext) {
      var scfg = {};
      try { scfg = JSON.parse(cfgScript.textContent || '{}'); } catch (e) { scfg = {}; }
      var ctx = canvas.getContext('2d');
      if (!ctx) return;
      var w = 1, h = 1, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var ptrX = -999, ptrY = -999;
      var visible = true, animId = 0, lastFrame = 0, phase = 0;

      function resizeCanvas(){
        var r = block.getBoundingClientRect();
        w = Math.max(120, Math.round(r.width));
        h = Math.max(120, Math.round(r.height));
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      if (scfg.interactive) {
        block.addEventListener('pointermove', function(ev){
          var r = block.getBoundingClientRect();
          ptrX = ev.clientX - r.left;
          ptrY = ev.clientY - r.top;
        }, { passive: true });
        block.addEventListener('pointerleave', function(){ ptrX = -999; ptrY = -999; }, { passive: true });
      }

      function drawShader(t){
        ctx.clearRect(0, 0, w, h);
        var c1 = scfg.c1 || '#38bdf8', c2 = scfg.c2 || '#6366f1', c3 = scfg.c3 || '#a855f7';
        var op = Math.max(0.15, Math.min(1, Number(scfg.opacity) || 0.72));
        ctx.globalAlpha = op;

        if (scfg.variant === 'dot-distortion-shader') {
          var step = Math.max(16, Math.min(48, Number(scfg.scale) || 26));
          for (var y = step * 0.5; y < h; y += step) {
            for (var x = step * 0.5; x < w; x += step) {
              var wave = Math.sin(x * 0.022 + t * 1.4) * Math.cos(y * 0.022 - t * 1.1);
              var dx = Math.cos(y * 0.018 + t) * 5 * wave;
              var dy = Math.sin(x * 0.018 + t) * 5 * wave;
              var radius = 1.6 + (wave + 1) * 0.95;
              if (ptrX > -100) {
                var vx = x - ptrX, vy = y - ptrY;
                var dist = Math.sqrt(vx * vx + vy * vy);
                if (dist < 130 && dist > 1) {
                  var force = (1 - dist / 130) * 18;
                  dx += (vx / dist) * force;
                  dy += (vy / dist) * force;
                  radius += (1 - dist / 130) * 1.6;
                }
              }
              ctx.fillStyle = ((x + y) % (step * 2) < step) ? c1 : c2;
              ctx.beginPath();
              ctx.arc(x + dx, y + dy, radius, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        } else if (scfg.variant === 'ribbon-gradient-shader') {
          var bands = 5;
          for (var b = 0; b < bands; b++) {
            var grad = ctx.createLinearGradient(0, 0, w, h);
            grad.addColorStop(0, b % 2 === 0 ? c1 : c2);
            grad.addColorStop(0.5, c3);
            grad.addColorStop(1, b % 2 === 0 ? c2 : c1);
            ctx.strokeStyle = grad;
            ctx.lineWidth = Math.max(24, h * 0.14);
            ctx.lineCap = 'round';
            ctx.globalAlpha = op * (0.28 + b * 0.08);
            ctx.beginPath();
            var baseY = h * (0.2 + b * 0.15);
            for (var rx = -20; rx <= w + 20; rx += 24) {
              var ry = baseY + Math.sin(rx * 0.008 + t * (0.9 + b * 0.18) + b * 1.1) * (36 + b * 8) + Math.cos(rx * 0.004 - t * 0.6) * 18;
              if (rx === -20) ctx.moveTo(rx, ry);
              else ctx.lineTo(rx, ry);
            }
            ctx.stroke();
          }
        } else if (scfg.variant === 'line-gradient-shader') {
          var lines = 14;
          for (var li = 0; li < lines; li++) {
            var lgrad = ctx.createLinearGradient(0, 0, w, 0);
            lgrad.addColorStop(0, 'transparent');
            lgrad.addColorStop(0.25, c1);
            lgrad.addColorStop(0.55, c2);
            lgrad.addColorStop(0.85, c3);
            lgrad.addColorStop(1, 'transparent');
            ctx.strokeStyle = lgrad;
            ctx.lineWidth = 1.6;
            ctx.globalAlpha = op * (0.35 + (li % 3) * 0.18);
            ctx.beginPath();
            var ly0 = (h / (lines + 1)) * (li + 1);
            for (var lx = 0; lx <= w; lx += 18) {
              var ly = ly0 + Math.sin(lx * 0.012 + t * 1.25 + li * 0.45) * 18;
              if (lx === 0) ctx.moveTo(lx, ly);
              else ctx.lineTo(lx, ly);
            }
            ctx.stroke();
          }
        }
        ctx.globalAlpha = 1;
      }

      function tick(now){
        if (!visible || document.hidden) { animId = 0; return; }
        if (now - lastFrame >= 33) {
          lastFrame = now;
          phase += 0.032 * (Number(scfg.speed) || 1);
          drawShader(phase);
        }
        animId = raf(tick);
      }

      resizeCanvas();
      drawShader(0.4);
      window.addEventListener('resize', function(){ resizeCanvas(); drawShader(phase); }, { passive: true });

      if (scfg.animated && !reduce) {
        if ('IntersectionObserver' in window) {
          var bgIo = new IntersectionObserver(function(entries){
            visible = Boolean(entries[0] && entries[0].isIntersecting);
            if (visible && !animId) animId = raf(tick);
          }, { threshold: 0.02 });
          bgIo.observe(block);
        }
        animId = raf(tick);
      }
    }
  });`);
  }

  if (manifest.hasLampEffect) {
    chunks.push(`
  // Lamp Effect Scroll Reveal
  var lampBlocks = document.querySelectorAll('[data-vsl-lamp="true"]');
  if (lampBlocks.length) {
    var lampIo = (!reduce && 'IntersectionObserver' in window) ? new IntersectionObserver(function(entries){
      each(entries, function(entry){
        if (entry.isIntersecting) {
          entry.target.classList.add('is-lit');
          lampIo.unobserve(entry.target);
        }
      });
    }, { threshold: 0.18 }) : null;
    each(lampBlocks, function(el){
      if (reduce || el.getAttribute('data-lamp-scroll') === 'false' || !lampIo) {
        el.classList.add('is-lit');
      } else {
        lampIo.observe(el);
      }
    });
  }`);
  }

  if (manifest.hasChromaticImage) {
    chunks.push(`
  // Chromatic Image Interactive RGB Shift & 3D Tilt
  each(document.querySelectorAll('[data-vsl-chromatic="true"]'), function(wrap){
    var trigger = wrap.getAttribute('data-chromatic-trigger') || 'hover';
    var intensity = parseFloat(wrap.getAttribute('data-chromatic-intensity') || '8') || 8;
    var tilt = wrap.getAttribute('data-chromatic-tilt') === 'true';
    if (trigger === 'scroll' && 'IntersectionObserver' in window && !reduce) {
      var chrIo = new IntersectionObserver(function(entries){
        each(entries, function(entry){
          entry.target.classList.toggle('is-chromatic-active', entry.isIntersecting);
        });
      }, { threshold: 0.3 });
      chrIo.observe(wrap);
    }
    if (reduce) return;
    wrap.addEventListener('pointermove', function(ev){
      var r = wrap.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      var nx = ((ev.clientX - r.left) / r.width) * 2 - 1;
      var ny = ((ev.clientY - r.top) / r.height) * 2 - 1;
      wrap.style.setProperty('--vsl-chr-dx', (nx * intensity * 1.45).toFixed(1) + 'px');
      wrap.style.setProperty('--vsl-chr-dy', (ny * intensity * 0.9).toFixed(1) + 'px');
      if (tilt) {
        wrap.style.transform = 'perspective(900px) rotateY(' + (nx * 6).toFixed(2) + 'deg) rotateX(' + (-ny * 5).toFixed(2) + 'deg)';
      }
    }, { passive: true });
    wrap.addEventListener('pointerleave', function(){
      wrap.style.transform = '';
    }, { passive: true });
  });`);
  }

  if (manifest.hasDisintegratingGallery) {
    chunks.push(`
  // Disintegrating Gallery Canvas Particle Engine
  each(document.querySelectorAll('[data-vsl-disintegrating-gallery="true"]'), function(block){
    var canvas = block.querySelector('[data-vsl-dg-canvas="true"]');
    var dataEl = block.querySelector('.vsl-dg-data');
    if (!canvas || !dataEl || !canvas.getContext) return;
    var gcfg = {};
    try { gcfg = JSON.parse(dataEl.textContent || '{}'); } catch (e) { return; }
    var items = Array.isArray(gcfg.items) ? gcfg.items : [];
    if (!items.length) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var w = 640, h = Number(gcfg.heightPx) || 340;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var cardW = Number(gcfg.cardWidthPx) || 260;
    var cardH = Math.max(140, h - 54);
    var gap = Number(gcfg.gapPx) || 28;
    var stride = cardW + gap;
    var totalW = stride * items.length;
    var pSize = Math.max(4, Math.min(18, Number(gcfg.particleSize) || 7));
    var spread = Math.max(12, Math.min(180, Number(gcfg.scatterSpread) || 78));
    var edgePct = Math.max(10, Math.min(45, Number(gcfg.edgeThresholdPct) || 26)) / 100;
    var speed = Math.max(0.2, Math.min(4, Number(gcfg.speed) || 1));
    var dir = gcfg.direction === 'right' ? 1 : -1;
    var mode = gcfg.mode || 'edge-dissolve';
    var pStyle = gcfg.particleStyle || 'lights';
    var tStyle = gcfg.transitionStyle || 'radial-wave';
    var accentHex = gcfg.accentColor || '#38bdf8';
    var secondaryHex = gcfg.secondaryColor || '#a855f7';
    var glowStrength = Math.max(0, Math.min(100, Number(gcfg.glowIntensity != null ? gcfg.glowIntensity : 65))) / 100;
    var waveFreq = Math.max(1, Math.min(12, Number(gcfg.waveFrequency) || 4));

    var offset = 0, paused = false, hovered = false, visible = true, animId = 0, lastTs = 0, phaseTime = 0;
    var shatterIdx = -1, shatterProg = 0;

    // Preload images into offscreen sampled pixel grids for fast zero-allocation drawing
    var loadedCards = items.map(function(it, idx){
      var rec = { item: it, img: null, ready: false, samples: [], seed: idx * 97 + 13 };
      var im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = function(){
        rec.img = im;
        rec.ready = true;
        try {
          var oc = document.createElement('canvas');
          var sw = Math.max(12, Math.min(48, Math.round(cardW / pSize)));
          var sh = Math.max(12, Math.min(48, Math.round(cardH / pSize)));
          oc.width = sw; oc.height = sh;
          var octx = oc.getContext('2d');
          if (octx) {
            octx.drawImage(im, 0, 0, sw, sh);
            var px = octx.getImageData(0, 0, sw, sh).data;
            var samples = [];
            for (var py = 0; py < sh; py++) {
              for (var pxI = 0; pxI < sw; pxI++) {
                var off = (py * sw + pxI) * 4;
                if (px[off + 3] < 20) continue;
                var h1 = Math.sin((pxI * 12.9898 + py * 78.233 + rec.seed) * 43758.5453);
                var h2 = Math.cos((pxI * 39.346 + py * 11.135 + rec.seed) * 24634.6345);
                samples.push({
                  rx: pxI / sw,
                  ry: py / sh,
                  color: 'rgb(' + px[off] + ',' + px[off + 1] + ',' + px[off + 2] + ')',
                  jx: h1,
                  jy: h2,
                  ang: Math.atan2(py / sh - 0.5, pxI / sw - 0.5),
                  rad: Math.hypot(pxI / sw - 0.5, py / sh - 0.5)
                });
              }
            }
            rec.samples = samples;
          }
        } catch (err) {
          rec.samples = [];
        }
        drawGallery();
      };
      im.src = it.url;
      return rec;
    });

    function resize(){
      var stage = block.querySelector('.vsl-dg-stage');
      var r = (stage || block).getBoundingClientRect();
      w = Math.max(280, Math.round(r.width));
      h = Math.max(200, Math.round(r.height || Number(gcfg.heightPx) || 340));
      cardH = Math.max(130, h - 52);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function computeLocalDiss(s, diss) {
      if (tStyle === 'radial-wave') {
        return Math.max(0, Math.min(1, diss * 1.45 - (0.72 - s.rad) * 0.55));
      }
      if (tStyle === 'directional-sweep') {
        var edge = dir < 0 ? s.rx : (1 - s.rx);
        return Math.max(0, Math.min(1, diss * 1.5 - edge * 0.6));
      }
      if (tStyle === 'curtain-vaporize') {
        return Math.max(0, Math.min(1, diss * 1.5 - (1 - s.ry) * 0.6));
      }
      if (tStyle === 'glitch-slice') {
        var band = Math.sin(s.ry * 28 + phaseTime * 2) * 0.25;
        return Math.max(0, Math.min(1, diss + band * diss));
      }
      if (tStyle === 'spiral-reassemble') {
        return Math.max(0, Math.min(1, diss * 1.35 - ((s.ang + Math.PI) / (Math.PI * 2)) * 0.4));
      }
      return diss;
    }

    function drawCardParticles(rec, cx, cy, diss){
      var samples = rec.samples;
      // Special wave-strip dispersion mode renders silky rippling image strips + luminous foam
      if (pStyle === 'waves' && rec.ready && rec.img) {
        var strips = Math.max(18, Math.round(cardH / Math.max(4, pSize)));
        var shPx = cardH / strips;
        var ihStep = rec.img.height / strips;
        ctx.save();
        for (var st = 0; st < strips; st++) {
          var ry = st / strips;
          var ld = Math.max(0, Math.min(1, diss * 1.3 - (tStyle === 'curtain-vaporize' ? (1 - ry) * 0.45 : 0)));
          var waveDx = Math.sin(ry * waveFreq * Math.PI * 2 + phaseTime * 3.2 + rec.seed) * ld * spread * 0.72;
          var waveDy = Math.cos(ry * waveFreq * Math.PI + phaseTime * 2.1) * ld * 14;
          var sliceAlpha = Math.max(0, 1 - ld * 1.04);
          ctx.globalAlpha = sliceAlpha;
          ctx.drawImage(rec.img, 0, st * ihStep, rec.img.width, ihStep, cx + waveDx, cy + st * shPx + waveDy, cardW * (1 - ld * 0.12), shPx + 0.8);
          if (ld > 0.25 && glowStrength > 0.1) {
            ctx.fillStyle = st % 2 === 0 ? accentHex : secondaryHex;
            ctx.globalAlpha = sliceAlpha * glowStrength * 0.55;
            ctx.fillRect(cx + waveDx + (waveDx > 0 ? cardW * 0.88 : 0), cy + st * shPx + waveDy, Math.max(3, pSize * ld * 1.6), 2);
          }
        }
        ctx.restore();
        return;
      }

      if (samples && samples.length) {
        var cellW = (cardW / Math.sqrt(samples.length * (cardW / cardH))) + 0.6;
        ctx.save();
        if (pStyle === 'lights' || pStyle === 'sparks' || pStyle === 'plasma-rings' || tStyle === 'light-bloom') {
          ctx.globalCompositeOperation = 'lighter';
        }
        for (var i = 0; i < samples.length; i++) {
          var s = samples[i];
          var ld = computeLocalDiss(s, diss);
          if (ld <= 0.005) {
            ctx.globalAlpha = 1;
            ctx.fillStyle = s.color;
            ctx.fillRect(cx + s.rx * cardW, cy + s.ry * cardH, cellW, cellW);
            continue;
          }
          var drift = ld * ld * spread;
          var ox = s.jx * drift;
          var oy = s.jy * drift;

          if (tStyle === 'zoom-shatter') {
            ox += Math.cos(s.ang) * drift * 1.35;
            oy += Math.sin(s.ang) * drift * 1.35;
          } else if (tStyle === 'directional-sweep') {
            ox += dir * drift * 1.25;
            oy += Math.sin(s.rx * waveFreq * 4 + phaseTime) * drift * 0.35;
          } else if (tStyle === 'glitch-slice') {
            ox = Math.sin(Math.floor(s.ry * 16) * 9.7 + phaseTime * 5) * drift * 1.4;
            oy = s.jy * drift * 0.15;
          } else if (tStyle === 'spiral-reassemble' || pStyle === 'vortex') {
            var spin = s.ang + ld * 3.4 + phaseTime * 0.8;
            var rOut = s.rad * cardW * 0.5 + drift * 0.9;
            ox = (Math.cos(spin) * rOut) - (s.rx - 0.5) * cardW;
            oy = (Math.sin(spin) * rOut) - (s.ry - 0.5) * cardH;
          } else if (pStyle === 'waves') {
            ox += Math.sin(s.ry * waveFreq * Math.PI * 2 + phaseTime * 3) * drift * 0.9;
            oy += Math.cos(s.rx * waveFreq * Math.PI * 2 + phaseTime * 2) * drift * 0.35;
          }

          var px = cx + s.rx * cardW + ox;
          var py = cy + s.ry * cardH + oy;
          var alpha = Math.max(0, 1 - ld * 1.06);
          var sz = Math.max(2.2, Math.min(pSize * 1.3, cellW) * (1 - ld * 0.35));
          ctx.globalAlpha = alpha;

          if (pStyle === 'lights' || tStyle === 'light-bloom') {
            var rad = sz * (0.85 + ld * (0.7 + glowStrength * 1.15));
            var orbCol = i % 5 === 0 ? accentHex : (i % 7 === 0 ? secondaryHex : s.color);
            ctx.fillStyle = orbCol;
            ctx.globalAlpha = alpha * Math.min(0.45, 0.16 + glowStrength * 0.24);
            ctx.beginPath();
            ctx.arc(px, py, rad * 1.65, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.globalAlpha = alpha * 0.92;
            ctx.beginPath();
            ctx.arc(px, py, Math.max(1.2, rad * 0.45), 0, Math.PI * 2);
            ctx.fill();
          } else if (pStyle === 'sparks') {
            ctx.strokeStyle = i % 3 === 0 ? accentHex : (i % 4 === 0 ? secondaryHex : s.color);
            ctx.lineWidth = Math.max(1.2, sz * 0.38);
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px - ox * 0.22, py - oy * 0.22);
            ctx.stroke();
          } else if (pStyle === 'shards') {
            ctx.fillStyle = s.color;
            ctx.beginPath();
            var rot = s.ang + ld * 4;
            ctx.moveTo(px + Math.cos(rot) * sz * 1.2, py + Math.sin(rot) * sz * 1.2);
            ctx.lineTo(px + Math.cos(rot + 2.1) * sz, py + Math.sin(rot + 2.1) * sz);
            ctx.lineTo(px + Math.cos(rot + 4.2) * sz * 0.8, py + Math.sin(rot + 4.2) * sz * 0.8);
            ctx.closePath();
            ctx.fill();
          } else if (pStyle === 'plasma-rings') {
            ctx.strokeStyle = i % 2 === 0 ? accentHex : s.color;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(px, py, Math.max(2, sz * (0.6 + ld * 1.6)), 0, Math.PI * 2);
            ctx.stroke();
          } else if (pStyle === 'pixels') {
            var qx = Math.round(px / pSize) * pSize;
            var qy = Math.round(py / pSize) * pSize;
            ctx.fillStyle = s.color;
            ctx.fillRect(qx, qy, sz, sz);
          } else {
            // dust / vortex
            ctx.fillStyle = s.color;
            ctx.beginPath();
            ctx.arc(px, py, sz * 0.55, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      } else {
        var cols = Math.max(8, Math.round(cardW / (pSize * 2)));
        var rows = Math.max(8, Math.round(cardH / (pSize * 2)));
        var cw = cardW / cols, ch = cardH / rows;
        ctx.fillStyle = accentHex;
        for (var ryI = 0; ryI < rows; ryI++) {
          for (var rxI = 0; rxI < cols; rxI++) {
            var jx = Math.sin(rxI * 9.1 + ryI * 3.7 + rec.seed);
            var jy = Math.cos(rxI * 4.3 + ryI * 7.9 + rec.seed);
            ctx.globalAlpha = Math.max(0, (1 - diss) * 0.72);
            ctx.fillRect(cx + rxI * cw + jx * diss * spread, cy + ryI * ch + jy * diss * spread, cw * 0.78, ch * 0.78);
          }
        }
        ctx.globalAlpha = 1;
      }
    }

    function drawGallery(){
      ctx.clearRect(0, 0, w, h);
      var edgePx = w * edgePct;
      var cy = Math.round((h - cardH) * 0.44);
      var copies = Math.max(1, Math.ceil((w + totalW) / Math.max(1, totalW)) + 1);

      for (var c = -1; c < copies; c++) {
        for (var i = 0; i < loadedCards.length; i++) {
          var rec = loadedCards[i];
          var x = ((i * stride + offset) % totalW + totalW) % totalW + c * totalW - stride;
          if (x + cardW < -spread || x > w + spread) continue;

          var center = x + cardW * 0.5;
          var diss = 0;
          if (mode === 'click-shatter') {
            diss = shatterIdx === i ? shatterProg : 0;
          } else {
            if (center < edgePx) diss = Math.min(1, Math.max(0, (edgePx - center) / Math.max(1, edgePx)));
            else if (center > w - edgePx) diss = Math.min(1, Math.max(0, (center - (w - edgePx)) / Math.max(1, edgePx)));
          }

          if (diss > 0.06) {
            drawCardParticles(rec, x, cy, diss);
          } else {
            ctx.save();
            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(x, cy, cardW, cardH, 12) : ctx.rect(x, cy, cardW, cardH);
            ctx.clip();
            if (rec.ready && rec.img) {
              ctx.drawImage(rec.img, x, cy, cardW, cardH);
            } else {
              var g = ctx.createLinearGradient(x, cy, x + cardW, cy + cardH);
              g.addColorStop(0, '#1e293b');
              g.addColorStop(1, accentHex);
              ctx.fillStyle = g;
              ctx.fillRect(x, cy, cardW, cardH);
            }
            ctx.restore();
            ctx.strokeStyle = 'rgba(255,255,255,0.16)';
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 0.5, cy + 0.5, cardW - 1, cardH - 1);
          }

          if (gcfg.showCaptions && diss < 0.65) {
            ctx.globalAlpha = Math.max(0, 1 - diss * 1.5);
            ctx.fillStyle = '#f8fafc';
            ctx.font = '600 13px system-ui,-apple-system,sans-serif';
            ctx.fillText(String(rec.item.title || '').slice(0, 28), x + 4, cy + cardH + 20);
            ctx.globalAlpha = 1;
          }
        }
      }
    }

    function step(now){
      if (!visible || document.hidden) { animId = 0; return; }
      if (now - lastTs >= 32) {
        lastTs = now;
        phaseTime += 0.032 * speed;
        if (!paused && !(hovered && gcfg.pauseOnHover) && !reduce) {
          if (mode === 'click-shatter') {
            if (shatterIdx >= 0) {
              shatterProg += 0.045 * speed;
              if (shatterProg >= 1.15) { shatterIdx = -1; shatterProg = 0; }
            }
          } else {
            offset = (offset + dir * 1.45 * speed + totalW) % totalW;
          }
          drawGallery();
        }
      }
      animId = raf(step);
    }

    resize();
    block.classList.add('is-canvas-ready');
    drawGallery();

    window.addEventListener('resize', function(){ resize(); drawGallery(); }, { passive: true });
    block.addEventListener('pointerenter', function(){ hovered = true; }, { passive: true });
    block.addEventListener('pointerleave', function(){ hovered = false; }, { passive: true });
    canvas.addEventListener('click', function(){
      if (mode === 'click-shatter') {
        shatterIdx = (shatterIdx + 1) % loadedCards.length;
        shatterProg = 0.05;
        drawGallery();
      } else {
        offset = (offset - stride + totalW) % totalW;
        drawGallery();
      }
    });

    each(block.querySelectorAll('[data-dg-action]'), function(btn){
      btn.addEventListener('click', function(){
        var act = btn.getAttribute('data-dg-action');
        if (act === 'prev') {
          offset = (offset + stride + totalW) % totalW;
          drawGallery();
        } else if (act === 'next') {
          offset = (offset - stride + totalW) % totalW;
          drawGallery();
        } else if (act === 'toggle') {
          paused = !paused;
          btn.textContent = paused ? 'Resume' : 'Pause';
          if (!paused && !animId && visible) animId = raf(step);
        }
      });
    });

    if ('IntersectionObserver' in window) {
      var dgIo = new IntersectionObserver(function(entries){
        visible = Boolean(entries[0] && entries[0].isIntersecting);
        if (visible && !animId && !reduce) animId = raf(step);
      }, { threshold: 0.02 });
      dgIo.observe(block);
    }
    if (!reduce) animId = raf(step);
  });`);
  }

  // 3D Pin Interactive Pointer Tilt & Touch Toggle
  if (manifest.hasPin3d) {
    chunks.push(`
  each(document.querySelectorAll('[data-vsl-pin3d="true"]'), function(wrap){
    var container = wrap.querySelector('.vsl-pin3d-container');
    var card = wrap.querySelector('.vsl-pin3d-card');
    if (!container || !card) return;
    var baseTilt = parseFloat(wrap.getAttribute('data-vsl-pin-tilt') || '40') || 40;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    container.addEventListener('pointermove', function(e){
      var rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var rx = ((e.clientX - rect.left) / rect.width - 0.5) * 16;
      var ry = ((e.clientY - rect.top) / rect.height - 0.5) * 10;
      card.style.transform = 'rotateX(' + Math.max(12, Math.min(60, baseTilt - ry)).toFixed(1) + 'deg) rotateY(' + rx.toFixed(1) + 'deg) scale(.88)';
    }, { passive: true });
    container.addEventListener('pointerleave', function(){
      card.style.transform = '';
    }, { passive: true });
  });`);
  }

  if (manifest.hasEmbeds) {
    chunks.push(`
  // Social Embed Auto-Resize (X/Twitter, Bluesky, Mastodon) + Bluesky Handle Resolution
  (function(){
    var frames = document.querySelectorAll('[data-vsl-social-frame] iframe');
    if (frames.length > 0 || document.querySelectorAll('[data-vsl-bsky-handle]').length > 0) {
      window.addEventListener('message', function(ev) {
        if (!ev || !ev.origin || !ev.origin.startsWith('https://')) return;
        var data = ev.data;
        if (typeof data === 'string') {
          try { data = JSON.parse(data); } catch (_e) { return; }
        }
        if (!data || typeof data !== 'object') return;
        var nextH = 0;
        if (data['twttr.embed'] && data['twttr.embed'].method === 'twttr.private.resize' && Array.isArray(data['twttr.embed'].params)) {
          var p0 = data['twttr.embed'].params[0];
          if (p0 && typeof p0.height === 'number') nextH = p0.height;
        } else if (data.type === 'setHeight' && typeof data.height === 'number') {
          nextH = data.height;
        } else if (typeof data.height === 'number' && ev.origin === 'https://embed.bsky.app') {
          nextH = data.height;
        }
        if (!nextH || !isFinite(nextH)) return;
        var clamped = Math.max(220, Math.min(1400, Math.ceil(nextH) + 8));
        each(document.querySelectorAll('[data-vsl-social-frame] iframe'), function(fr){
          if (fr.contentWindow === ev.source && fr.parentElement) {
            fr.parentElement.style.height = clamped + 'px';
          }
        });
      });
    }
    each(document.querySelectorAll('[data-vsl-bsky-handle][data-vsl-bsky-rkey]'), function(fig){
      var handle = (fig.getAttribute('data-vsl-bsky-handle') || '').trim();
      var rkey = (fig.getAttribute('data-vsl-bsky-rkey') || '').trim();
      var hPx = parseInt(fig.getAttribute('data-vsl-bsky-height') || '460', 10) || 460;
      var title = fig.getAttribute('data-vsl-bsky-title') || 'Bluesky Post';
      if (!handle || !rkey || !/^[a-z0-9][a-z0-9.-]{1,250}$/i.test(handle) || !/^[a-zA-Z0-9_-]{4,64}$/.test(rkey)) return;
      if (typeof fetch !== 'function') return;
      fetch('https://public.api.bsky.app/xrpc/com.atproto.identity.resolveHandle?handle=' + encodeURIComponent(handle))
        .then(function(r){ return r.ok ? r.json() : null; })
        .then(function(json){
          var did = json && typeof json.did === 'string' ? json.did : '';
          if (!/^did:[a-z0-9]+:[a-zA-Z0-9._:%-]+$/.test(did)) return;
          var wrap = document.createElement('div');
          wrap.className = 'vsl-embed-frame is-post is-platform-bluesky';
          wrap.setAttribute('data-vsl-social-frame', 'bluesky');
          wrap.style.height = Math.max(260, Math.min(900, hPx)) + 'px';
          wrap.style.paddingBottom = '0';
          var iframe = document.createElement('iframe');
          iframe.src = 'https://embed.bsky.app/embed/' + encodeURIComponent(did) + '/app.bsky.feed.post/' + encodeURIComponent(rkey);
          iframe.title = title;
          iframe.loading = 'lazy';
          iframe.referrerPolicy = 'strict-origin-when-cross-origin';
          iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox');
          wrap.appendChild(iframe);
          var card = fig.querySelector('.vsl-social-card');
          if (card) fig.replaceChild(wrap, card);
        })
        .catch(function(){});
    });
  })();`);
  }

  return chunks.join('\n');
}

export function buildClientPdfInvoiceHelperJs(): string {
  return `
  function vslDownloadInvoicePdf(ord, siteName){
    function ascii(s){
      return String(s || '').replace(/[^\\x20-\\x7E]/g, ' ').replace(/\\\\/g, '\\\\\\\\').replace(/\\(/g, '\\\\(').replace(/\\)/g, '\\\\)');
    }
    var cur = ord.currency || 'USD';
    var sym = cur === 'EUR' ? 'EUR ' : cur === 'GBP' ? 'GBP ' : '$';
    function money(v){ return sym + Number(v || 0).toFixed(2); }
    var lines = [];
    function txt(x, y, size, str, bold){
      lines.push('BT ' + (bold ? '/F2' : '/F1') + ' ' + size + ' Tf ' + x + ' ' + y + ' Td (' + ascii(str) + ') Tj ET');
    }
    lines.push('0.06 0.09 0.16 rg 0 742 612 50 re f');
    lines.push('1 1 1 rg');
    txt(44, 764, 16, (siteName || 'Verselio Store') + ' - INVOICE', true);
    lines.push('0.1 0.14 0.22 rg');
    txt(44, 712, 11, 'Invoice #: ' + (ord.invoiceNumber || ('INV-' + ord.id)), true);
    txt(44, 696, 10, 'Order ID: ' + ord.id + '   |   Ref: ' + (ord.paymentReference || ord.id), false);
    txt(44, 680, 10, 'Date: ' + (ord.createdAt ? String(ord.createdAt).slice(0, 10) : new Date().toISOString().slice(0, 10)) + '   |   Status: ' + String(ord.status || 'PAID').toUpperCase(), false);
    txt(44, 650, 11, 'Bill To:', true);
    var cy = 634;
    txt(44, cy, 10, ord.customerName || 'Customer', false); cy -= 14;
    if (ord.customerCompany) { txt(44, cy, 10, ord.customerCompany + (ord.customerVat ? ' (VAT: ' + ord.customerVat + ')' : ''), false); cy -= 14; }
    txt(44, cy, 10, ord.customerEmail || '', false); cy -= 14;
    if (ord.customerPhone) { txt(44, cy, 10, 'Phone: ' + ord.customerPhone, false); cy -= 14; }
    if (ord.shippingAddress) { txt(44, cy, 10, ord.shippingAddress.slice(0, 88), false); cy -= 14; }
    var y = Math.min(548, cy - 16);
    lines.push('0.94 0.96 0.98 rg 44 ' + (y - 4) + ' 524 20 re f 0.1 0.14 0.22 rg');
    txt(50, y + 2, 10, 'Item', true);
    txt(370, y + 2, 10, 'Qty', true);
    txt(420, y + 2, 10, 'Unit', true);
    txt(495, y + 2, 10, 'Total', true);
    y -= 24;
    (ord.items || []).forEach(function(it){
      var label = String(it.title || 'Item') + (it.size || it.option ? ' (' + [it.size, it.option].filter(Boolean).join('/') + ')' : '');
      txt(50, y, 9.5, label.slice(0, 56), false);
      txt(374, y, 9.5, String(it.quantity || 1), false);
      txt(420, y, 9.5, money(it.unitPrice || 0), false);
      txt(495, y, 9.5, money((it.unitPrice || 0) * (it.quantity || 1)), false);
      y -= 18;
    });
    y -= 14;
    txt(380, y, 10, 'Subtotal: ' + money(ord.subtotal || 0), false); y -= 16;
    if (Number(ord.discount || 0) > 0) { txt(380, y, 10, 'Discount: -' + money(ord.discount), false); y -= 16; }
    txt(380, y, 12, 'TOTAL PAID: ' + money(ord.total || 0), true);
    txt(44, 52, 9, 'Thank you for your business. Generated locally by ' + (siteName || 'Verselio Store') + '.', false);

    var stream = lines.join('\\n');
    var objs = [
      '1 0 obj\\n<< /Type /Catalog /Pages 2 0 R >>\\nendobj\\n',
      '2 0 obj\\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\\nendobj\\n',
      '3 0 obj\\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\\nendobj\\n',
      '4 0 obj\\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\\nendobj\\n',
      '5 0 obj\\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\\nendobj\\n',
      '6 0 obj\\n<< /Length ' + stream.length + ' >>\\nstream\\n' + stream + '\\nendstream\\nendobj\\n'
    ];
    var pdf = '%PDF-1.4\\n';
    var offsets = [0];
    objs.forEach(function(o){ offsets.push(pdf.length); pdf += o; });
    var xrefPos = pdf.length;
    pdf += 'xref\\n0 ' + (objs.length + 1) + '\\n0000000000 65535 f \\n';
    for (var i = 1; i < offsets.length; i++) {
      pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \\n';
    }
    pdf += 'trailer\\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\\nstartxref\\n' + xrefPos + '\\n%%EOF';
    var blob = new Blob([pdf], { type: 'application/pdf' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = (ord.invoiceNumber || ('invoice-' + ord.id)) + '.pdf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function(){ URL.revokeObjectURL(url); }, 1200);
  }`;
}
