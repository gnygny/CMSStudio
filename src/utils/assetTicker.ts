import type {
  AssetHistoryPeriod,
  AssetTickerAnimation,
  AssetTickerCategory,
  AssetTickerConfig,
  AssetTickerDesignId,
  AssetTickerItem,
} from '../types/cms';
import { escapeHtml, sanitizeCssColor } from './security';

export const ASSET_HISTORY_PERIODS: AssetHistoryPeriod[] = ['24H', '7D', '1M', '3M', 'YTD', '1Y', 'MAX'];
const VALID_PERIODS = new Set<AssetHistoryPeriod>(ASSET_HISTORY_PERIODS);

export interface AssetTickerDesignMeta {
  id: AssetTickerDesignId;
  name: string;
  summary: string;
  theme: 'dark' | 'light' | 'glass';
  accentDefault: string;
}

export const ASSET_TICKER_DESIGNS: AssetTickerDesignMeta[] = [
  {
    id: 'bloomberg-terminal',
    name: 'Terminal Amber',
    summary: 'High-contrast institutional market desk with monospace telemetry and amber dividers.',
    theme: 'dark',
    accentDefault: '#f59e0b',
  },
  {
    id: 'swiss-private-bank',
    name: 'Swiss Private Bank',
    summary: 'Crisp ivory wealth-management ledger with hairline rules and forest emerald accents.',
    theme: 'light',
    accentDefault: '#0f766e',
  },
  {
    id: 'glass-ribbon',
    name: 'Glass Ribbon',
    summary: 'Translucent frosted glass strip with soft spotlight highlights and clean pill metrics.',
    theme: 'glass',
    accentDefault: '#2563eb',
  },
  {
    id: 'neo-crypto-dark',
    name: 'Obsidian Exchange',
    summary: 'Deep obsidian trading grid with crisp cyan accents and compact sparkline strips.',
    theme: 'dark',
    accentDefault: '#06b6d4',
  },
  {
    id: 'editorial-broadsheet',
    name: 'Financial Broadsheet',
    summary: 'Warm newspaper-style financial print table with serif headers and double rules.',
    theme: 'light',
    accentDefault: '#b45309',
  },
  {
    id: 'minimal-hairline',
    name: 'Minimal Hairline',
    summary: 'Ultra-clean architectural white strip with restrained ink contrast and zero clutter.',
    theme: 'light',
    accentDefault: '#1e293b',
  },
  {
    id: 'metallic-vault',
    name: 'Metallic Vault',
    summary: 'Brushed gunmetal & platinum banking cards built for institutional asset briefs.',
    theme: 'dark',
    accentDefault: '#94a3b8',
  },
  {
    id: 'ticker-tape-led',
    name: 'Wall St LED Tape',
    summary: 'Continuous stock-exchange ticker ribbon with high-visibility green/red directional ticks.',
    theme: 'dark',
    accentDefault: '#22c55e',
  },
  {
    id: 'bento-market-cards',
    name: 'Bento Market Cards',
    summary: 'Modern interactive card grid inspired by contemporary component explorers.',
    theme: 'light',
    accentDefault: '#4f46e5',
  },
  {
    id: 'aurora-quant-deck',
    name: 'Quant Horizon Deck',
    summary: 'Refined indigo-slate quant dashboard with subtle spotlight border and ATH drawdown bars.',
    theme: 'dark',
    accentDefault: '#6366f1',
  },
  {
    id: 'carbon-matte',
    name: 'Carbon Matte Desk',
    summary: 'Stealth matte graphite surface with crisp silver hairline dividers and tabular quotes.',
    theme: 'dark',
    accentDefault: '#a1a1aa',
  },
  {
    id: 'ivory-ledger',
    name: 'Ivory Private Ledger',
    summary: 'Warm archival ivory wealth card with forest emerald accents and sharp serif headings.',
    theme: 'light',
    accentDefault: '#047857',
  },
  {
    id: 'emerald-wealth',
    name: 'Emerald Sovereign',
    summary: 'Deep evergreen institutional treasury dashboard with glowing mint performance metrics.',
    theme: 'dark',
    accentDefault: '#10b981',
  },
  {
    id: 'cobalt-desk',
    name: 'Cobalt Treasury Desk',
    summary: 'Rich maritime navy trading panel accented with bright sky-blue telemetry badges.',
    theme: 'dark',
    accentDefault: '#38bdf8',
  },
  {
    id: 'crimson-floor',
    name: 'Crimson Trading Floor',
    summary: 'High-energy dark burgundy exchange grid with sharp crimson borders and bold quotes.',
    theme: 'dark',
    accentDefault: '#f43f5e',
  },
  {
    id: 'nordic-slate',
    name: 'Nordic Slate Studio',
    summary: 'Cool Scandinavian stone-gray palette with restrained slate typography and clean spacing.',
    theme: 'light',
    accentDefault: '#475569',
  },
  {
    id: 'gold-bullion',
    name: 'Bullion Reserve Vault',
    summary: 'Sovereign obsidian vault aesthetic framed in warm 24k gold rules and bullion metrics.',
    theme: 'dark',
    accentDefault: '#eab308',
  },
  {
    id: 'tokyo-neon-grid',
    name: 'Tokyo Neon Grid',
    summary: 'Late-night Tokyo FX terminal with midnight indigo canvas and magenta-violet accents.',
    theme: 'dark',
    accentDefault: '#ec4899',
  },
  {
    id: 'parchment-times',
    name: 'Parchment Financial Times',
    summary: 'Classic salmon-parchment financial press layout inspired by City of London editions.',
    theme: 'light',
    accentDefault: '#92400e',
  },
  {
    id: 'frost-glass-dark',
    name: 'Smoked Frosted Glass',
    summary: 'Translucent smoked-obsidian glass deck with luminous cobalt borders and subtle blur.',
    theme: 'dark',
    accentDefault: '#60a5fa',
  },
];

