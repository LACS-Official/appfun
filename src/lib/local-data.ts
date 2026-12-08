/**
 * 本地用户数据工具：收藏、搜索历史、最近浏览
 * 均基于 localStorage，无需后端，配置缺失也可使用。
 */

export interface FavoriteItem {
  id: number;
  name: string;
  category?: string;
  currentVersion?: string;
  addedAt: string;
}

const KEYS = {
  favorites: 'appfun-favorites',
  searchHistory: 'appfun-search-history',
  recentViews: 'appfun-recent-views',
};

function read<T>(key: string, fallback: T): T {
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn('[local-data] 写入失败:', e);
  }
}

// ---------- 收藏 ----------
export function getFavorites(): FavoriteItem[] {
  return read<FavoriteItem[]>(KEYS.favorites, []);
}

export function isFavorite(id: number): boolean {
  return getFavorites().some((item) => item.id === id);
}

export function addFavorite(item: Omit<FavoriteItem, 'addedAt'>): FavoriteItem[] {
  const list = getFavorites();
  if (!list.some((f) => f.id === item.id)) {
    list.unshift({ ...item, addedAt: new Date().toISOString() });
    write(KEYS.favorites, list);
  }
  return list;
}

export function removeFavorite(id: number): FavoriteItem[] {
  const list = getFavorites().filter((item) => item.id !== id);
  write(KEYS.favorites, list);
  return list;
}

export function toggleFavorite(item: Omit<FavoriteItem, 'addedAt'>): boolean {
  if (isFavorite(item.id)) {
    removeFavorite(item.id);
    return false;
  }
  addFavorite(item);
  return true;
}

// ---------- 搜索历史 ----------
export function getSearchHistory(): string[] {
  return read<string[]>(KEYS.searchHistory, []);
}

export function addSearchHistory(query: string): string[] {
  const q = query.trim();
  if (!q) return getSearchHistory();
  const list = [q, ...getSearchHistory().filter((item) => item !== q)].slice(0, 10);
  write(KEYS.searchHistory, list);
  return list;
}

export function clearSearchHistory(): void {
  write(KEYS.searchHistory, []);
}

// ---------- 最近浏览 ----------
export interface RecentViewItem {
  id: number;
  name: string;
  category?: string;
  viewedAt: string;
}

export function getRecentViews(): RecentViewItem[] {
  return read<RecentViewItem[]>(KEYS.recentViews, []);
}

export function addRecentView(item: Omit<RecentViewItem, 'viewedAt'>): RecentViewItem[] {
  const list = [
    { ...item, viewedAt: new Date().toISOString() },
    ...getRecentViews().filter((v) => v.id !== item.id),
  ].slice(0, 20);
  write(KEYS.recentViews, list);
  return list;
}

export function clearRecentViews(): void {
  write(KEYS.recentViews, []);
}
