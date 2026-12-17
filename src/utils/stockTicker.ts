import type {
  StockTickerAssetClass,
  StockTickerAssetItem,
  StockTickerConfig,
  StockTickerThemeId,
} from '../types/cms';
import { sanitizeCssColor } from './security';

export interface StockTickerThemeMeta {
  id: StockTickerThemeId;
  name: string;
  summary: string;
  surface: 'dark' | 'light' | 'glass';
  accentDefault: string;
  previewBg: string;
  previewInk: string;
}

export const STOCK_TICKER_THEMES: StockTickerThemeMeta[] = [
  {
    id: 'wall-street-led',
    name: 'Wall St LED Tape',
    summary: 'High-contrast exchange marquee with crisp monospace ticks and subtle neon dividers.',
    surface: 'dark',
    accentDefault: '#22c55e',
    previewBg: '#060a12',
    previewInk: '#f8fafc',
  },
  {
    id: 'bloomberg-amber',
    name: 'Terminal Amber',
    summary: 'Institutional desk ribbon with obsidian slate plate and warm amber telemetry.',
    surface: 'dark',
    accentDefault: '#f59e0b',
    previewBg: '#0b0f17',
    previewInk: '#fef3c7',
  },
  {
    id: 'swiss-editorial',
    name: 'Swiss Editorial',
    summary: 'Pure white horizontal rule with razor-clean architectural typography.',
    surface: 'light',
    accentDefault: '#0f172a',
    previewBg: '#ffffff',
    previewInk: '#0f172a',
  },
  {
    id: 'glass-ribbon',
    name: 'Frosted Glass Ribbon',
    summary: 'Translucent backdrop-blurred strip with soft luminous border highlights.',
    surface: 'glass',
    accentDefault: '#2563eb',
    previewBg: 'rgba(255,255,255,0.82)',
    previewInk: '#0f172a',
  },
  {
    id: 'minimal-slate',
    name: 'Minimal Slate',
    summary: 'Refined cool-gray SaaS ticker bar designed for modern finance blogs and reports.',
    surface: 'light',
    accentDefault: '#334155',
    previewBg: '#f1f5f9',
    previewInk: '#0f172a',
  },
  {
    id: 'emerald-desk',
    name: 'Emerald Trading Desk',
    summary: 'Deep forest trading floor aesthetic with high-legibility emerald accents.',
    surface: 'dark',
    accentDefault: '#10b981',
    previewBg: '#052019',
    previewInk: '#ecfdf5',
  },
  {
    id: 'obsidian-neon',
    name: 'Obsidian Cyan',
    summary: 'Jet-black ticker ribbon accented by crisp electric cyan hairline rules.',
    surface: 'dark',
    accentDefault: '#06b6d4',
    previewBg: '#040711',
    previewInk: '#e0f2fe',
  },
  {
    id: 'broadsheet-ink',
    name: 'Financial Broadsheet',
    summary: 'Classic newspaper double-rule ribbon printed on warm archival newsprint.',
    surface: 'light',
    accentDefault: '#b45309',
    previewBg: '#fcf9f2',
    previewInk: '#1c1917',
  },
  {
    id: 'cobalt-pulse',
    name: 'Cobalt Fintech',
    summary: 'Saturated cobalt blue broadcast ribbon with sharp white tabular quotes.',
    surface: 'dark',
    accentDefault: '#38bdf8',
    previewBg: '#0f2557',
    previewInk: '#f8fafc',
  },
  {
    id: 'warm-monograph',
    name: 'Warm Monograph',
    summary: 'Editorial studio parchment strip with espresso ink and terracotta highlights.',
    surface: 'light',
    accentDefault: '#9a3412',
    previewBg: '#f6f1ea',
    previewInk: '#292524',
  },
  {
    id: 'tokyo-exchange',
    name: 'Tokyo Exchange',
    summary: 'Sleek midnight indigo Tokyo trading tape with magenta-crimson directional ticks.',
    surface: 'dark',
    accentDefault: '#f43f5e',
    previewBg: '#090b1a',
    previewInk: '#f8fafc',
  },
  {
    id: 'zurich-private',
    name: 'Zurich Private Bank',
    summary: 'Refined alabaster Swiss wealth strip with deep pine numerals and crisp gold hairline.',
    surface: 'light',
    accentDefault: '#0f766e',
    previewBg: '#fafaf7',
    previewInk: '#14241e',
  },
  {
    id: 'london-ftse',
    name: 'London FTSE Tape',
    summary: 'British financial salmon-ivory ledger strip inspired by classic City of London broadsheets.',
    surface: 'light',
    accentDefault: '#9f1239',
    previewBg: '#fff1e5',
    previewInk: '#1c1917',
  },
  {
    id: 'carbon-stripe',
    name: 'Carbon Stripe',
    summary: 'Matte brushed-carbon marquee with stealth graphite separators and silver telemetry.',
    surface: 'dark',
    accentDefault: '#94a3b8',
    previewBg: '#111317',
    previewInk: '#e2e8f0',
  },
  {
    id: 'emerald-tape',
    name: 'Emerald Velocity',
    summary: 'Luminous dark jade ribbon with crisp mint quotes for quant and fintech headers.',
    surface: 'dark',
    accentDefault: '#34d399',
    previewBg: '#042f2e',
    previewInk: '#ecfdf5',
  },
  {
    id: 'amber-matrix',
    name: 'Amber Matrix',
    summary: 'Retro-modern amber phosphor terminal strip with stark charcoal backdrop.',
    surface: 'dark',
    accentDefault: '#fbbf24',
    previewBg: '#120e07',
    previewInk: '#fde68a',
  },
  {
    id: 'frost-minimal',
    name: 'Frost Minimal',
    summary: 'Ultra-light arctic ice glass ticker strip with subtle blue-grey dividers.',
    surface: 'glass',
    accentDefault: '#0284c7',
    previewBg: 'rgba(240,249,255,0.88)',
    previewInk: '#0c4a6e',
  },
  {
    id: 'midnight-indigo',
    name: 'Midnight Indigo',
    summary: 'Deep royal-indigo institutional ribbon with periwinkle accents and crisp white figures.',
    surface: 'dark',
    accentDefault: '#818cf8',
    previewBg: '#111638',
    previewInk: '#eef2ff',
  },
  {
    id: 'copper-desk',
    name: 'Copper Desk',
    summary: 'Warm smoked-espresso trading bar with brushed bronze separators and ivory pricing.',
    surface: 'dark',
    accentDefault: '#d97706',
    previewBg: '#1c1410',
    previewInk: '#fef3c7',
  },
  {
    id: 'rose-quartz',
    name: 'Rose Quartz Studio',
    summary: 'Contemporary blush-stone ticker ribbon tailored for luxury retail and lifestyle brands.',
    surface: 'light',
    accentDefault: '#be185d',
    previewBg: '#fdf2f8',
    previewInk: '#3f1d2e',
  },
];