export const ASSET_INSTRUMENT_CATALOG: AssetTickerItem[] = [
  // Crypto Tokens (24/7 Digital Asset Networks — no ISO Bank MIC)
  {
    id: 'ast-btc',
    symbol: 'BTC',
    coingeckoId: 'bitcoin',
    mic: '',
    exchangeLabel: 'Crypto Spot',
    name: 'Bitcoin',
    category: 'crypto',
    issuer: 'Bitcoin Network',
    priceUsd: 96420.5,
    change24hPct: 3.42,
    marketCapUsd: 1910000000000,
    volume24hUsd: 48200000000,
    athUsd: 109114.0,
    circulatingSupply: 19810000,
    supplyUnit: 'BTC',
    marketRegime: 'bull',
    sparkline: [91800, 92600, 93100, 94900, 94200, 95800, 96420],
  },
  {
    id: 'ast-eth',
    symbol: 'ETH',
    coingeckoId: 'ethereum',
    mic: '',
    exchangeLabel: 'Crypto Spot',
    name: 'Ethereum',
    category: 'crypto',
    issuer: 'Ethereum Mainnet',
    priceUsd: 3348.2,
    change24hPct: 2.18,
    marketCapUsd: 403500000000,
    volume24hUsd: 21400000000,
    athUsd: 4878.26,
    circulatingSupply: 120510000,
    supplyUnit: 'ETH',
    marketRegime: 'bull',
    sparkline: [3210, 3240, 3225, 3295, 3310, 3328, 3348],
  },
  {
    id: 'ast-sol',
    symbol: 'SOL',
    coingeckoId: 'solana',
    mic: '',
    exchangeLabel: 'Crypto Spot',
    name: 'Solana',
    category: 'crypto',
    issuer: 'Solana Network',
    priceUsd: 194.65,
    change24hPct: -1.48,
    marketCapUsd: 94800000000,
    volume24hUsd: 6420000000,
    athUsd: 294.33,
    circulatingSupply: 487000000,
    supplyUnit: 'SOL',
    marketRegime: 'bear',
    sparkline: [201, 199, 198.4, 197.2, 195.8, 196.1, 194.65],
  },
  {
    id: 'ast-xrp',
    symbol: 'XRP',
    coingeckoId: 'ripple',
    mic: '',
    exchangeLabel: 'Crypto Spot',
    name: 'XRP Ledger',
    category: 'crypto',
    issuer: 'XRPL',
    priceUsd: 2.48,
    change24hPct: 4.15,
    marketCapUsd: 143200000000,
    volume24hUsd: 7890000000,
    athUsd: 3.4,
    circulatingSupply: 57740000000,
    supplyUnit: 'XRP',
    marketRegime: 'bull',
    sparkline: [2.32, 2.35, 2.38, 2.41, 2.44, 2.46, 2.48],
  },
  {
    id: 'ast-xpr',
    symbol: 'XPR',
    coingeckoId: 'proton',
    mic: '',
    exchangeLabel: 'Crypto Spot',
    name: 'XPR Network (Proton)',
    category: 'crypto',
    issuer: 'XPR Network',
    priceUsd: 0.0042,
    change24hPct: 3.85,
    marketCapUsd: 114000000,
    volume24hUsd: 8900000,
    athUsd: 0.1003,
    circulatingSupply: 27140000000,
    supplyUnit: 'XPR',
    marketRegime: 'bull',
    sparkline: [0.00385, 0.00394, 0.00402, 0.00398, 0.00411, 0.00416, 0.0042],
  },
  {
    id: 'ast-link',
    symbol: 'LINK',
    coingeckoId: 'chainlink',
    mic: '',
    exchangeLabel: 'Crypto Spot',
    name: 'Chainlink',
    category: 'crypto',
    issuer: 'Chainlink CCIP',
    priceUsd: 21.85,
    change24hPct: 2.86,
    marketCapUsd: 13900000000,
    volume24hUsd: 940000000,
    athUsd: 52.88,
    circulatingSupply: 638000000,
    supplyUnit: 'LINK',
    marketRegime: 'bull',
    sparkline: [20.4, 20.9, 21.1, 21.0, 21.4, 21.6, 21.85],
  },
  {
    id: 'ast-ada',
    symbol: 'ADA',
    coingeckoId: 'cardano',
    mic: '',
    exchangeLabel: 'Crypto Spot',
    name: 'Cardano',
    category: 'crypto',
    issuer: 'Cardano Network',
    priceUsd: 0.94,
    change24hPct: 1.92,
    marketCapUsd: 33100000000,
    volume24hUsd: 1120000000,
    athUsd: 3.09,
    circulatingSupply: 35200000000,
    supplyUnit: 'ADA',
    marketRegime: 'bull',
    sparkline: [0.89, 0.9, 0.91, 0.92, 0.91, 0.93, 0.94],
  },
  {
    id: 'ast-bnb',
    symbol: 'BNB',
    coingeckoId: 'binancecoin',
    mic: '',
    exchangeLabel: 'Crypto Spot',
    name: 'BNB Smart Chain',
    category: 'crypto',
    issuer: 'BNB Chain',
    priceUsd: 688.4,
    change24hPct: 1.64,
    marketCapUsd: 99800000000,
    volume24hUsd: 2180000000,
    athUsd: 793.35,
    circulatingSupply: 145000000,
    supplyUnit: 'BNB',
    marketRegime: 'bull',
    sparkline: [671, 675, 679, 677, 682, 685, 688.4],
  },
  {
    id: 'ast-doge',
    symbol: 'DOGE',
    coingeckoId: 'dogecoin',
    mic: '',
    exchangeLabel: 'Crypto Spot',
    name: 'Dogecoin',
    category: 'crypto',
    issuer: 'Dogecoin Network',
    priceUsd: 0.342,
    change24hPct: 2.75,
    marketCapUsd: 50400000000,
    volume24hUsd: 3150000000,
    athUsd: 0.7316,
    circulatingSupply: 147300000000,
    supplyUnit: 'DOGE',
    marketRegime: 'bull',
    sparkline: [0.326, 0.329, 0.333, 0.331, 0.336, 0.339, 0.342],
  },
  {
    id: 'ast-avax',
    symbol: 'AVAX',
    coingeckoId: 'avalanche-2',
    mic: '',
    exchangeLabel: 'Crypto Spot',
    name: 'Avalanche',
    category: 'crypto',
    issuer: 'Avalanche C-Chain',
    priceUsd: 38.9,
    change24hPct: 1.42,
    marketCapUsd: 15900000000,
    volume24hUsd: 690000000,
    athUsd: 144.96,
    circulatingSupply: 409000000,
    supplyUnit: 'AVAX',
    marketRegime: 'bull',
    sparkline: [37.4, 37.9, 38.1, 38.0, 38.4, 38.7, 38.9],
  },
  {
    id: 'ast-dot',
    symbol: 'DOT',
    coingeckoId: 'polkadot',
    mic: '',
    exchangeLabel: 'Crypto Spot',
    name: 'Polkadot',
    category: 'crypto',
    issuer: 'Polkadot Relay',
    priceUsd: 7.42,
    change24hPct: -0.84,
    marketCapUsd: 11200000000,
    volume24hUsd: 390000000,
    athUsd: 54.98,
    circulatingSupply: 1510000000,
    supplyUnit: 'DOT',
    marketRegime: 'bear',
    sparkline: [7.62, 7.58, 7.55, 7.5, 7.48, 7.45, 7.42],
  },
  {
    id: 'ast-sui',
    symbol: 'SUI',
    coingeckoId: 'sui',
    mic: '',
    exchangeLabel: 'Crypto Spot',
    name: 'Sui Network',
    category: 'crypto',
    issuer: 'Mysten / Sui',
    priceUsd: 4.38,
    change24hPct: 5.12,
    marketCapUsd: 13100000000,
    volume24hUsd: 1480000000,
    athUsd: 5.35,
    circulatingSupply: 3000000000,
    supplyUnit: 'SUI',
    marketRegime: 'bull',
    sparkline: [4.04, 4.11, 4.18, 4.22, 4.29, 4.33, 4.38],
  },
  {
    id: 'ast-xlm',
    symbol: 'XLM',
    coingeckoId: 'stellar',
    mic: '',
    exchangeLabel: 'Crypto Spot',
    name: 'Stellar Lumens',
    category: 'crypto',
    issuer: 'Stellar Network',
    priceUsd: 0.426,
    change24hPct: 2.34,
    marketCapUsd: 12900000000,
    volume24hUsd: 740000000,
    athUsd: 0.8756,
    circulatingSupply: 30280000000,
    supplyUnit: 'XLM',
    marketRegime: 'bull',
    sparkline: [0.405, 0.411, 0.415, 0.414, 0.419, 0.422, 0.426],
  },
  {
    id: 'ast-hbar',
    symbol: 'HBAR',
    coingeckoId: 'hedera-hashgraph',
    mic: '',
    exchangeLabel: 'Crypto Spot',
    name: 'Hedera',
    category: 'crypto',
    issuer: 'Hedera Hashgraph',
    priceUsd: 0.298,
    change24hPct: 3.18,
    marketCapUsd: 11400000000,
    volume24hUsd: 680000000,
    athUsd: 0.5692,
    circulatingSupply: 38260000000,
    supplyUnit: 'HBAR',
    marketRegime: 'bull',
    sparkline: [0.281, 0.285, 0.288, 0.291, 0.293, 0.295, 0.298],
  },
  {
    id: 'ast-ltc',
    symbol: 'LTC',
    coingeckoId: 'litecoin',
    mic: '',
    exchangeLabel: 'Crypto Spot',
    name: 'Litecoin',
    category: 'crypto',
    issuer: 'Litecoin Network',
    priceUsd: 112.4,
    change24hPct: 1.12,
    marketCapUsd: 8480000000,
    volume24hUsd: 810000000,
    athUsd: 410.26,
    circulatingSupply: 75400000,
    supplyUnit: 'LTC',
    marketRegime: 'bull',
    sparkline: [109.2, 110.1, 110.4, 111.0, 111.5, 112.0, 112.4],
  },
  {
    id: 'ast-ton',
    symbol: 'TON',
    coingeckoId: 'the-open-network',
    mic: '',
    exchangeLabel: 'Crypto Spot',
    name: 'Toncoin',
    category: 'crypto',
    issuer: 'The Open Network',
    priceUsd: 5.54,
    change24hPct: 0.96,
    marketCapUsd: 13900000000,
    volume24hUsd: 310000000,
    athUsd: 8.25,
    circulatingSupply: 2510000000,
    supplyUnit: 'TON',
    marketRegime: 'bull',
    sparkline: [5.41, 5.44, 5.46, 5.48, 5.5, 5.52, 5.54],
  },
  {
    id: 'ast-uni',
    symbol: 'UNI',
    coingeckoId: 'uniswap',
    mic: '',
    exchangeLabel: 'Crypto Spot',
    name: 'Uniswap',
    category: 'crypto',
    issuer: 'Uniswap Protocol',
    priceUsd: 13.85,
    change24hPct: 2.05,
    marketCapUsd: 8310000000,
    volume24hUsd: 420000000,
    athUsd: 44.92,
    circulatingSupply: 600000000,
    supplyUnit: 'UNI',
    marketRegime: 'bull',
    sparkline: [13.2, 13.35, 13.48, 13.52, 13.64, 13.75, 13.85],
  },
  {
    id: 'ast-aave',
    symbol: 'AAVE',
    coingeckoId: 'aave',
    mic: '',
    exchangeLabel: 'Crypto Spot',
    name: 'Aave',
    category: 'crypto',
    issuer: 'Aave Protocol',
    priceUsd: 318.5,
    change24hPct: 3.45,
    marketCapUsd: 4780000000,
    volume24hUsd: 590000000,
    athUsd: 661.69,
    circulatingSupply: 15010000,
    supplyUnit: 'AAVE',
    marketRegime: 'bull',
    sparkline: [302, 306, 309, 311, 314, 316, 318.5],
  },
  {
    id: 'ast-near',
    symbol: 'NEAR',
    coingeckoId: 'near',
    mic: '',
    exchangeLabel: 'Crypto Spot',
    name: 'NEAR Protocol',
    category: 'crypto',
    issuer: 'NEAR Foundation',
    priceUsd: 5.28,
    change24hPct: 1.74,
    marketCapUsd: 6220000000,
    volume24hUsd: 460000000,
    athUsd: 20.44,
    circulatingSupply: 1178000000,
    supplyUnit: 'NEAR',
    marketRegime: 'bull',
    sparkline: [5.08, 5.12, 5.15, 5.18, 5.21, 5.25, 5.28],
  },
  {
    id: 'ast-arb',
    symbol: 'ARB',
    coingeckoId: 'arbitrum',
    mic: '',
    exchangeLabel: 'Crypto Spot',
    name: 'Arbitrum',
    category: 'crypto',
    issuer: 'Arbitrum One',
    priceUsd: 0.784,
    change24hPct: 1.28,
    marketCapUsd: 3290000000,
    volume24hUsd: 380000000,
    athUsd: 2.39,
    circulatingSupply: 4200000000,
    supplyUnit: 'ARB',
    marketRegime: 'bull',
    sparkline: [0.761, 0.765, 0.769, 0.772, 0.776, 0.78, 0.784],
  },
  // Bank-Issued & Regulated Stablecoins (MIC: XSTB)
  {
    id: 'ast-usdc',
    symbol: 'USDC',
    mic: 'XSTB',
    exchangeLabel: 'Regulated Reserve',
    name: 'USD Coin (Reserve)',
    category: 'bank-stablecoin',
    issuer: 'Circle / BNY Custodied',
    priceUsd: 1.0,
    change24hPct: 0.01,
    marketCapUsd: 56400000000,
    volume24hUsd: 9850000000,
    athUsd: 1.17,
    circulatingSupply: 56400000000,
    supplyUnit: 'USDC',
    marketRegime: 'neutral',
    sparkline: [0.9998, 1.0, 1.0001, 0.9999, 1.0, 1.0, 1.0],
  },
  {
    id: 'ast-eurcv',
    symbol: 'EURCV',
    mic: 'XPAR',
    exchangeLabel: 'SG-FORGE Paris',
    name: 'EUR CoinVertible',
    category: 'bank-stablecoin',
    issuer: 'Societe Generale-FORGE',
    priceUsd: 1.084,
    change24hPct: 0.14,
    marketCapUsd: 485000000,
    volume24hUsd: 41200000,
    athUsd: 1.12,
    circulatingSupply: 447400000,
    supplyUnit: 'EURCV',
    marketRegime: 'neutral',
    sparkline: [1.081, 1.082, 1.0825, 1.083, 1.0832, 1.0838, 1.084],
  },
  {
    id: 'ast-pyusd',
    symbol: 'PYUSD',
    mic: 'XSTB',
    exchangeLabel: 'NYDFS Trust',
    name: 'PayPal USD (Paxos Trust)',
    category: 'bank-stablecoin',
    issuer: 'Paxos Trust Co.',
    priceUsd: 0.9998,
    change24hPct: -0.01,
    marketCapUsd: 920000000,
    volume24hUsd: 68400000,
    athUsd: 1.021,
    circulatingSupply: 920180000,
    supplyUnit: 'PYUSD',
    marketRegime: 'neutral',
    sparkline: [1.0, 0.9999, 1.0, 0.9998, 0.9999, 0.9998, 0.9998],
  },
  {
    id: 'ast-rlusd',
    symbol: 'RLUSD',
    mic: 'XSTB',
    exchangeLabel: 'NYDFS Custody',
    name: 'Ripple USD (NYDFS)',
    category: 'bank-stablecoin',
    issuer: 'Standard Custody / BNY',
    priceUsd: 1.0002,
    change24hPct: 0.02,
    marketCapUsd: 312000000,
    volume24hUsd: 54000000,
    athUsd: 1.015,
    circulatingSupply: 311930000,
    supplyUnit: 'RLUSD',
    marketRegime: 'neutral',
    sparkline: [1.0, 1.0001, 1.0, 1.0002, 1.0001, 1.0002, 1.0002],
  },
  {
    id: 'ast-eurc',
    symbol: 'EURC',
    mic: 'XSTB',
    exchangeLabel: 'MiCA E-Money',
    name: 'Euro Coin (MiCA)',
    category: 'bank-stablecoin',
    issuer: 'Circle SAS France',
    priceUsd: 1.085,
    change24hPct: 0.09,
    marketCapUsd: 215000000,
    volume24hUsd: 38200000,
    athUsd: 1.118,
    circulatingSupply: 198150000,
    supplyUnit: 'EURC',
    marketRegime: 'neutral',
    sparkline: [1.082, 1.083, 1.0835, 1.084, 1.0842, 1.0848, 1.085],
  },
  {
    id: 'ast-usdp',
    symbol: 'USDP',
    mic: 'XSTB',
    exchangeLabel: 'NYDFS Trust',
    name: 'Pax Dollar',
    category: 'bank-stablecoin',
    issuer: 'Paxos Trust Co.',
    priceUsd: 1.0,
    change24hPct: 0.0,
    marketCapUsd: 145000000,
    volume24hUsd: 18900000,
    athUsd: 1.03,
    circulatingSupply: 145000000,
    supplyUnit: 'USDP',
    marketRegime: 'neutral',
    sparkline: [0.9999, 1.0, 1.0, 1.0001, 1.0, 1.0, 1.0],
  },
  // Traditional Bank Equities (ISO 10383 MICs: XNYS, XPAR, XLON, XSWX, XETR, XTKS, XHKG)
  {
    id: 'ast-jpm',
    symbol: 'JPM',
    mic: 'XNYS',
    exchangeLabel: 'NYSE',
    name: 'JPMorgan Chase & Co.',
    category: 'bank-equity',
    issuer: 'NYSE · Kinexys / JPM Coin',
    priceUsd: 268.4,
    change24hPct: 1.72,
    marketCapUsd: 754000000000,
    volume24hUsd: 2860000000,
    athUsd: 279.8,
    circulatingSupply: 2809000000,
    supplyUnit: 'SHS',
    marketRegime: 'bull',
    sparkline: [261.2, 263.0, 264.5, 263.9, 266.1, 267.4, 268.4],
  },
  {
    id: 'ast-gs',
    symbol: 'GS',
    mic: 'XNYS',
    exchangeLabel: 'NYSE',
    name: 'Goldman Sachs Group',
    category: 'bank-equity',
    issuer: 'NYSE · GS DAP',
    priceUsd: 624.15,
    change24hPct: 1.38,
    marketCapUsd: 196200000000,
    volume24hUsd: 1480000000,
    athUsd: 658.4,
    circulatingSupply: 314300000,
    supplyUnit: 'SHS',
    marketRegime: 'bull',
    sparkline: [611, 614, 616.5, 618, 620.2, 622.8, 624.15],
  },
  {
    id: 'ast-bac',
    symbol: 'BAC',
    mic: 'XNYS',
    exchangeLabel: 'NYSE',
    name: 'Bank of America Corp.',
    category: 'bank-equity',
    issuer: 'NYSE',
    priceUsd: 46.85,
    change24hPct: 0.92,
    marketCapUsd: 358000000000,
    volume24hUsd: 1760000000,
    athUsd: 50.11,
    circulatingSupply: 7640000000,
    supplyUnit: 'SHS',
    marketRegime: 'bull',
    sparkline: [45.6, 45.9, 46.1, 46.0, 46.3, 46.6, 46.85],
  },
  {
    id: 'ast-ms',
    symbol: 'MS',
    mic: 'XNYS',
    exchangeLabel: 'NYSE',
    name: 'Morgan Stanley',
    category: 'bank-equity',
    issuer: 'NYSE',
    priceUsd: 134.9,
    change24hPct: 1.15,
    marketCapUsd: 217500000000,
    volume24hUsd: 980000000,
    athUsd: 142.0,
    circulatingSupply: 1612000000,
    supplyUnit: 'SHS',
    marketRegime: 'bull',
    sparkline: [130.4, 131.2, 132.0, 132.6, 133.5, 134.1, 134.9],
  },
  {
    id: 'ast-c',
    symbol: 'C',
    mic: 'XNYS',
    exchangeLabel: 'NYSE',
    name: 'Citigroup Inc.',
    category: 'bank-equity',
    issuer: 'NYSE · Citi Token Services',
    priceUsd: 79.4,
    change24hPct: 1.44,
    marketCapUsd: 149200000000,
    volume24hUsd: 1180000000,
    athUsd: 84.74,
    circulatingSupply: 1879000000,
    supplyUnit: 'SHS',
    marketRegime: 'bull',
    sparkline: [76.9, 77.3, 77.8, 78.1, 78.5, 78.9, 79.4],
  },
  {
    id: 'ast-hsbc',
    symbol: 'HSBC',
    mic: 'XLON',
    exchangeLabel: 'London SE',
    name: 'HSBC Holdings plc',
    category: 'bank-equity',
    issuer: 'LSE / NYSE · Orion',
    priceUsd: 54.82,
    change24hPct: -0.64,
    marketCapUsd: 197400000000,
    volume24hUsd: 890000000,
    athUsd: 64.9,
    circulatingSupply: 3601000000,
    supplyUnit: 'ADR',
    marketRegime: 'bear',
    sparkline: [55.6, 55.4, 55.25, 55.1, 54.95, 55.02, 54.82],
  },
  {
    id: 'ast-barc',
    symbol: 'BARC.L',
    mic: 'XLON',
    exchangeLabel: 'London SE',
    name: 'Barclays PLC',
    category: 'bank-equity',
    issuer: 'London Stock Exchange',
    priceUsd: 3.74,
    change24hPct: 1.24,
    marketCapUsd: 54200000000,
    volume24hUsd: 310000000,
    athUsd: 4.18,
    circulatingSupply: 14490000000,
    supplyUnit: 'SHS',
    marketRegime: 'bull',
    sparkline: [3.62, 3.65, 3.67, 3.68, 3.7, 3.72, 3.74],
  },
  {
    id: 'ast-bnp',
    symbol: 'BNP.PA',
    mic: 'XPAR',
    exchangeLabel: 'Euronext Paris',
    name: 'BNP Paribas SA',
    category: 'bank-equity',
    issuer: 'Euronext Paris',
    priceUsd: 78.35,
    change24hPct: 0.94,
    marketCapUsd: 88600000000,
    volume24hUsd: 420000000,
    athUsd: 84.5,
    circulatingSupply: 1130800000,
    supplyUnit: 'SHS',
    marketRegime: 'bull',
    sparkline: [76.9, 77.1, 77.4, 77.6, 77.9, 78.1, 78.35],
  },
  {
    id: 'ast-gle',
    symbol: 'GLE.PA',
    mic: 'XPAR',
    exchangeLabel: 'Euronext Paris',
    name: 'Societe Generale SA',
    category: 'bank-equity',
    issuer: 'Euronext Paris · FORGE',
    priceUsd: 39.2,
    change24hPct: 2.15,
    marketCapUsd: 31400000000,
    volume24hUsd: 265000000,
    athUsd: 44.1,
    circulatingSupply: 801000000,
    supplyUnit: 'SHS',
    marketRegime: 'bull',
    sparkline: [37.5, 37.9, 38.2, 38.4, 38.7, 39.0, 39.2],
  },
  {
    id: 'ast-ubs',
    symbol: 'UBSG.SW',
    mic: 'XSWX',
    exchangeLabel: 'SIX Swiss',
    name: 'UBS Group AG',
    category: 'bank-equity',
    issuer: 'SIX Swiss Exchange',
    priceUsd: 34.15,
    change24hPct: 0.78,
    marketCapUsd: 111800000000,
    volume24hUsd: 540000000,
    athUsd: 36.9,
    circulatingSupply: 3273000000,
    supplyUnit: 'SHS',
    marketRegime: 'bull',
    sparkline: [33.4, 33.6, 33.7, 33.8, 33.9, 34.0, 34.15],
  },
  {
    id: 'ast-dbk',
    symbol: 'DBK.DE',
    mic: 'XETR',
    exchangeLabel: 'XETRA Frankfurt',
    name: 'Deutsche Bank AG',
    category: 'bank-equity',
    issuer: 'Deutsche Borse XETRA',
    priceUsd: 21.45,
    change24hPct: 1.62,
    marketCapUsd: 42100000000,
    volume24hUsd: 340000000,
    athUsd: 23.8,
    circulatingSupply: 1962000000,
    supplyUnit: 'SHS',
    marketRegime: 'bull',
    sparkline: [20.5, 20.7, 20.9, 21.0, 21.1, 21.3, 21.45],
  },
  {
    id: 'ast-mufg',
    symbol: '8306.T',
    mic: 'XTKS',
    exchangeLabel: 'Tokyo SE',
    name: 'Mitsubishi UFJ Financial',
    category: 'bank-equity',
    issuer: 'Tokyo Stock Exchange',
    priceUsd: 12.84,
    change24hPct: 0.85,
    marketCapUsd: 151000000000,
    volume24hUsd: 620000000,
    athUsd: 13.9,
    circulatingSupply: 11760000000,
    supplyUnit: 'SHS',
    marketRegime: 'bull',
    sparkline: [12.4, 12.5, 12.6, 12.55, 12.7, 12.78, 12.84],
  },
  {
    id: 'ast-dbs',
    symbol: 'D05.SI',
    mic: 'XSES',
    exchangeLabel: 'SGX Singapore',
    name: 'DBS Group Holdings',
    category: 'bank-equity',
    issuer: 'Singapore Exchange · DDEx',
    priceUsd: 33.4,
    change24hPct: 0.64,
    marketCapUsd: 95100000000,
    volume24hUsd: 290000000,
    athUsd: 35.1,
    circulatingSupply: 2847000000,
    supplyUnit: 'SHS',
    marketRegime: 'bull',
    sparkline: [32.7, 32.8, 32.95, 33.0, 33.15, 33.25, 33.4],
  },
];

