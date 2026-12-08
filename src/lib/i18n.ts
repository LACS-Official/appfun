/**
 * 轻量 i18n：中英双语字典与语言切换工具
 * 通过 data-i18n 属性标记元素，客户端切换时替换文本。
 */

export type Lang = 'zh' | 'en';

const STORAGE_KEY = 'appfun-lang';

export const dictionaries: Record<Lang, Record<string, string>> = {
  zh: {
    'nav.home': '首页',
    'nav.categories': '分类',
    'nav.ranking': '排行榜',
    'nav.favorites': '我的收藏',
    'nav.about': '关于',
    'nav.software': '软件',
    'search.placeholder': '搜索软件、工具、分类...',
    'home.badge': '精选软件库',
    'home.title': '发现好用的软件',
    'home.subtitle': '收录最新、最有趣的软件工具，提供高速下载与详细说明。',
    'home.viewAll': '查看全部',
    'software.all': '全部软件',
    'software.download': '立即获取',
    'software.loginToDownload': '登录后下载',
    'software.category': '分类',
    'software.tags': '标签',
    'software.version': '版本历史',
    'software.announcements': '相关公告',
    'software.favorite': '收藏',
    'software.favorited': '已收藏',
    'common.loading': '加载中...',
    'common.error': '加载失败',
    'common.empty': '暂无数据',
  },
  en: {
    'nav.home': 'Home',
    'nav.categories': 'Categories',
    'nav.ranking': 'Ranking',
    'nav.favorites': 'Favorites',
    'nav.about': 'About',
    'nav.software': 'Software',
    'search.placeholder': 'Search software, tools, categories...',
    'home.badge': 'Curated software library',
    'home.title': 'Discover great software',
    'home.subtitle': 'The latest and most interesting tools, with fast downloads and detailed guides.',
    'home.viewAll': 'View all',
    'software.all': 'All Software',
    'software.download': 'Get it now',
    'software.loginToDownload': 'Sign in to download',
    'software.category': 'Category',
    'software.tags': 'Tags',
    'software.version': 'Version history',
    'software.announcements': 'Announcements',
    'software.favorite': 'Favorite',
    'software.favorited': 'Favorited',
    'common.loading': 'Loading...',
    'common.error': 'Failed to load',
    'common.empty': 'No data',
  },
};

export function getLang(): Lang {
  if (typeof localStorage === 'undefined') return 'zh';
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored === 'en' ? 'en' : 'zh';
}

export function setLang(lang: Lang): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, lang);
  }
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
}

export function t(key: string, lang: Lang = getLang()): string {
  return dictionaries[lang][key] ?? dictionaries.zh[key] ?? key;
}

/** 应用当前语言到所有带 data-i18n 属性的元素 */
export function applyI18n(lang: Lang = getLang()): void {
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (key) el.textContent = t(key, lang);
  });
  document.querySelectorAll<HTMLInputElement>('[data-i18n-placeholder]').forEach((el) => {
    const key = el.dataset.i18nPlaceholder;
    if (key) el.placeholder = t(key, lang);
  });
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
}