export const STOCK_TICKER_CATALOG: StockTickerAssetItem[] = [
  // US Tech & Mega-Cap Equities
  { id: 'stk-aapl', symbol: 'AAPL', name: 'Apple Inc.', exchange: 'NASDAQ', assetClass: 'equity', price: 238.45, change: 3.12, changePct: 1.33, currency: 'USD' },
  { id: 'stk-nvda', symbol: 'NVDA', name: 'NVIDIA Corp.', exchange: 'NASDAQ', assetClass: 'equity', price: 141.8, change: 4.86, changePct: 3.55, currency: 'USD' },
  { id: 'stk-msft', symbol: 'MSFT', name: 'Microsoft Corp.', exchange: 'NASDAQ', assetClass: 'equity', price: 446.2, change: 2.95, changePct: 0.67, currency: 'USD' },
  { id: 'stk-amzn', symbol: 'AMZN', name: 'Amazon.com Inc.', exchange: 'NASDAQ', assetClass: 'equity', price: 224.6, change: -1.42, changePct: -0.63, currency: 'USD' },
  { id: 'stk-googl', symbol: 'GOOGL', name: 'Alphabet Inc.', exchange: 'NASDAQ', assetClass: 'equity', price: 192.35, change: 2.41, changePct: 1.27, currency: 'USD' },
  { id: 'stk-meta', symbol: 'META', name: 'Meta Platforms', exchange: 'NASDAQ', assetClass: 'equity', price: 618.9, change: 8.34, changePct: 1.37, currency: 'USD' },
  { id: 'stk-tsla', symbol: 'TSLA', name: 'Tesla Inc.', exchange: 'NASDAQ', assetClass: 'equity', price: 348.1, change: -6.25, changePct: -1.76, currency: 'USD' },
  { id: 'stk-jpm', symbol: 'JPM', name: 'JPMorgan Chase', exchange: 'NYSE', assetClass: 'equity', price: 268.4, change: 4.54, changePct: 1.72, currency: 'USD' },
  { id: 'stk-shop', symbol: 'SHOP', name: 'Shopify Inc.', exchange: 'NYSE', assetClass: 'equity', price: 112.75, change: 3.18, changePct: 2.9, currency: 'USD' },
  // Global Equities
  { id: 'stk-mc', symbol: 'MC.PA', name: 'LVMH Moet Hennessy', exchange: 'EPA', assetClass: 'equity', price: 684.5, change: 7.2, changePct: 1.06, currency: 'EUR' },
  { id: 'stk-asml', symbol: 'ASML', name: 'ASML Holding NV', exchange: 'AMS', assetClass: 'equity', price: 742.3, change: 11.4, changePct: 1.56, currency: 'EUR' },
  { id: 'stk-sap', symbol: 'SAP', name: 'SAP SE', exchange: 'XETRA', assetClass: 'equity', price: 254.9, change: 2.85, changePct: 1.13, currency: 'EUR' },
  { id: 'stk-nesn', symbol: 'NESN.SW', name: 'Nestle SA', exchange: 'SIX', assetClass: 'equity', price: 82.64, change: -0.46, changePct: -0.55, currency: 'CHF' },
  { id: 'stk-tm', symbol: 'TM', name: 'Toyota Motor Corp.', exchange: 'NYSE', assetClass: 'equity', price: 186.4, change: 1.92, changePct: 1.04, currency: 'USD' },
  // Indices & ETFs
  { id: 'stk-spy', symbol: 'SPY', name: 'SPDR S&P 500 ETF', exchange: 'ARCA', assetClass: 'etf', price: 604.25, change: 3.45, changePct: 0.57, currency: 'USD' },
  { id: 'stk-qqq', symbol: 'QQQ', name: 'Invesco QQQ Trust', exchange: 'NASDAQ', assetClass: 'etf', price: 526.8, change: 5.12, changePct: 0.98, currency: 'USD' },
  { id: 'stk-vti', symbol: 'VTI', name: 'Vanguard Total Stock', exchange: 'ARCA', assetClass: 'etf', price: 298.6, change: 1.88, changePct: 0.63, currency: 'USD' },
  { id: 'stk-dax', symbol: 'DAX', name: 'DAX Performance', exchange: 'INDEX', assetClass: 'index', price: 20412.5, change: 118.4, changePct: 0.58, currency: 'EUR' },
  { id: 'stk-cac', symbol: 'CAC40', name: 'CAC 40 Paris', exchange: 'INDEX', assetClass: 'index', price: 7486.2, change: -24.1, changePct: -0.32, currency: 'EUR' },
  { id: 'stk-n225', symbol: 'N225', name: 'Nikkei 225 Tokyo', exchange: 'INDEX', assetClass: 'index', price: 39480.0, change: 312.5, changePct: 0.8, currency: 'JPY' },
  // Commodities & Crypto
  { id: 'stk-xau', symbol: 'XAU/USD', name: 'Gold Spot', exchange: 'CMX', assetClass: 'commodity', price: 2684.4, change: 18.6, changePct: 0.7, currency: 'USD' },
  { id: 'stk-wti', symbol: 'WTI', name: 'Crude Oil WTI', exchange: 'NYMEX', assetClass: 'commodity', price: 70.85, change: -0.94, changePct: -1.31, currency: 'USD' },
  { id: 'stk-btc', symbol: 'BTC-USD', name: 'Bitcoin Spot', exchange: 'CRYPTO', assetClass: 'crypto', price: 96420.5, change: 3186.4, changePct: 3.42, currency: 'USD' },
  { id: 'stk-eth', symbol: 'ETH-USD', name: 'Ethereum Spot', exchange: 'CRYPTO', assetClass: 'crypto', price: 3348.2, change: 71.4, changePct: 2.18, currency: 'USD' },
];