export const DEFAULT_BANK_CRYPTO_ASSETS: AssetTickerItem[] = ASSET_INSTRUMENT_CATALOG.filter((a) =>
  [
    'ast-btc',
    'ast-eth',
    'ast-sol',
    'ast-xrp',
    'ast-usdc',
    'ast-eurcv',
    'ast-pyusd',
    'ast-rlusd',
    'ast-jpm',
    'ast-gs',
    'ast-hsbc',
    'ast-bnp',
  ].includes(a.id)
);

export interface AssetTickerGroupPack {
  id: string;
  label: string;
  mics: string[];
  description: string;
  assetIds: string[];
}

export const ASSET_TICKER_GROUPS: AssetTickerGroupPack[] = [
  {
    id: 'grp-crypto-majors',
    label: 'Crypto Majors',
    mics: ['CRYPTO'],
    description: 'BTC, ETH, SOL, XRP, XPR, LINK, ADA, BNB spot benchmarks.',
    assetIds: ['ast-btc', 'ast-eth', 'ast-sol', 'ast-xrp', 'ast-xpr', 'ast-link', 'ast-ada', 'ast-bnb'],
  },
  {
    id: 'grp-crypto-payments-l1',
    label: 'Crypto Payments & Layer-1s',
    mics: ['CRYPTO'],
    description: 'XPR (XPR Network), XRP, XLM, HBAR, SUI, AVAX, DOT, NEAR.',
    assetIds: ['ast-xpr', 'ast-xrp', 'ast-xlm', 'ast-hbar', 'ast-sui', 'ast-avax', 'ast-dot', 'ast-near'],
  },
  {
    id: 'grp-bank-stablecoins',
    label: 'Regulated Bank Stablecoins',
    mics: ['XSTB', 'XPAR'],
    description: 'USDC, EURCV (SG-FORGE), PYUSD, RLUSD, EURC, USDP.',
    assetIds: ['ast-usdc', 'ast-eurcv', 'ast-pyusd', 'ast-rlusd', 'ast-eurc', 'ast-usdp'],
  },
  {
    id: 'grp-wall-street',
    label: 'Wall Street Banks (XNYS)',
    mics: ['XNYS'],
    description: 'JPMorgan, Goldman Sachs, Bank of America, Morgan Stanley, Citigroup.',
    assetIds: ['ast-jpm', 'ast-gs', 'ast-bac', 'ast-ms', 'ast-c'],
  },
  {
    id: 'grp-european-banks',
    label: 'European Banks (XPAR / XLON / XSWX / XETR)',
    mics: ['XPAR', 'XLON', 'XSWX', 'XETR'],
    description: 'BNP Paribas, Societe Generale, HSBC, Barclays, UBS, Deutsche Bank.',
    assetIds: ['ast-bnp', 'ast-gle', 'ast-hsbc', 'ast-barc', 'ast-ubs', 'ast-dbk'],
  },
  {
    id: 'grp-apac-banks',
    label: 'Asia-Pacific Banks (XTKS / XSES)',
    mics: ['XTKS', 'XSES'],
    description: 'Mitsubishi UFJ (Tokyo) & DBS Group (Singapore).',
    assetIds: ['ast-mufg', 'ast-dbs'],
  },
  {
    id: 'grp-global-tokenized',
    label: 'Institutional Tokenization Leaders',
    mics: ['XNYS', 'XPAR', 'XSTB', 'CRYPTO'],
    description: 'Cross-market basket of Kinexys (JPM), GS DAP, SG-FORGE (EURCV), USDC, BTC & ETH.',
    assetIds: ['ast-btc', 'ast-eth', 'ast-usdc', 'ast-eurcv', 'ast-jpm', 'ast-gs'],
  },
];

