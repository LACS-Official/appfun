/**
 * 本地下载统计（静态站点无后端时的可行方案）
 * 记录每个软件的下载次数和最近下载时间到 localStorage。
 */

const KEY = 'appfun-download-stats';

export interface DownloadStat {
  count: number;
  lastDownloadAt: string;
}

export function getDownloadStats(): Record<number, DownloadStat> {
  if (typeof localStorage === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

export function recordDownload(softwareId: number): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const stats = getDownloadStats();
    const prev = stats[softwareId] || { count: 0, lastDownloadAt: '' };
    stats[softwareId] = {
      count: prev.count + 1,
      lastDownloadAt: new Date().toISOString(),
    };
    localStorage.setItem(KEY, JSON.stringify(stats));
  } catch (e) {
    console.warn('[download-stats] 记录失败:', e);
  }
}

export function getDownloadCount(softwareId: number): number {
  return getDownloadStats()[softwareId]?.count || 0;
}
