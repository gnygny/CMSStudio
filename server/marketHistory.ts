import type { AssetHistoryPeriod, AssetTickerCategory } from '../src/types/cms';
import { resolveCatalogCoinGeckoId, resolveYahooFinanceSymbol } from '../src/utils/assetTicker';

export interface MarketHistoryResult {
  ok: true;
  symbol: string;
  period: AssetHistoryPeriod;
  values: number[];
  timestamps: number[];
  latestPrice: number;
  change24hPct?: number;
  source: string;
  fetchedAt: string;
}

const VALID_PERIODS = new Set<AssetHistoryPeriod>(['24H', '7D', '1M', '3M', 'YTD', '1Y', 'MAX']);
const VALID_CATEGORIES = new Set<AssetTickerCategory>(['crypto', 'bank-stablecoin', 'bank-equity']);

const CACHE_TTL_MS = 5 * 60 * 1000;
const historyCache = new Map<string, { expiresAt: number; data: MarketHistoryResult }>();

function downsamplePairs(pairs: Array<[number, number]>, maxPoints = 48): Array<[number, number]> {
  if (pairs.length <= maxPoints) return pairs;
  const out: Array<[number, number]> = [];
  const step = (pairs.length - 1) / (maxPoints - 1);
  for (let i = 0; i < maxPoints; i++) {
    const idx = i === maxPoints - 1 ? pairs.length - 1 : Math.round(i * step);
    out.push(pairs[idx]);
  }
  return out;
}

function roundPrice(v: number): number {
  if (!Number.isFinite(v) || v <= 0) return 0;
  if (v >= 100) return Number(v.toFixed(2));
  if (v >= 1) return Number(v.toFixed(4));
  return Number(v.toFixed(6));
}

function computeYtdDays(): number {
  const now = new Date();
  const jan1 = Date.UTC(now.getUTCFullYear(), 0, 1);
  return Math.max(2, Math.ceil((now.getTime() - jan1) / 86400000));
}

async function fetchFromCoinGecko(
  coinId: string,
  period: AssetHistoryPeriod
): Promise<{ pairs: Array<[number, number]>; source: string } | null> {
  if (!/^[a-z0-9-]{1,64}$/.test(coinId)) return null;
  const daysMap: Record<AssetHistoryPeriod, string> = {
    '24H': '1',
    '7D': '7',
    '1M': '30',
    '3M': '90',
    YTD: String(computeYtdDays()),
    '1Y': '365',
    MAX: '365', // Public CoinGecko free tier caps non-Pro market_chart at 365 days reliably
  };
  const days = daysMap[period] || '30';
  const url = `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(coinId)}/market_chart?vs_currency=usd&days=${days}`;
  try {
    const resp = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'VerselioCMS/2.0' },
      signal: AbortSignal.timeout(7000),
    });
    if (!resp.ok) return null;
    const json = (await resp.json()) as { prices?: Array<[number, number]> };
    if (!Array.isArray(json.prices) || json.prices.length < 2) return null;
    const cleaned = json.prices.filter(
      (p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]) && p[1] > 0
    );
    if (cleaned.length < 2) return null;
    return { pairs: downsamplePairs(cleaned, 48), source: 'CoinGecko' };
  } catch {
    return null;
  }
}

async function fetchFromBinance(
  symbol: string,
  period: AssetHistoryPeriod
): Promise<{ pairs: Array<[number, number]>; source: string } | null> {
  const cleanSym = symbol.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!/^[A-Z0-9]{2,12}$/.test(cleanSym) || cleanSym === 'USDT' || cleanSym === 'USD') return null;
  const specMap: Record<AssetHistoryPeriod, { interval: string; limit: number }> = {
    '24H': { interval: '1h', limit: 24 },
    '7D': { interval: '4h', limit: 42 },
    '1M': { interval: '1d', limit: 30 },
    '3M': { interval: '1d', limit: 90 },
    YTD: { interval: '1d', limit: Math.min(365, computeYtdDays()) },
    '1Y': { interval: '1w', limit: 52 },
    MAX: { interval: '1M', limit: 60 },
  };
  const spec = specMap[period] || specMap['1M'];
  const pair = `${cleanSym}USDT`;
  const url = `https://api.binance.com/api/v3/klines?symbol=${encodeURIComponent(pair)}&interval=${spec.interval}&limit=${spec.limit}`;
  try {
    const resp = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(6500),
    });
    if (!resp.ok) return null;
    const rows = (await resp.json()) as Array<unknown[]>;
    if (!Array.isArray(rows) || rows.length < 2) return null;
    const pairs: Array<[number, number]> = [];
    for (const row of rows) {
      const ts = Number(row[0]);
      const close = Number(row[4]);
      if (Number.isFinite(ts) && Number.isFinite(close) && close > 0) {
        pairs.push([ts, close]);
      }
    }
    if (pairs.length < 2) return null;
    return { pairs: downsamplePairs(pairs, 48), source: 'Binance' };
  } catch {
    return null;
  }
}