// ISO 10383 Market Identifier Codes for Bank Equities & Regulated Stablecoins (Crypto tokens do not use Bank MICs)
export const MIC_DIRECTORY: Array<{ mic: string; venue: string; region: string }> = [
  { mic: 'XNYS', venue: 'New York Stock Exchange', region: 'US' },
  { mic: 'XNAS', venue: 'NASDAQ Global Select', region: 'US' },
  { mic: 'XPAR', venue: 'Euronext Paris', region: 'FR' },
  { mic: 'XLON', venue: 'London Stock Exchange', region: 'UK' },
  { mic: 'XSWX', venue: 'SIX Swiss Exchange', region: 'CH' },
  { mic: 'XETR', venue: 'Deutsche Borse XETRA', region: 'DE' },
  { mic: 'XTKS', venue: 'Tokyo Stock Exchange', region: 'JP' },
  { mic: 'XSES', venue: 'Singapore Exchange (SGX)', region: 'SG' },
  { mic: 'XSTB', venue: 'Regulated Stablecoin Reserves', region: '24/7' },
];

export function resolveCatalogCoinGeckoId(symbol: string): string {
  const sym = String(symbol || '').trim().toUpperCase();
  if (!sym) return '';
  const match = ASSET_INSTRUMENT_CATALOG.find(
    (item) => item.symbol.toUpperCase() === sym && item.category !== 'bank-equity'
  );
  if (match?.coingeckoId) return match.coingeckoId;
  const fallback: Record<string, string> = {
    BTC: 'bitcoin',
    ETH: 'ethereum',
    SOL: 'solana',
    XRP: 'ripple',
    XPR: 'proton',
    LINK: 'chainlink',
    ADA: 'cardano',
    BNB: 'binancecoin',
    DOGE: 'dogecoin',
    AVAX: 'avalanche-2',
    DOT: 'polkadot',
    SUI: 'sui',
    XLM: 'stellar',
    HBAR: 'hedera-hashgraph',
    LTC: 'litecoin',
    TON: 'the-open-network',
    UNI: 'uniswap',
    AAVE: 'aave',
    NEAR: 'near',
    ARB: 'arbitrum',
    USDC: 'usd-coin',
    PYUSD: 'paypal-usd',
    EURC: 'euro-coin',
    USDT: 'tether',
  };
  return fallback[sym] || '';
}

