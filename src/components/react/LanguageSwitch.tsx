import { useEffect, useState } from 'react';

type Lang = 'zh' | 'en';

export default function LanguageSwitch() {
  const [lang, setLangState] = useState<Lang>('zh');

  useEffect(() => {
    const stored = localStorage.getItem('appfun-lang');
    const initial = stored === 'en' ? 'en' : 'zh';
    setLangState(initial);
    applyI18nClient(initial);
  }, []);

  function applyI18nClient(next: Lang) {
    const dict: Record<string, Record<string, string>> = {
      zh: {
        'nav.home': '首页', 'nav.categories': '分类', 'nav.ranking': '排行榜',
        'nav.favorites': '我的收藏', 'nav.about': '关于', 'nav.software': '软件',
        'search.placeholder': '搜索软件、工具、分类...',
        'home.badge': '精选软件库', 'home.title': '发现好用的软件',
        'home.subtitle': '收录最新、最有趣的软件工具，提供高速下载与详细说明。',
        'home.viewAll': '查看全部', 'software.all': '全部软件',
      },
      en: {
        'nav.home': 'Home', 'nav.categories': 'Categories', 'nav.ranking': 'Ranking',
        'nav.favorites': 'Favorites', 'nav.about': 'About', 'nav.software': 'Software',
        'search.placeholder': 'Search software, tools, categories...',
        'home.badge': 'Curated software library', 'home.title': 'Discover great software',
        'home.subtitle': 'The latest and most interesting tools, with fast downloads and detailed guides.',
        'home.viewAll': 'View all', 'software.all': 'All Software',
      },
    };
    document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (key && dict[next][key]) el.textContent = dict[next][key];
    });
    document.querySelectorAll<HTMLInputElement>('[data-i18n-placeholder]').forEach((el) => {
      const key = el.dataset.i18nPlaceholder;
      if (key && dict[next][key]) el.placeholder = dict[next][key];
    });
    document.documentElement.lang = next === 'zh' ? 'zh-CN' : 'en';
  }

  function toggle() {
    const next: Lang = lang === 'zh' ? 'en' : 'zh';
    setLangState(next);
    localStorage.setItem('appfun-lang', next);
    applyI18nClient(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      title={lang === 'zh' ? 'Switch to English' : '切换到中文'}
      className="px-3 py-1.5 rounded-full text-[12px] font-semibold text-[#515154] dark:text-[#a1a1a6] hover:bg-black/[0.04] dark:hover:bg-white/[0.08] transition-all"
    >
      {lang === 'zh' ? 'EN' : '中文'}
    </button>
  );
}
