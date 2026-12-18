import type { AnalyticsSnapshot } from '../types/cms';

/**
 * Pure helper that zeroes Static Delivery Analytics traffic counters
 * while preserving the 14-day timeline labels, route list, and real disk storage stats.
 */
export function resetStaticDeliveryAnalytics(analytics: AnalyticsSnapshot): AnalyticsSnapshot {
  const dailyViews = Array.isArray(analytics?.dailyViews)
    ? analytics.dailyViews.map((entry) => ({
        ...entry,
        views: 0,
        visitors: 0,
        staticHits: 0,
      }))
    : [];

  const topPages = Array.isArray(analytics?.topPages)
    ? analytics.topPages.map((page) => ({
        ...page,
        views: 0,
      }))
    : [];

  return {
    dailyViews,
    topPages,
    storageStats: analytics?.storageStats
      ? {
          ...analytics.storageStats,
          monthlyFolders: Array.isArray(analytics.storageStats.monthlyFolders)
            ? analytics.storageStats.monthlyFolders.map((f) => ({ ...f }))
            : [],
        }
      : {
          rawBytes: 0,
          compressedBytes: 0,
          savingsPercent: 0,
          monthlyFolders: [],
          estimatedMemoryMb: 0,
        },
  };
}

export function getAnalyticsTrafficTotals(analytics: AnalyticsSnapshot): {
  totalViews: number;
  totalVisitors: number;
  totalStaticHits: number;
  totalTopPageViews: number;
  hasTraffic: boolean;
} {
  const daily = Array.isArray(analytics?.dailyViews) ? analytics.dailyViews : [];
  const pages = Array.isArray(analytics?.topPages) ? analytics.topPages : [];
  const totalViews = daily.reduce((sum, d) => sum + (Number(d.views) || 0), 0);
  const totalVisitors = daily.reduce((sum, d) => sum + (Number(d.visitors) || 0), 0);
  const totalStaticHits = daily.reduce((sum, d) => sum + (Number(d.staticHits) || 0), 0);
  const totalTopPageViews = pages.reduce((sum, p) => sum + (Number(p.views) || 0), 0);
  return {
    totalViews,
    totalVisitors,
    totalStaticHits,
    totalTopPageViews,
    hasTraffic: totalViews > 0 || totalVisitors > 0 || totalStaticHits > 0 || totalTopPageViews > 0,
  };
}