export function searchInstrumentCatalog(
  query: string,
  category: AssetTickerCategory | 'all' = 'all'
): AssetTickerItem[] {
  const q = String(query || '').trim().toLowerCase();
  const candidates = ASSET_INSTRUMENT_CATALOG.filter(
    (item) => category === 'all' || item.category === category
  );
  if (!q) return candidates;

  const scored: Array<{ item: AssetTickerItem; score: number }> = [];
  for (const item of candidates) {
    const sym = item.symbol.toLowerCase();
    const mic = item.category === 'crypto' ? '' : (item.mic || '').toLowerCase();
    const cg = (item.coingeckoId || '').toLowerCase();
    const name = item.name.toLowerCase();
    const issuer = (item.issuer || '').toLowerCase();
    const exch = (item.exchangeLabel || '').toLowerCase();

    let score = 0;
    if (sym === q) score = 100;
    else if (sym.startsWith(q)) score = 80;
    else if (mic && mic === q) score = 75;
    else if (cg && cg === q) score = 70;
    else if (sym.includes(q)) score = 55;
    else if (mic && mic.startsWith(q)) score = 50;
    else if (name.includes(q) || issuer.includes(q) || exch.includes(q) || (cg && cg.includes(q))) {
      score = 25;
    }

    if (score > 0) {
      scored.push({ item, score });
    }
  }
  scored.sort((a, b) => b.score - a.score || a.item.symbol.localeCompare(b.item.symbol));
  return scored.map((s) => s.item);
}