async function fetchFromYahooFinance(
  yahooSymbol: string,
  period: AssetHistoryPeriod
): Promise<{ pairs: Array<[number, number]>; source: string } | null> {
  if (!/^[A-Z0-9.=^-]{1,20}$/.test(yahooSymbol)) return null;
  const rangeMap: Record<AssetHistoryPeriod, { range: string; interval: string }> = {
    '24H': { range: '1d', interval: '30m' },
    '7D': { range: '5d', interval: '1h' },
    '1M': { range: '1mo', interval: '1d' },
    '3M': { range: '3mo', interval: '1d' },
    YTD: { range: 'ytd', interval: '1d' },
    '1Y': { range: '1y', interval: '1wk' },
    MAX: { range: '5y', interval: '1mo' },
  };
  const cfg = rangeMap[period] || rangeMap['1M'];
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?range=${cfg.range}&interval=${cfg.interval}`;
  try {
    const resp = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0 (compatible; VerselioCMS/2.0)',
      },
      signal: AbortSignal.timeout(7000),
    });
    if (!resp.ok) return null;
    const json = (await resp.json()) as {
      chart?: {
        result?: Array<{
          timestamp?: number[];
          indicators?: { quote?: Array<{ close?: Array<number | null> }> };
        }>;
      };
    };
    const result = json.chart?.result?.[0];
    const tsList = result?.timestamp;
    const closeList = result?.indicators?.quote?.[0]?.close;
    if (!Array.isArray(tsList) || !Array.isArray(closeList)) return null;
    const pairs: Array<[number, number]> = [];
    for (let i = 0; i < Math.min(tsList.length, closeList.length); i++) {
      const ts = Number(tsList[i]) * 1000;
      const cl = closeList[i];
      if (Number.isFinite(ts) && typeof cl === 'number' && Number.isFinite(cl) && cl > 0) {
        pairs.push([ts, cl]);
      }
    }
    if (pairs.length < 2) return null;
    return { pairs: downsamplePairs(pairs, 48), source: 'Yahoo Finance' };
  } catch {
    return null;
  }
}

/**
 * SSRF-safe real historical market data fetcher.
 * Only contacts hardcoded allowlisted public financial market endpoints
 * (CoinGecko, Binance, Yahoo Finance) with strict symbol/period validation.
 */
export async function fetchRealMarketHistory(params: {
  symbol: string;
  category?: string;
  coingeckoId?: string;
  mic?: string;
  period?: string;
}): Promise<MarketHistoryResult | null> {
  const symbol = String(params.symbol || '').trim().toUpperCase().replace(/[^A-Z0-9.-]/g, '').slice(0, 16);
  if (!symbol || !/^[A-Z0-9.-]{1,16}$/.test(symbol)) return null;

  const category: AssetTickerCategory = VALID_CATEGORIES.has(params.category as AssetTickerCategory)
    ? (params.category as AssetTickerCategory)
    : 'crypto';

  const period: AssetHistoryPeriod = VALID_PERIODS.has(params.period as AssetHistoryPeriod)
    ? (params.period as AssetHistoryPeriod)
    : '1M';

  const rawCgId = String(params.coingeckoId || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 64);
  const mic = String(params.mic || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const resolvedCgId =
    category === 'bank-equity'
      ? ''
      : rawCgId || resolveCatalogCoinGeckoId(symbol) || '';

  const cacheKey = `${category}:${symbol}:${resolvedCgId}:${mic}:${period}`;
  const cached = historyCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  let fetched: { pairs: Array<[number, number]>; source: string } | null = null;
  const yahooSym = resolveYahooFinanceSymbol({ symbol, mic, category });

  if (category === 'bank-equity') {
    fetched = await fetchFromYahooFinance(yahooSym, period);
  } else if (category === 'crypto') {
    // Try Binance first for major coins (very fast & generous rate limits), then CoinGecko, then Yahoo Finance
    if (period !== 'MAX' || symbol === 'BTC' || symbol === 'ETH' || symbol === 'SOL' || symbol === 'XRP') {
      fetched = await fetchFromBinance(symbol, period);
    }
    if (!fetched && resolvedCgId) {
      fetched = await fetchFromCoinGecko(resolvedCgId, period);
    }
    if (!fetched && yahooSym) {
      fetched = await fetchFromYahooFinance(yahooSym, period);
    }
  } else {
    // bank-stablecoin: CoinGecko first, then Yahoo Finance
    if (resolvedCgId) {
      fetched = await fetchFromCoinGecko(resolvedCgId, period);
    }
    if (!fetched && yahooSym) {
      fetched = await fetchFromYahooFinance(yahooSym, period);
    }
  }

  if (!fetched || fetched.pairs.length < 2) return null;

  const timestamps = fetched.pairs.map((p) => Math.round(p[0]));
  const values = fetched.pairs.map((p) => roundPrice(p[1]));
  const latestPrice = values[values.length - 1];
  const firstPrice = values[0];
  const changePct =
    period === '24H' && firstPrice > 0
      ? Number((((latestPrice - firstPrice) / firstPrice) * 100).toFixed(2))
      : undefined;

  const result: MarketHistoryResult = {
    ok: true,
    symbol,
    period,
    values,
    timestamps,
    latestPrice,
    change24hPct: changePct,
    source: fetched.source,
    fetchedAt: new Date().toISOString(),
  };

  historyCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, data: result });
  return result;
}