export const DEFAULT_STOCK_TICKER_ASSETS: StockTickerAssetItem[] = STOCK_TICKER_CATALOG.filter((a) =>
  ['stk-aapl', 'stk-nvda', 'stk-msft', 'stk-amzn', 'stk-googl', 'stk-tsla', 'stk-spy', 'stk-btc'].includes(a.id)
);

const VALID_THEMES = new Set<StockTickerThemeId>(STOCK_TICKER_THEMES.map((t) => t.id));
const VALID_CLASSES = new Set<StockTickerAssetClass>(['equity', 'etf', 'index', 'commodity', 'crypto']);

export function createDefaultStockTickerConfig(): StockTickerConfig {
  return {
    label: 'MARKETS LIVE',
    theme: 'wall-street-led',
    accentColor: '#22c55e',
    direction: 'left',
    speedSec: 28,
    pauseOnHover: true,
    size: 'normal',
    displayStyle: 'metric-ticker',
    showSparkline: true,
    separatorStyle: 'divider',
    showAssetName: false,
    showExchange: true,
    showDeltaValue: true,
    showLiveDot: true,
    assets: DEFAULT_STOCK_TICKER_ASSETS.map((a) => ({ ...a })),
  };
}

export function normalizeStockTickerConfig(raw?: Partial<StockTickerConfig>): StockTickerConfig {
  const base = createDefaultStockTickerConfig();
  const r = raw || {};
  const assets: StockTickerAssetItem[] =
    Array.isArray(r.assets) && r.assets.length > 0
      ? r.assets.slice(0, 40).map((item, idx) => ({
          id: String(item?.id || `stk-${idx + 1}`).slice(0, 40),
          symbol: String(item?.symbol || 'TICK')
            .toUpperCase()
            .replace(/[^A-Z0-9./=-]/g, '')
            .slice(0, 14) || 'TICK',
          name: String(item?.name || 'Asset').trim().slice(0, 60),
          exchange: String(item?.exchange || 'NYSE')
            .toUpperCase()
            .replace(/[^A-Z0-9-]/g, '')
            .slice(0, 12) || 'NYSE',
          assetClass: VALID_CLASSES.has(item?.assetClass as StockTickerAssetClass)
            ? (item.assetClass as StockTickerAssetClass)
            : 'equity',
          price: Math.max(0, Number.isFinite(Number(item?.price)) ? Number(item.price) : 100),
          change: Number.isFinite(Number(item?.change)) ? Number(item.change) : 0,
          changePct: Number.isFinite(Number(item?.changePct)) ? Number(item.changePct) : 0,
          currency: String(item?.currency || 'USD').toUpperCase().slice(0, 5) || 'USD',
        }))
      : base.assets;

  const theme: StockTickerThemeId = VALID_THEMES.has(r.theme as StockTickerThemeId)
    ? (r.theme as StockTickerThemeId)
    : base.theme;
  const themeMeta = STOCK_TICKER_THEMES.find((t) => t.id === theme) || STOCK_TICKER_THEMES[0];

  return {
    label: typeof r.label === 'string' ? r.label.slice(0, 42) : base.label,
    theme,
    accentColor: sanitizeCssColor(r.accentColor || themeMeta.accentDefault, themeMeta.accentDefault),
    direction: r.direction === 'right' ? 'right' : 'left',
    speedSec: Math.max(10, Math.min(90, Math.round(Number(r.speedSec) || base.speedSec))),
    pauseOnHover: r.pauseOnHover !== false,
    size: r.size === 'compact' || r.size === 'large' ? r.size : 'normal',
    displayStyle: r.displayStyle === 'stock-tape' ? 'stock-tape' : 'metric-ticker',
    showSparkline: r.showSparkline !== false,
    separatorStyle:
      r.separatorStyle === 'dot' || r.separatorStyle === 'pill' || r.separatorStyle === 'none'
        ? r.separatorStyle
        : 'divider',
    showAssetName: Boolean(r.showAssetName),
    showExchange: r.showExchange !== false,
    showDeltaValue: r.showDeltaValue !== false,
    showLiveDot: r.showLiveDot !== false,
    assets,
  };
}

export function formatStockTickerPrice(price: number, currency = 'USD'): string {
  const n = Number(price) || 0;
  const sym = currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : currency === 'JPY' ? '¥' : currency === 'CHF' ? 'CHF ' : '$';
  if (n >= 1000) {
    return `${sym}${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `${sym}${n.toFixed(n < 2 ? 4 : 2)}`;
}

/** Deterministic compact SVG sparkline for the Metric Ticker display style */
export function buildStockSparklineSvg(symbol: string, changePct: number): string {
  const seed = Array.from(symbol || 'STK').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17);
  const up = changePct >= 0;
  const color = up ? '#10b981' : '#f43f5e';
  const pts: string[] = [];
  const count = 8;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const wave = Math.sin(seed * 0.13 + i * 1.15) * 4.2;
    const trend = up ? (1 - t) * 11 : t * 11;
    const y = Math.max(2, Math.min(18, 4 + trend + wave));
    const x = (t * 44).toFixed(1);
    pts.push(`${x},${y.toFixed(1)}`);
  }
  return `<svg width="44" height="20" viewBox="0 0 44 20" fill="none" aria-hidden="true" style="display:inline-block;vertical-align:middle"><polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