export interface AssetHistorySeries {
  period: AssetHistoryPeriod;
  labels: string[];
  pointLabels: string[];
  values: number[];
  changePct: number;
  high: number;
  low: number;
  startPrice: number;
  endPrice: number;
  timestamps?: number[];
  source?: string;
  fetchedAt?: string;
  isReal: boolean;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getAssetHistorySeries(
  asset: AssetTickerItem,
  period: AssetHistoryPeriod = '1M'
): AssetHistorySeries {
  const validPeriod: AssetHistoryPeriod = VALID_PERIODS.has(period) ? period : '1M';
  const endPrice = Math.max(1e-8, Number(asset.priceUsd) || 1);
  const priceDecimals = endPrice < 0.01 ? 6 : endPrice < 10 ? 4 : 2;

  const periodSpec: Record<
    AssetHistoryPeriod,
    { count: number; volatility: number; driftMult: number; labels: string[] }
  > = {
    '24H': {
      count: 13,
      volatility: asset.category === 'bank-stablecoin' ? 0.0008 : 0.012,
      driftMult: 1,
      labels: ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00', 'Now'],
    },
    '7D': {
      count: 14,
      volatility: asset.category === 'bank-stablecoin' ? 0.0012 : 0.025,
      driftMult: 2.4,
      labels: ['D-6', 'D-6p', 'D-5', 'D-5p', 'D-4', 'D-4p', 'D-3', 'D-3p', 'D-2', 'D-2p', 'D-1', 'D-1p', 'Today', 'Now'],
    },
    '1M': {
      count: 15,
      volatility: asset.category === 'bank-stablecoin' ? 0.0018 : 0.055,
      driftMult: 4.2,
      labels: ['W1', '', '', 'W2', '', '', 'W3', '', '', 'W4', '', '', '', '', 'Now'],
    },
    '3M': {
      count: 16,
      volatility: asset.category === 'bank-stablecoin' ? 0.0022 : 0.095,
      driftMult: 7.5,
      labels: ['M-3', '', '', '', '', 'M-2', '', '', '', '', 'M-1', '', '', '', '', 'Now'],
    },
    YTD: {
      count: 16,
      volatility: asset.category === 'bank-stablecoin' ? 0.0025 : 0.12,
      driftMult: 9.8,
      labels: ['Jan', '', '', 'Mar', '', '', 'May', '', '', 'Jul', '', '', 'Oct', '', '', 'Now'],
    },
    '1Y': {
      count: 18,
      volatility: asset.category === 'bank-stablecoin' ? 0.003 : 0.16,
      driftMult: 14.5,
      labels: ['12m', '', '', '9m', '', '', '', '6m', '', '', '', '3m', '', '', '', '', '', 'Now'],
    },
    MAX: {
      count: 20,
      volatility: asset.category === 'bank-stablecoin' ? 0.005 : 0.24,
      driftMult: 22.0,
      labels: ['2020', '', '', '', '2021', '', '', '', '2022', '', '', '', '2023', '', '', '', '2024', '', '', 'Now'],
    },
  };

  const spec = periodSpec[validPeriod];
  const custom = asset.historicalSeries?.[validPeriod];
  const meta = asset.historicalMeta?.[validPeriod];
  const hasRealSeries = Array.isArray(custom) && custom.length >= 2;

  let values: number[];
  if (hasRealSeries) {
    values = custom.map((n) => Math.max(1e-8, Number(n) || endPrice));
  } else {
    const seed = hashSeed(`${asset.symbol}:${asset.category}:${asset.coingeckoId || asset.mic || ''}:${validPeriod}`);
    const baseDaily = Number(asset.change24hPct) || 0;
    const isStable = asset.category === 'bank-stablecoin';
    const rawPct = isStable
      ? Math.max(-0.4, Math.min(0.4, baseDaily * Math.min(2, spec.driftMult * 0.2)))
      : Math.max(-68, Math.min(280, baseDaily * spec.driftMult + ((seed % 19) - 7) * (spec.volatility * 14)));
    const startPrice = Math.max(endPrice * 0.18, endPrice / (1 + rawPct / 100));
    const count = spec.count;
    values = [];
    for (let i = 0; i < count; i++) {
      if (i === count - 1) {
        values.push(Number(endPrice.toFixed(priceDecimals)));
        continue;
      }
      const t = i / (count - 1);
      const linear = startPrice + (endPrice - startPrice) * t;
      const wave1 = Math.sin(t * Math.PI * (2 + (seed % 3)) + (seed % 7)) * spec.volatility * 0.45;
      const wave2 = Math.cos(t * Math.PI * 5 + (seed % 11)) * spec.volatility * 0.22;
      const envelope = Math.sin(t * Math.PI);
      const val = Math.max(1e-8, linear * (1 + (wave1 + wave2) * envelope));
      values.push(Number(val.toFixed(priceDecimals)));
    }
  }

  const startPrice = values[0];
  const finalPrice = values[values.length - 1];
  const changePct = startPrice > 0 ? Math.round(((finalPrice - startPrice) / startPrice) * 10000) / 100 : 0;
  const high = Math.max(...values);
  const low = Math.min(...values);

  const realTimestamps =
    meta && Array.isArray(meta.timestamps) && meta.timestamps.length === values.length
      ? meta.timestamps
      : undefined;

  const formatRealTimestamp = (tsMs: number, shortAxis: boolean): string => {
    const d = new Date(tsMs);
    if (!Number.isFinite(d.getTime())) return '';
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    if (validPeriod === '24H') {
      const hh = String(d.getUTCHours()).padStart(2, '0');
      const mm = String(d.getUTCMinutes()).padStart(2, '0');
      return shortAxis ? `${hh}:${mm}` : `${months[d.getUTCMonth()]} ${d.getUTCDate()} ${hh}:${mm} UTC`;
    }
    if (validPeriod === 'MAX') {
      return shortAxis ? `${months[d.getUTCMonth()]} '${String(d.getUTCFullYear()).slice(-2)}` : `${months[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
    }
    if (validPeriod === '1Y' || validPeriod === 'YTD') {
      return shortAxis ? `${months[d.getUTCMonth()]} ${d.getUTCDate()}` : `${months[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
    }
    return shortAxis ? `${months[d.getUTCMonth()]} ${d.getUTCDate()}` : `${months[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
  };

  const labels = realTimestamps
    ? realTimestamps.map((ts, idx) =>
        idx === 0 || idx === Math.floor(realTimestamps.length / 2) || idx === realTimestamps.length - 1
          ? formatRealTimestamp(ts, true)
          : ''
      )
    : values.length === spec.labels.length
      ? spec.labels
      : values.map((_, idx) => (idx === 0 ? validPeriod : idx === values.length - 1 ? 'Now' : ''));

  const pointLabels = realTimestamps
    ? realTimestamps.map((ts) => formatRealTimestamp(ts, false))
    : values.map((_, idx) => {
        const total = Math.max(1, values.length - 1);
        const revSteps = total - idx;
        if (idx === total) return 'Latest Spot';
        if (validPeriod === '24H') {
          const hr = Math.round((idx / total) * 24);
          return `${String(hr).padStart(2, '0')}:00 UTC`;
        }
        if (validPeriod === '7D') {
          const daysAgo = Math.max(0, Math.round((revSteps / total) * 7 * 10) / 10);
          return daysAgo < 0.5 ? 'Today' : `${daysAgo.toFixed(daysAgo % 1 === 0 ? 0 : 1)}d ago`;
        }
        if (validPeriod === '1M') {
          const daysAgo = Math.max(1, Math.round((revSteps / total) * 30));
          return `${daysAgo}d ago`;
        }
        if (validPeriod === '3M') {
          const daysAgo = Math.max(1, Math.round((revSteps / total) * 90));
          return `${daysAgo}d ago`;
        }
        if (validPeriod === 'YTD') {
          const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
          const mIdx = Math.min(11, Math.floor((idx / total) * 12));
          const day = Math.max(1, Math.min(28, 1 + ((idx * 9) % 27)));
          return `${months[mIdx]} ${day}`;
        }
        if (validPeriod === '1Y') {
          const monthsAgo = Math.max(1, Math.round((revSteps / total) * 12));
          return `${monthsAgo} mo ago`;
        }
        const year = Math.round(2020 + (idx / total) * 6);
        const q = (idx % 4) + 1;
        return `Q${q} ${year}`;
      });

  return {
    period: validPeriod,
    labels,
    pointLabels,
    values,
    changePct,
    high,
    low,
    startPrice,
    endPrice: finalPrice,
    timestamps: realTimestamps,
    source: meta?.source,
    fetchedAt: meta?.fetchedAt,
    isReal: Boolean(hasRealSeries && (meta?.isReal ?? true)),
  };
}

const YAHOO_MIC_SUFFIX_MAP: Record<string, string> = {
  XSWX: '.SW',
  XPAR: '.PA',
  XLON: '.L',
  XETR: '.DE',
  XFRA: '.DE',
  XAMS: '.AS',
  XMAD: '.MC',
  XMIL: '.MI',
  XTSE: '.TO',
  XASX: '.AX',
  XHKG: '.HK',
  XTKS: '.T',
};

const BANK_TICKER_YAHOO_OVERRIDES: Record<string, string> = {
  UBSG: 'UBSG.SW',
  BNP: 'BNP.PA',
  HSBA: 'HSBA.L',
  BARC: 'BARC.L',
  LLOY: 'LLOY.L',
  NWG: 'NWG.L',
  DBK: 'DBK.DE',
  CBK: 'CBK.DE',
  INGA: 'INGA.AS',
  SAN: 'SAN',
  BBVA: 'BBVA',
  GLE: 'GLE.PA',
  ACA: 'ACA.PA',
  UCG: 'UCG.MI',
  ISP: 'ISP.MI',
  JPM: 'JPM',
  BAC: 'BAC',
  GS: 'GS',
  MS: 'MS',
  C: 'C',
  WFC: 'WFC',
  RY: 'RY',
  TD: 'TD',
  BNS: 'BNS',
  MUFG: 'MUFG',
  SMFG: 'SMFG',
};

export function resolveYahooFinanceSymbol(asset: Pick<AssetTickerItem, 'symbol' | 'mic' | 'category'>): string {
  const sym = String(asset.symbol || '').trim().toUpperCase().replace(/[^A-Z0-9.-]/g, '');
  if (!sym) return '';
  if (asset.category === 'crypto') return `${sym}-USD`;
  if (asset.category === 'bank-stablecoin') {
    if (sym === 'EURC' || sym === 'EURCV' || sym === 'EUROC') return 'EURUSD=X';
    return `${sym}-USD`;
  }
  if (sym.includes('.')) return sym;
  if (BANK_TICKER_YAHOO_OVERRIDES[sym]) return BANK_TICKER_YAHOO_OVERRIDES[sym];
  const mic = String(asset.mic || '').toUpperCase();
  const suffix = YAHOO_MIC_SUFFIX_MAP[mic] || '';
  return `${sym}${suffix}`;
}

export interface RealAssetHistoryResponse {
  ok: boolean;
  symbol: string;
  period: AssetHistoryPeriod;
  values: number[];
  timestamps: number[];
  latestPrice?: number;
  change24hPct?: number;
  source: string;
  fetchedAt: string;
}

export async function fetchRealAssetHistoryClient(
  asset: Pick<AssetTickerItem, 'symbol' | 'category' | 'coingeckoId' | 'mic'>,
  period: AssetHistoryPeriod
): Promise<RealAssetHistoryResponse | null> {
  try {
    const cgId =
      asset.category === 'bank-equity'
        ? ''
        : asset.coingeckoId || resolveCatalogCoinGeckoId(asset.symbol) || '';
    const params = new URLSearchParams({
      symbol: asset.symbol,
      category: asset.category,
      period,
    });
    if (cgId) params.set('coingeckoId', cgId);
    if (asset.mic) params.set('mic', asset.mic);
    const res = await fetch(`/api/market/history?${params.toString()}`, {
      credentials: 'same-origin',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as RealAssetHistoryResponse;
    if (!data?.ok || !Array.isArray(data.values) || data.values.length < 2) return null;
    return data;
  } catch {
    return null;
  }
}

/**
 * Build a smooth Catmull-Rom cubic Bezier SVG path (`M ... C ...`) through a series of 2D coordinates.
 * Clamps control point Y values within the vertical data envelope so curves stay silky-smooth without overshoot.
 */
export function buildSmoothSvgSplinePath(
  coords: Array<{ x: number; y: number }>,
  tension = 0.24,
  minY?: number,
  maxY?: number
): string {
  if (!coords.length) return '';
  if (coords.length === 1) return `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  if (coords.length === 2) {
    return `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)} L ${coords[1].x.toFixed(1)} ${coords[1].y.toFixed(1)}`;
  }
  const clampY = (y: number) => {
    let out = y;
    if (typeof minY === 'number') out = Math.max(minY, out);
    if (typeof maxY === 'number') out = Math.min(maxY, out);
    return out;
  };
  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i - 1] || coords[i];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[i + 2] || p2;

    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = clampY(p1.y + (p2.y - p0.y) * tension);
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = clampY(p2.y - (p3.y - p1.y) * tension);

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function buildSmoothSvgAreaPath(
  coords: Array<{ x: number; y: number }>,
  baselineY: number,
  tension = 0.24,
  minY?: number,
  maxY?: number
): string {
  if (!coords.length) return '';
  const spline = buildSmoothSvgSplinePath(coords, tension, minY, maxY);
  const first = coords[0];
  const last = coords[coords.length - 1];
  return `${spline} L ${last.x.toFixed(1)} ${baselineY.toFixed(1)} L ${first.x.toFixed(1)} ${baselineY.toFixed(1)} Z`;
}

export function renderAssetHistoryChartSvg(
  asset: AssetTickerItem,
  period: AssetHistoryPeriod,
  accentColor: string,
  isDark = false
): string {
  const series = getAssetHistorySeries(asset, period);
  const pts = series.values;
  const w = 640;
  const h = 190;
  const padL = 12;
  const padR = 12;
  const padT = 16;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || Math.max(0.0001, max * 0.02);
  const stroke = series.changePct >= 0 ? '#10b981' : '#f43f5e';
  const safeAccent = sanitizeCssColor(accentColor, '#2563eb');
  const lineStroke = asset.category === 'bank-stablecoin' ? safeAccent : stroke;
  const gridStroke = isDark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.10)';
  const labelFill = isDark ? '#94a3b8' : '#64748b';
  const gradId = `vslHist_${asset.id.replace(/[^a-zA-Z0-9]/g, '')}_${period}`;

  const coords = pts.map((v, i) => {
    const x = padL + (i / Math.max(1, pts.length - 1)) * plotW;
    const y = padT + plotH - ((v - min) / span) * plotH;
    return { x, y, v };
  });

  const smoothLinePath = buildSmoothSvgSplinePath(coords, 0.24, padT, padT + plotH);
  const areaPath = buildSmoothSvgAreaPath(coords, padT + plotH, 0.24, padT, padT + plotH);

  const gridLines = [0, 0.5, 1]
    .map((ratio) => {
      const gy = (padT + plotH * ratio).toFixed(1);
      return `<line x1="${padL}" y1="${gy}" x2="${w - padR}" y2="${gy}" stroke="${gridStroke}" stroke-dasharray="3 3" stroke-width="1"/>`;
    })
    .join('');

  const xLabels = series.labels
    .map((lbl, idx) => {
      if (!lbl) return '';
      const x = padL + (idx / Math.max(1, pts.length - 1)) * plotW;
      const anchor = idx === 0 ? 'start' : idx === pts.length - 1 ? 'end' : 'middle';
      return `<text x="${x.toFixed(1)}" y="${h - 6}" text-anchor="${anchor}" fill="${labelFill}" font-size="10" font-family="ui-monospace,monospace">${lbl}</text>`;
    })
    .join('');

  const last = coords[coords.length - 1];
  const safeAria = escapeHtml(`${asset.symbol} ${period} historical price chart`);

  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="${safeAria}" style="display:block;width:100%;height:auto;max-height:210px">
    <defs>
      <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${lineStroke}" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="${lineStroke}" stop-opacity="0.01"/>
      </linearGradient>
    </defs>
    ${gridLines}
    <path d="${areaPath}" fill="url(#${gradId})"/>
    <path d="${smoothLinePath}" fill="none" stroke="${lineStroke}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="4" fill="${lineStroke}" stroke="${isDark ? '#0f172a' : '#ffffff'}" stroke-width="2"/>
    ${xLabels}
  </svg>`;
}

const VALID_DESIGNS = new Set<AssetTickerDesignId>(ASSET_TICKER_DESIGNS.map((d) => d.id));
const VALID_ANIMS = new Set<AssetTickerAnimation>(['marquee', 'pulse-ticks', 'flip-cards', 'slide-up', 'none']);
const VALID_CATS = new Set<AssetTickerCategory>(['crypto', 'bank-stablecoin', 'bank-equity']);

export function createDefaultAssetTickerConfig(): AssetTickerConfig {
  return {
    title: 'Global Bank & Digital Asset Desk',
    design: 'bloomberg-terminal',
    animation: 'pulse-ticks',
    accentColor: '#f59e0b',
    showCategories: ['crypto', 'bank-stablecoin', 'bank-equity'],
    showMarketCap: true,
    showVolume24h: true,
    showAth: true,
    showCirculatingSupply: true,
    showBullBearBadge: true,
    showHistoricalChart: true,
    defaultPeriod: '1M',
    selectedChartAssetId: 'ast-btc',
    displayMode: 'multiple',
    singleAssetId: 'ast-btc',
    enableLiveRefresh: true,
    refreshIntervalSec: 30,
    speedSec: 34,
    compactMode: false,
    assets: DEFAULT_BANK_CRYPTO_ASSETS.map((a) => ({ ...a, sparkline: a.sparkline ? [...a.sparkline] : undefined })),
  };
}

export function normalizeAssetTickerConfig(raw?: Partial<AssetTickerConfig>): AssetTickerConfig {
  const base = createDefaultAssetTickerConfig();
  const r = raw || {};
  const cats = Array.isArray(r.showCategories)
    ? r.showCategories.filter((c): c is AssetTickerCategory => VALID_CATS.has(c as AssetTickerCategory))
    : base.showCategories;
  const assets: AssetTickerItem[] =
    Array.isArray(r.assets) && r.assets.length > 0
      ? r.assets.map((item, idx) => {
          const cat: AssetTickerCategory = VALID_CATS.has(item?.category as AssetTickerCategory)
            ? (item.category as AssetTickerCategory)
            : 'crypto';
          const symbol = String(item?.symbol || 'AST').toUpperCase().slice(0, 14);
          const rawMic = String(item?.mic || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
          // Crypto tokens are NOT Bank ISO 10383 MIC securities — strip legacy fake 'XCRY' MIC
          const normalizedMic =
            cat === 'crypto'
              ? rawMic === 'XCRY'
                ? ''
                : rawMic
              : rawMic || (cat === 'bank-stablecoin' ? 'XSTB' : 'XNYS');
          const resolvedCg =
            cat === 'bank-equity'
              ? undefined
              : typeof item?.coingeckoId === 'string' && item.coingeckoId.trim()
                ? item.coingeckoId.trim().toLowerCase().slice(0, 64)
                : resolveCatalogCoinGeckoId(symbol) || undefined;
          return {
            id: String(item?.id || `ast-${idx + 1}`),
            symbol,
            coingeckoId: resolvedCg,
            mic: normalizedMic,
            exchangeLabel:
              typeof item?.exchangeLabel === 'string' && item.exchangeLabel.trim()
                ? item.exchangeLabel.slice(0, 36)
                : cat === 'crypto'
                  ? 'Crypto Spot'
                  : '',
            name: String(item?.name || 'Asset').slice(0, 64),
            category: cat,
            issuer: typeof item?.issuer === 'string' ? item.issuer.slice(0, 64) : '',
            priceUsd: Math.max(0, Number(item?.priceUsd) || 0),
            change24hPct: Number.isFinite(Number(item?.change24hPct)) ? Number(item.change24hPct) : 0,
            marketCapUsd: Math.max(0, Number(item?.marketCapUsd) || 0),
            volume24hUsd: Math.max(0, Number(item?.volume24hUsd) || 0),
            athUsd: Math.max(0, Number(item?.athUsd) || 0),
            circulatingSupply: Math.max(0, Number(item?.circulatingSupply) || 0),
            supplyUnit: String(item?.supplyUnit || symbol || 'UNIT').slice(0, 12),
            marketRegime:
              item?.marketRegime === 'bull' || item?.marketRegime === 'bear' || item?.marketRegime === 'neutral'
                ? item.marketRegime
                : computeMarketRegime(Number(item?.priceUsd) || 0, Number(item?.athUsd) || 0, Number(item?.change24hPct) || 0),
            sparkline: Array.isArray(item?.sparkline) ? item.sparkline.slice(0, 12).map((n) => Number(n) || 0) : undefined,
            historicalSeries: item?.historicalSeries && typeof item.historicalSeries === 'object' ? item.historicalSeries : undefined,
          };
        })
      : base.assets;

  const defaultPeriod: AssetHistoryPeriod = VALID_PERIODS.has(r.defaultPeriod as AssetHistoryPeriod)
    ? (r.defaultPeriod as AssetHistoryPeriod)
    : '1M';

  const displayMode: 'single' | 'multiple' = r.displayMode === 'single' ? 'single' : 'multiple';
  const singleAssetId =
    typeof r.singleAssetId === 'string' && assets.some((a) => a.id === r.singleAssetId)
      ? r.singleAssetId
      : typeof r.selectedChartAssetId === 'string' && assets.some((a) => a.id === r.selectedChartAssetId)
      ? r.selectedChartAssetId
      : assets[0]?.id || '';

  const selectedChartAssetId =
    displayMode === 'single'
      ? singleAssetId
      : typeof r.selectedChartAssetId === 'string' && assets.some((a) => a.id === r.selectedChartAssetId)
      ? r.selectedChartAssetId
      : assets[0]?.id || '';

  return {
    title: typeof r.title === 'string' && r.title.trim() ? r.title.slice(0, 120) : base.title,
    design: VALID_DESIGNS.has(r.design as AssetTickerDesignId) ? (r.design as AssetTickerDesignId) : base.design,
    animation: VALID_ANIMS.has(r.animation as AssetTickerAnimation) ? (r.animation as AssetTickerAnimation) : base.animation,
    accentColor: sanitizeCssColor(r.accentColor || base.accentColor, base.accentColor),
    showCategories: cats.length > 0 ? cats : base.showCategories,
    showMarketCap: r.showMarketCap !== false,
    showVolume24h: r.showVolume24h !== false,
    showAth: r.showAth !== false,
    showCirculatingSupply: r.showCirculatingSupply !== false,
    showBullBearBadge: r.showBullBearBadge !== false,
    showHistoricalChart: r.showHistoricalChart !== false,
    defaultPeriod,
    selectedChartAssetId,
    displayMode,
    singleAssetId,
    enableLiveRefresh: r.enableLiveRefresh !== false,
    refreshIntervalSec: Math.max(10, Math.min(300, Math.round(Number(r.refreshIntervalSec) || 30))),
    speedSec: Math.max(12, Math.min(90, Math.round(Number(r.speedSec) || 34))),
    compactMode: Boolean(r.compactMode),
    assets,
  };
}

export function resolveDisplayedAssets(cfg: AssetTickerConfig): AssetTickerItem[] {
  if (cfg.displayMode === 'single') {
    const picked =
      cfg.assets.find((a) => a.id === cfg.singleAssetId) ||
      cfg.assets.find((a) => a.id === cfg.selectedChartAssetId) ||
      cfg.assets[0];
    return picked ? [picked] : [];
  }
  const byCat = cfg.assets.filter((a) => cfg.showCategories.includes(a.category));
  return byCat.length > 0 ? byCat : cfg.assets.slice(0, 1);
}

export function formatAssetPriceUsd(price: number): string {
  if (!Number.isFinite(price)) return '$0.00';
  if (price >= 1000) return `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (price >= 10) return `$${price.toFixed(2)}`;
  if (price >= 0.01) return `$${price.toFixed(4)}`;
  if (price > 0) return `$${price.toFixed(6)}`;
  return '$0.00';
}

export function formatCompactUsd(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '$0';
  if (amount >= 1e12) return `$${(amount / 1e12).toFixed(2)}T`;
  if (amount >= 1e9) return `$${(amount / 1e9).toFixed(2)}B`;
  if (amount >= 1e6) return `$${(amount / 1e6).toFixed(1)}M`;
  if (amount >= 1e3) return `$${(amount / 1e3).toFixed(1)}K`;
  return `$${amount.toFixed(0)}`;
}

export function formatCirculatingSupply(supply: number, unit: string): string {
  if (!Number.isFinite(supply) || supply <= 0) return `0 ${unit}`;
  if (supply >= 1e9) return `${(supply / 1e9).toFixed(2)}B ${unit}`;
  if (supply >= 1e6) return `${(supply / 1e6).toFixed(2)}M ${unit}`;
  if (supply >= 1e3) return `${(supply / 1e3).toFixed(1)}K ${unit}`;
  return `${supply.toFixed(0)} ${unit}`;
}

export function computeAthDrawdownPct(priceUsd: number, athUsd: number): number {
  if (!Number.isFinite(priceUsd) || !Number.isFinite(athUsd) || athUsd <= 0) return 0;
  return Math.round(((priceUsd - athUsd) / athUsd) * 1000) / 10;
}

export function computeMarketRegime(
  priceUsd: number,
  athUsd: number,
  change24hPct: number
): 'bull' | 'bear' | 'neutral' {
  if (Math.abs(change24hPct) < 0.25 && athUsd > 0 && Math.abs(priceUsd - 1) < 0.15) return 'neutral';
  const drawdown = computeAthDrawdownPct(priceUsd, athUsd);
  if (change24hPct >= 0.5 && drawdown > -25) return 'bull';
  if (change24hPct <= -0.5 || drawdown <= -30) return 'bear';
  return change24hPct >= 0 ? 'bull' : 'bear';
}

export function computeOverallMarketSentiment(assets: AssetTickerItem[]): {
  regime: 'bull' | 'bear' | 'neutral';
  bullCount: number;
  bearCount: number;
  avgChange24h: number;
  totalMarketCapUsd: number;
  totalVolume24hUsd: number;
} {
  if (!assets.length) {
    return { regime: 'neutral', bullCount: 0, bearCount: 0, avgChange24h: 0, totalMarketCapUsd: 0, totalVolume24hUsd: 0 };
  }
  let bullCount = 0;
  let bearCount = 0;
  let sumChange = 0;
  let totalMarketCapUsd = 0;
  let totalVolume24hUsd = 0;

  for (const a of assets) {
    if (a.marketRegime === 'bull') bullCount++;
    else if (a.marketRegime === 'bear') bearCount++;
    sumChange += a.change24hPct;
    totalMarketCapUsd += a.marketCapUsd;
    totalVolume24hUsd += a.volume24hUsd;
  }

  const avgChange24h = Math.round((sumChange / assets.length) * 100) / 100;
  const regime = bullCount > bearCount ? 'bull' : bearCount > bullCount ? 'bear' : 'neutral';
  return { regime, bullCount, bearCount, avgChange24h, totalMarketCapUsd, totalVolume24hUsd };
}

export function getAssetCategoryLabel(cat: AssetTickerCategory): string {
  if (cat === 'crypto') return 'Crypto Assets';
  if (cat === 'bank-stablecoin') return 'Bank Stablecoins';
  return 'Bank Equities';
}

export function renderSparklineSvg(points: number[] | undefined, strokeColor: string): string {
  const pts = Array.isArray(points) && points.length >= 2 ? points : [1, 1.02, 1.01, 1.03];
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || 1;
  const w = 68;
  const h = 22;
  const coords = pts.map((p, i) => ({
    x: (i / (pts.length - 1)) * w,
    y: h - 2 - ((p - min) / span) * (h - 4),
  }));
  const smoothPath = buildSmoothSvgSplinePath(coords, 0.24, 1.5, h - 1.5);
  const safeStroke = sanitizeCssColor(strokeColor, '#10b981');
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" style="display:block;overflow:visible"><path fill="none" stroke="${safeStroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="${smoothPath}" /></svg>`;
}
