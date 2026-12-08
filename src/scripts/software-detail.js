const id = window.__SOFTWARE_ID__ || "";

  // 由于这是在浏览器中运行的脚本，我们需要直接定义这些函数而不是导入
  // API 配置
  const apiConfig = {
    baseUrl: "https://api-g.lacs.cc",
    apiKey: "", // 暂时为空，因为API测试显示不需要API Key
    timeout: 10000,
  };

  // 全局变量，用于跟踪登录状态
  let globalLoginState = false;

  // 工具函数
  function formatDate(date, options = {}) {
    const dateObj = typeof date === "string" ? new Date(date) : date;
    const defaultOptions = {
      year: "numeric",
      month: "long",
      day: "numeric",
    };
    return dateObj.toLocaleDateString("zh-CN", {
      ...defaultOptions,
      ...options,
    });
  }

  function getPriorityDownloadLink(downloadLinks) {
    if (!downloadLinks) return null;
    const priorities = [
      "official",
      "github",
      "quark",
      "pan123",
      "baidu",
      "thunder",
    ];
    for (const priority of priorities) {
      if (downloadLinks[priority]) {
        return downloadLinks[priority];
      }
    }
    if (downloadLinks.backup && downloadLinks.backup.length > 0) {
      return downloadLinks.backup[0];
    }
    return null;
  }

  // API 客户端类
  class ApiClient {
    constructor(config) {
      this.config = {
        timeout: 10000,
        ...config,
      };
    }

    async request(endpoint, options = {}) {
      const url = `${this.config.baseUrl}${endpoint}`;
      const headers = {
        "Content-Type": "application/json",
        ...options.headers,
      };

      if (this.config.apiKey) {
        headers["X-API-Key"] = this.config.apiKey;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(
        () => controller.abort(),
        this.config.timeout,
      );

      try {
        const response = await fetch(url, {
          ...options,
          headers,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        return await response.json();
      } catch (error) {
        clearTimeout(timeoutId);
        if (error.name === "AbortError") {
          throw new Error("请求超时");
        }
        throw error;
      }
    }

    async get(endpoint, params) {
      const queryString = params ? new URLSearchParams(params).toString() : "";
      const url = queryString ? `${endpoint}?${queryString}` : endpoint;
      return this.request(url);
    }

    async getSoftwareById(id) {
      return this.get(`/app/software/id/${id}`);
    }

    async getSoftwareVersions(softwareId, params) {
      return this.get(`/app/software/id/${softwareId}/versions`, params);
    }

    async getSoftwareAnnouncements(softwareId, params) {
      return this.get(`/app/software/id/${softwareId}/announcements`, params);
    }
  }

  // 初始化全局登录状态检查
  async function checkGlobalLoginStatus() {
    try {
      // 1. 尝试通过 API 检查 (服务器端 Session)
      const response = await fetch("/api/auth/status");

      if (response.ok) {
        const data = await response.json();
        globalLoginState = !!data.user;
      } else {
        globalLoginState = false;
      }

      // 无论 API 成功还是失败，如果结果是未登录，都尝试从本地存储获取状态作为备份
      // 因为 Supabase 认证信息通常存储在 localStorage 中，而 API 可能因为 Cookie 未同步而返回未登录
      if (!globalLoginState) {
        const storedLoginState = localStorage.getItem("isLoggedIn") === "true";

        // 检查是否存在 Supabase 认证相关的 localStorage 项
        let hasSupabaseToken = false;
        try {
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (
              key &&
              (key.includes("-auth-token") ||
                key.includes("supabase.auth.token") ||
                key.startsWith("sb-"))
            ) {
              const val = localStorage.getItem(key);
              // 检查是否包含有效的 token 结构
              if (val && (val.includes("access_token") || val.includes("token"))) {
                hasSupabaseToken = true;
                break;
              }
            }
          }
        } catch (e) {
          console.warn("检查本地存储失败:", e);
        }

        globalLoginState = storedLoginState || hasSupabaseToken;

        // 如果本地检测到已登录，同步到状态变量，并确保本地标识位已设置
        if (globalLoginState) {
          localStorage.setItem("isLoggedIn", "true");
        }
      }
    } catch (error) {
      console.warn("API 状态检查异常:", error);
      // 网络错误等情况下，完全依赖本地存储
      const storedLoginState = localStorage.getItem("isLoggedIn") === "true";
      
      let hasSupabaseToken = false;
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && (key.includes("-auth-token") || key.startsWith("sb-"))) {
            const val = localStorage.getItem(key);
            if (val && val.includes("token")) {
              hasSupabaseToken = true;
              break;
            }
          }
        }
      } catch (e) {
        console.error("本地状态回退检查失败:", e);
      }
      
      globalLoginState = storedLoginState || hasSupabaseToken;
    }

    updateAllDownloadButtons();
    return globalLoginState;
  }

  // 更新所有下载按钮的状态
  function updateAllDownloadButtons() {
    const downloadButtons = document.querySelectorAll("[data-download-url]");
    downloadButtons.forEach((button) => {
      const downloadText = button.querySelector(".download-text");
      const loginPromptText = button.querySelector(".login-prompt-text");

      if (globalLoginState) {
        // 已登录状态 - 显示"立即下载"
        button.classList.remove("bg-[#ff9500]", "hover:bg-[#ff9f0a]", "bg-orange-500", "hover:bg-orange-600");
        button.classList.add("bg-[#0071e3]", "hover:bg-[#0077ed]");

        if (downloadText && loginPromptText) {
          downloadText.classList.remove("hidden");
          loginPromptText.classList.add("hidden");
        }
      } else {
        // 未登录状态 - 显示"请登录后下载"
        button.classList.remove("bg-[#0071e3]", "hover:bg-[#0077ed]", "bg-blue-600", "hover:bg-blue-700");
        button.classList.add("bg-[#ff9500]", "hover:bg-[#ff9f0a]");

        if (downloadText && loginPromptText) {
          downloadText.classList.add("hidden");
          loginPromptText.classList.remove("hidden");
        }
      }
    });
  }

  // 页面加载时检查登录状态
  checkGlobalLoginStatus();

  // 初始化 API 客户端
  const apiClient = new ApiClient(apiConfig);

  let softwareData = null;
  let currentVersionFilter = "all";

  document.addEventListener("DOMContentLoaded", async () => {
    // 确保在加载详情前先获取最新的登录状态
    await checkGlobalLoginStatus();
    loadSoftwareDetails(id);
    setupEventListeners();
  });

  // 设置事件监听器
  function setupEventListeners() {
    const versionFilter = document.getElementById("version-filter");
    if (versionFilter) {
      versionFilter.addEventListener("change", (e) => {
        currentVersionFilter = e.target.value;
        loadVersions();
      });
    }
  }

  // 加载软件详情
  async function loadSoftwareDetails(id) {
    const container = document.getElementById("software-container");
    if (!container) {
      return;
    }

    try {
      const response = await apiClient.getSoftwareById(parseInt(id));
      if (response.success && response.data) {
        softwareData = response.data;
        renderSoftwareDetails(softwareData);

        // 显示其他部分
        document.getElementById("versions-section").style.display = "block";
        document.getElementById("announcements-section").style.display =
          "block";

        // 加载版本历史和公告
        loadVersions();
        loadAnnouncements();
      } else {
        throw new Error(response.message || "软件不存在");
      }
    } catch (error) {
      container.innerHTML = `
        <div class="text-center py-12">
          <div class="text-red-500 text-6xl mb-4">⚠️</div>
          <h3 class="text-lg font-medium text-gray-900 dark:text-white mb-2">加载失败</h3>
          <p class="text-gray-500 dark:text-gray-400 mb-4">${error.message || "无法加载软件信息，请稍后重试"}</p>
          <div class="space-x-4">
            <button onclick="loadSoftwareDetails(id)" class="btn btn-primary">
              重新加载
            </button>
            <a href="/" class="btn btn-outline border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">
              返回首页
            </a>
          </div>
        </div>
      `;
    }
  }

  // 渲染软件详情
  function renderSoftwareDetails(software) {
    const container = document.getElementById("software-container");
    if (!container) {
      return;
    }

    const downloadUrl =
      software.latestDownloadUrl ||
      getPriorityDownloadLink(software.versions?.[0]?.downloadLinks);
    const systemReqs = software.systemRequirements;

    container.innerHTML = `
      <!-- 面包屑导航 -->
      <nav class="flex items-center space-x-2 text-xs font-medium text-[#86868b] dark:text-[#a1a1a6] mb-6">
        <a href="/" class="hover:text-[#0071e3] dark:hover:text-[#2997ff] transition-colors">首页</a>
        <svg class="w-3 h-3 text-[#86868b] dark:text-[#6e6e73]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
        </svg>
        ${
          software.category
            ? `
          <a href="/categories/${encodeURIComponent(software.category)}" class="hover:text-[#0071e3] dark:hover:text-[#2997ff] transition-colors">${software.category}</a>
          <svg class="w-3 h-3 text-[#86868b] dark:text-[#6e6e73]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
          </svg>
        `
            : ""
        }
        <span class="text-[#1d1d1f] dark:text-[#f5f5f7] truncate max-w-xs">${software.name}</span>
      </nav>

      <!-- 软件核心 Hero 卡片 (Apple App Store 风格) -->
      <div class="rounded-3xl bg-white dark:bg-[#161617] border border-black/[0.04] dark:border-white/[0.06] shadow-apple-card p-6 sm:p-8 md:p-10 mb-8 transition-all">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div class="flex items-start sm:items-center space-x-5">
            <!-- 软件图标 -->
            <div class="flex-shrink-0">
              ${
                software.icon
                  ? `
                <img
                  src="${software.icon}"
                  alt="${software.name}"
                  class="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl sm:rounded-3xl object-cover shadow-sm bg-black/[0.02] dark:bg-white/[0.05] border border-black/[0.04] dark:border-white/[0.08]"
                />
              `
                  : `
                <div class="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl sm:rounded-3xl bg-[#f5f5f7] dark:bg-[#1c1c1e] text-[#1d1d1f] dark:text-[#f5f5f7] flex items-center justify-center text-3xl font-bold shadow-sm border border-black/[0.04] dark:border-white/[0.08]">
                  ${software.name.charAt(0)}
                </div>
              `
              }
            </div>

            <!-- 软件基本信息 -->
            <div>
              <div class="flex flex-wrap items-center gap-2 mb-1.5">
                <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
                  ${software.name}
                </h1>
                <span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-[#e8f2fc] text-[#0071e3] dark:bg-[#2997ff]/15 dark:text-[#2997ff]">
                  v${software.currentVersion}
                </span>
                ${
                  software.category
                    ? `
                  <span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-black/[0.04] text-[#515154] dark:bg-white/[0.08] dark:text-[#a1a1a6]">
                    ${software.category}
                  </span>
                `
                    : ""
                }
              </div>

              ${
                software.nameEn
                  ? `<p class="text-sm sm:text-base text-[#86868b] dark:text-[#a1a1a6] mb-3">${software.nameEn}</p>`
                  : ""
              }

              ${
                software.tags && software.tags.length > 0
                  ? `
                <div class="flex flex-wrap gap-1.5 mt-2">
                  ${software.tags
                    .map(
                      (tag) => `
                    <span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium bg-black/[0.03] text-[#515154] dark:bg-white/[0.06] dark:text-[#a1a1a6]">
                      #${tag}
                    </span>
                  `,
                    )
                    .join("")}
                </div>
              `
                  : ""
              }
            </div>
          </div>

          <!-- 操作按钮区域 (Apple Pill 按钮) -->
          <div data-detail-actions class="flex items-center flex-wrap gap-3 pt-2 md:pt-0">
            ${
              downloadUrl
                ? `
              <button
                id="main-download-button"
                class="inline-flex items-center justify-center font-medium px-8 py-3.5 rounded-full text-white text-sm shadow-sm transition-all duration-200 active:scale-[0.98] ${globalLoginState ? "bg-[#0071e3] hover:bg-[#0077ed]" : "bg-[#ff9500] hover:bg-[#ff9f0a]"}"
                data-download-url="${globalLoginState ? downloadUrl : ""}"
                data-show-login-prompt="true"
                type="button">
                <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
                </svg>
                <span class="download-text ${globalLoginState ? "" : "hidden"}">立即获取</span>
                <span class="login-prompt-text ${globalLoginState ? "hidden" : ""}">登录后下载</span>
              </button>
            `
                : ""
            }
            
            ${
              software.officialWebsite
                ? `
              <a href="${software.officialWebsite}" target="_blank" rel="noopener noreferrer" 
                 class="inline-flex items-center justify-center font-medium px-6 py-3.5 rounded-full text-sm bg-black/[0.04] hover:bg-black/[0.08] dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-[#1d1d1f] dark:text-[#f5f5f7] border border-black/[0.04] dark:border-white/[0.08] transition-all duration-200 active:scale-[0.98]">
                <svg class="w-4 h-4 mr-1.5 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path>
                </svg>
                官方网站
              </a>
            `
                : ""
            }
          </div>
        </div>
      </div>

      <!-- 详情与规格双栏布局 -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <!-- 主要内容区 (2列) -->
        <div class="lg:col-span-2 space-y-8">
          <!-- 软件介绍 -->
          <div class="rounded-3xl bg-white dark:bg-[#161617] border border-black/[0.04] dark:border-white/[0.06] shadow-apple-card p-6 sm:p-8">
            <h3 class="text-lg font-bold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7] mb-4">
              软件介绍
            </h3>
            <div class="text-sm leading-relaxed text-[#515154] dark:text-[#a1a1a6] space-y-3">
              <p class="whitespace-pre-line">${software.description || "暂无软件详细介绍"}</p>
              ${software.descriptionEn ? `<p class="mt-4 pt-4 border-t border-black/[0.04] dark:border-white/[0.06] text-[#86868b] dark:text-[#6e6e73] whitespace-pre-line">${software.descriptionEn}</p>` : ""}
            </div>
          </div>

          <!-- 系统要求 -->
          ${
            systemReqs
              ? `
            <div class="rounded-3xl bg-white dark:bg-[#161617] border border-black/[0.04] dark:border-white/[0.06] shadow-apple-card p-6 sm:p-8">
              <h3 class="text-lg font-bold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7] mb-4">
                系统要求
              </h3>
              <dl class="grid grid-cols-1 gap-4 sm:grid-cols-3">
                ${
                  systemReqs.os
                    ? `
                  <div class="p-4 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.03] dark:border-white/[0.04]">
                    <dt class="text-xs font-medium text-[#86868b] dark:text-[#6e6e73]">操作系统</dt>
                    <dd class="mt-1 text-sm font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">${Array.isArray(systemReqs.os) ? systemReqs.os.join(", ") : systemReqs.os}</dd>
                  </div>
                `
                    : ""
                }
                ${
                  systemReqs.memory
                    ? `
                  <div class="p-4 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.03] dark:border-white/[0.04]">
                    <dt class="text-xs font-medium text-[#86868b] dark:text-[#6e6e73]">运行内存</dt>
                    <dd class="mt-1 text-sm font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">${systemReqs.memory}</dd>
                  </div>
                `
                    : ""
                }
                ${
                  systemReqs.storage
                    ? `
                  <div class="p-4 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/[0.03] dark:border-white/[0.04]">
                    <dt class="text-xs font-medium text-[#86868b] dark:text-[#6e6e73]">存储空间</dt>
                    <dd class="mt-1 text-sm font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">${systemReqs.storage}</dd>
                  </div>
                `
                    : ""
                }
              </dl>
            </div>
          `
              : ""
          }
        </div>

        <!-- 侧边栏规格卡片 (1列) -->
        <div class="lg:col-span-1">
          <div class="rounded-3xl bg-white dark:bg-[#161617] border border-black/[0.04] dark:border-white/[0.06] shadow-apple-card p-6 sticky top-24">
            <h3 class="text-base font-bold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7] mb-5">
              规格信息
            </h3>
            <dl class="space-y-3.5 text-xs">
              <div class="flex items-center justify-between py-2 border-b border-black/[0.04] dark:border-white/[0.06]">
                <dt class="text-[#86868b] dark:text-[#6e6e73]">当前版本</dt>
                <dd class="font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">v${software.currentVersion}</dd>
              </div>

              ${
                software.viewCount !== undefined
                  ? `
                <div class="flex items-center justify-between py-2 border-b border-black/[0.04] dark:border-white/[0.06]">
                  <dt class="text-[#86868b] dark:text-[#6e6e73]">热度浏览</dt>
                  <dd class="font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">${software.viewCount.toLocaleString()} 次</dd>
                </div>
              `
                  : ""
              }

              ${
                software.rank
                  ? `
                <div class="flex items-center justify-between py-2 border-b border-black/[0.04] dark:border-white/[0.06]">
                  <dt class="text-[#86868b] dark:text-[#6e6e73]">热门排名</dt>
                  <dd class="font-semibold text-amber-600 dark:text-amber-400">第 ${software.rank} 名</dd>
                </div>
              `
                  : ""
              }

              ${
                software.filetype
                  ? `
                <div class="flex items-center justify-between py-2 border-b border-black/[0.04] dark:border-white/[0.06]">
                  <dt class="text-[#86868b] dark:text-[#6e6e73]">文件格式</dt>
                  <dd class="font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] font-mono">${software.filetype.toUpperCase()}</dd>
                </div>
              `
                  : ""
              }

              ${
                software.openname
                  ? `
                <div class="flex items-center justify-between py-2 border-b border-black/[0.04] dark:border-white/[0.06]">
                  <dt class="text-[#86868b] dark:text-[#6e6e73]">启动文件</dt>
                  <dd class="font-mono text-[#1d1d1f] dark:text-[#f5f5f7]">${software.openname}</dd>
                </div>
              `
                  : ""
              }

              <div class="flex items-center justify-between py-2 border-b border-black/[0.04] dark:border-white/[0.06]">
                <dt class="text-[#86868b] dark:text-[#6e6e73]">更新日期</dt>
                <dd class="text-[#1d1d1f] dark:text-[#f5f5f7]">${formatDate(software.updatedAt)}</dd>
              </div>

              <div class="flex items-center justify-between pt-2">
                <dt class="text-[#86868b] dark:text-[#6e6e73]">入库时间</dt>
                <dd class="text-[#1d1d1f] dark:text-[#f5f5f7]">${formatDate(software.createdAt)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    `;

    // 更新页面标题
    document.title = `${software.name} - APPFUN`;

    // 初始化下载按钮
    initializeDownloadButtons();

    // 收藏按钮 + 最近浏览
    setupFavoriteButton(software);
    recordRecentView(software);
  }

  // ---------- 本地用户数据：收藏与最近浏览 ----------
  const FAV_KEY = "appfun-favorites";
  const RECENT_KEY = "appfun-recent-views";

  function readLocal(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeLocal(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn("[local-data] 写入失败", e);
    }
  }

  function setupFavoriteButton(software) {
    const container = document.getElementById("software-container");
    if (!container) return;

    // 找到 Hero 卡片 header 区域，注入收藏按钮
    const header = container.querySelector("[data-detail-actions]");
    if (!header) return;

    const favorites = readLocal(FAV_KEY, []);
    const isFav = favorites.some((f) => f.id === software.id);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.favoriteBtn = String(software.id);
    btn.className =
      "inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-all " +
      (isFav
        ? "border-rose-300 bg-rose-50 text-rose-500 dark:bg-rose-500/10 dark:border-rose-500/30"
        : "border-black/10 dark:border-white/10 text-[#86868b] hover:text-rose-500 hover:border-rose-300");
    btn.innerHTML =
      '<svg class="w-4 h-4" fill="' + (isFav ? "currentColor" : "none") + '" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"></path></svg>' +
      "<span>" + (isFav ? "已收藏" : "收藏") + "</span>";
    btn.addEventListener("click", () => {
      const current = readLocal(FAV_KEY, []);
      const exists = current.some((f) => f.id === software.id);
      const next = exists
        ? current.filter((f) => f.id !== software.id)
        : [{ id: software.id, name: software.name, category: software.category, currentVersion: software.currentVersion, addedAt: new Date().toISOString() }, ...current];
      writeLocal(FAV_KEY, next);
      const nowFav = !exists;
      btn.className =
        "inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-all " +
        (nowFav
          ? "border-rose-300 bg-rose-50 text-rose-500 dark:bg-rose-500/10 dark:border-rose-500/30"
          : "border-black/10 dark:border-white/10 text-[#86868b] hover:text-rose-500 hover:border-rose-300");
      btn.querySelector("svg").setAttribute("fill", nowFav ? "currentColor" : "none");
      btn.querySelector("span").textContent = nowFav ? "已收藏" : "收藏";
    });
    header.appendChild(btn);
  }

  function recordRecentView(software) {
    const item = {
      id: software.id,
      name: software.name,
      category: software.category,
      viewedAt: new Date().toISOString(),
    };
    const list = [item, ...readLocal(RECENT_KEY, []).filter((v) => v.id !== software.id)].slice(0, 20);
    writeLocal(RECENT_KEY, list);
  }

  // 加载版本历史
  async function loadVersions() {
    const container = document.getElementById("versions-container");
    if (!container || !softwareData) return;

    container.innerHTML = `
      <div class="flex justify-center py-8">
        <div class="animate-spin w-6 h-6 border-2 border-[#0071e3] border-t-transparent rounded-full"></div>
      </div>
    `;

    try {
      const params = {
        page: 1,
        limit: 10,
        sortBy: "releaseDate",
        sortOrder: "desc",
      };

      if (currentVersionFilter !== "all") {
        params.versionType = currentVersionFilter;
      }

      const response = await apiClient.getSoftwareVersions(
        softwareData.id,
        params,
      );

      if (response.success && response.data) {
        const versions = response.data.versions || response.data;

        if (versions.length === 0) {
          container.innerHTML = `
            <div class="text-center py-10 rounded-3xl bg-white dark:bg-[#161617] border border-black/[0.04] dark:border-white/[0.06]">
              <p class="text-xs text-[#86868b] dark:text-[#a1a1a6]">暂无符合条件的版本历史</p>
            </div>
          `;
          return;
        }

        container.innerHTML = `
          <div class="space-y-4">
            ${versions
              .map(
                (version) => `
              <div class="bg-white dark:bg-[#161617] rounded-3xl border border-black/[0.04] dark:border-white/[0.06] shadow-apple-card hover:shadow-apple-card-hover transition-all duration-200 p-6">
                <div class="flex items-start justify-between mb-3">
                  <div>
                    <h4 class="text-base font-bold text-[#1d1d1f] dark:text-[#f5f5f7]">v${version.version}</h4>
                    <p class="text-xs text-[#86868b] dark:text-[#6e6e73] mt-0.5">${formatDate(version.releaseDate)}</p>
                  </div>
                  <div class="flex items-center space-x-2">
                    <span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      version.versionType === "release"
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : version.versionType === "beta"
                          ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                          : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                    }">
                      ${
                        version.versionType === "release"
                          ? "正式版"
                          : version.versionType === "beta"
                            ? "测试版"
                            : "内测版"
                      }
                    </span>
                    ${
                      version.isStable
                        ? `
                      <span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-[#e8f2fc] text-[#0071e3] dark:bg-[#2997ff]/15 dark:text-[#2997ff]">
                        稳定版
                      </span>
                    `
                        : ""
                    }
                  </div>
                </div>
                
                ${
                  version.releaseNotes
                    ? `
                  <div class="mt-3 pt-3 border-t border-black/[0.04] dark:border-white/[0.06]">
                    <h5 class="text-xs font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] mb-1.5">更新日志</h5>
                    <p class="text-xs leading-relaxed text-[#515154] dark:text-[#a1a1a6] whitespace-pre-line">${version.releaseNotes}</p>
                  </div>
                `
                    : ""
                }
              </div>
            `,
              )
              .join("")}
          </div>
        `;
      }
    } catch {
      container.innerHTML = `
        <div class="text-center py-8">
          <p class="text-xs text-rose-500">版本历史加载失败，请稍后重试</p>
        </div>
      `;
    }
  }

  // 加载公告
  async function loadAnnouncements() {
    const container = document.getElementById("announcements-container");
    if (!container || !softwareData) return;

    try {
      const response = await apiClient.getSoftwareAnnouncements(
        softwareData.id,
        {
          page: 1,
          limit: 5,
          isPublished: true,
          sortBy: "publishedAt",
          sortOrder: "desc",
        },
      );

      if (response.success && response.data) {
        const announcements = response.data.announcements || response.data;

        if (announcements.length === 0) {
          container.innerHTML = `
            <div class="text-center py-10 rounded-3xl bg-white dark:bg-[#161617] border border-black/[0.04] dark:border-white/[0.06]">
              <p class="text-xs text-[#86868b] dark:text-[#a1a1a6]">暂无相关公告</p>
            </div>
          `;
          return;
        }

        container.innerHTML = `
          <div class="space-y-4">
            ${announcements
              .map(
                (announcement) => `
              <div class="bg-white dark:bg-[#161617] rounded-3xl border border-black/[0.04] dark:border-white/[0.06] shadow-apple-card p-6">
                <div class="flex items-start justify-between mb-3">
                  <h4 class="text-base font-bold text-[#1d1d1f] dark:text-[#f5f5f7]">${announcement.title}</h4>
                  <div class="flex items-center space-x-2">
                    <span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      announcement.type === "security"
                        ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                        : announcement.type === "update"
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : announcement.type === "maintenance"
                            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                            : "bg-[#0071e3]/10 text-[#0071e3] dark:bg-[#2997ff]/15 dark:text-[#2997ff]"
                    }">
                      ${
                        announcement.type === "security"
                          ? "安全公告"
                          : announcement.type === "update"
                            ? "更新通知"
                            : announcement.type === "maintenance"
                              ? "维护通知"
                              : announcement.type === "feature"
                                ? "功能介绍"
                                : announcement.type === "bugfix"
                                  ? "修复通知"
                                  : "公告"
                      }
                    </span>
                    <span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      announcement.priority === "urgent"
                        ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                        : announcement.priority === "high"
                          ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                          : "bg-black/[0.04] text-[#515154] dark:bg-white/[0.08] dark:text-[#a1a1a6]"
                    }">
                      ${
                        announcement.priority === "urgent"
                          ? "紧急"
                          : announcement.priority === "high"
                            ? "高优"
                            : "普通"
                      }
                    </span>
                  </div>
                </div>
                
                <p class="text-xs leading-relaxed text-[#515154] dark:text-[#a1a1a6] mb-4">${announcement.content}</p>
                
                <div class="flex items-center justify-between text-[11px] text-[#86868b] dark:text-[#6e6e73] pt-3 border-t border-black/[0.04] dark:border-white/[0.06]">
                  <span>${formatDate(announcement.publishedAt)}</span>
                  ${announcement.version ? `<span>适用版本: v${announcement.version}</span>` : ""}
                </div>
              </div>
            `,
              )
              .join("")}
          </div>
        `;
      }
    } catch (error) {
      console.error("加载公告失败:", error);
      container.innerHTML = `
        <div class="text-center py-8">
          <p class="text-red-600 dark:text-red-400">加载失败，请稍后重试</p>
        </div>
      `;
    }
  }

  // 初始化下载按钮
  function initializeDownloadButtons() {
    // 直接初始化，不再依赖authManager
    initDownloadButtonsWithModules();

    // 确保主下载按钮正确初始化
    const mainDownloadButton = document.getElementById("main-download-button");
    if (mainDownloadButton) {
      updateAllDownloadButtons();
    }
  }

  function initDownloadButtonsWithModules() {
    // 下载按钮管理器类
    class DownloadButtonManager {
      constructor(button) {
        this.button = button;
        this.downloadUrl = button.dataset.downloadUrl || "";
        this.downloadText = button.querySelector(".download-text");
        this.loginPromptText = button.querySelector(".login-prompt-text");
        this.showLoginPrompt = button.dataset.showLoginPrompt === "true";
        this.isLoggedIn = false;
        this.softwareData = null; // 存储软件数据

        this.init();
      }

      async init() {
        // 绑定点击事件
        this.button.addEventListener("click", (e) => this.handleClick(e));

        // 获取软件数据
        await this.fetchSoftwareData();

        // 检查用户登录状态
        await this.checkAuthStatus();

        // 监听页面可见性变化，当用户从登录页面返回时更新状态
        document.addEventListener("visibilitychange", () => {
          if (!document.hidden) {
            this.checkAuthStatus();
          }
        });

        // 定期检查登录状态（每30秒）
        setInterval(() => {
          this.checkAuthStatus();
        }, 30000);
      }

      async fetchSoftwareData() {
        try {
          const apiClient = new ApiClient(apiConfig);
          const response = await apiClient.getSoftwareById(parseInt(id));

          if (response.success && response.data) {
            this.softwareData = response.data;

            // 获取最新版本的下载链接
            if (
              this.softwareData.versions &&
              this.softwareData.versions.length > 0
            ) {
              // 按发布日期排序，获取最新版本
              const sortedVersions = [...this.softwareData.versions].sort(
                (a, b) =>
                  new Date(b.releaseDate).getTime() -
                  new Date(a.releaseDate).getTime(),
              );
              const latestVersion = sortedVersions[0];

              if (latestVersion.downloadLinks) {
                const priorityLink = getPriorityDownloadLink(
                  latestVersion.downloadLinks,
                );
                if (priorityLink) {
                  this.downloadUrl = priorityLink;
                }
              }
            } else if (this.softwareData.latestDownloadUrl) {
              // 如果没有版本列表但有最新下载链接，使用它
              this.downloadUrl = this.softwareData.latestDownloadUrl;
            }
          }
        } catch (error) {
          console.error("获取软件数据失败:", error);
        }
      }

      // 获取软件版本详情API调用
      async fetchSoftwareVersions() {
        try {
          const apiClient = new ApiClient(apiConfig);
          const response = await apiClient.getSoftwareVersions(parseInt(id), {
            page: 1,
            limit: 10,
            sortBy: "releaseDate",
            sortOrder: "desc",
          });

          if (response.success && response.data && response.data.length > 0) {
            // 返回按发布日期排序的版本列表
            return response.data.sort(
              (a, b) =>
                new Date(b.releaseDate).getTime() -
                new Date(a.releaseDate).getTime(),
            );
          }
          return [];
        } catch (error) {
          console.error("获取软件版本失败:", error);
          return [];
        }
      }

      async checkAuthStatus() {
        try {
          // 使用全局登录状态检查函数
          await checkGlobalLoginStatus();
          this.isLoggedIn = globalLoginState;
          this.updateButtonState();
        } catch (error) {
          console.error("检查登录状态失败:", error);
          this.isLoggedIn = false;
          this.updateButtonState();
        }
      }

      async checkAuthStatusWithFetch() {
        try {
          const response = await fetch("/api/auth/status");
          if (response.ok) {
            const data = await response.json();
            this.isLoggedIn = !!data.user;
          } else {
            this.isLoggedIn = false;
          }
        } catch (error) {
          console.error("检查登录状态失败:", error);
          this.isLoggedIn = false;
        }
      }

      updateButtonState() {
        if (this.showLoginPrompt) {
          // 根据登录状态更新按钮状态
          if (this.isLoggedIn) {
            // 已登录状态 - 显示"立即下载"
            this.button.classList.remove(
              "bg-orange-500",
              "hover:bg-orange-600",
            );
            this.button.classList.add("bg-blue-600", "hover:bg-blue-700");

            if (this.downloadText && this.loginPromptText) {
              this.downloadText.classList.remove("hidden");
              this.loginPromptText.classList.add("hidden");
            }
          } else {
            // 未登录状态 - 显示"请登录后下载"
            this.button.classList.remove("bg-blue-600", "hover:bg-blue-700");
            this.button.classList.add("bg-orange-500", "hover:bg-orange-600");

            if (this.downloadText && this.loginPromptText) {
              this.downloadText.classList.add("hidden");
              this.loginPromptText.classList.remove("hidden");
            }
          }
        } else {
          // 如果不需要登录提示，保持默认状态
          this.button.classList.add("bg-blue-600", "hover:bg-blue-700");

          if (this.downloadText && this.loginPromptText) {
            this.downloadText.classList.remove("hidden");
            this.loginPromptText.classList.add("hidden");
          }
        }

        this.button.disabled = false;
      }

      handleClick(event) {
        event.preventDefault();

        if (this.showLoginPrompt && !this.isLoggedIn) {
          // 未登录时跳转到登录页面
          window.location.href = "/auth/login";
        } else {
          // 已登录时显示下载弹窗
          this.showDownloadModal();
        }
      }

      async showDownloadModal() {
        // 创建弹窗
        const modal = document.createElement("div");
        modal.className =
          "fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 modal-backdrop";
        modal.onclick = (e) => {
          if (e.target === modal) {
            modal.remove();
          }
        };

        // 弹窗内容
        const modalContent = document.createElement("div");
        modalContent.className =
          "bg-white dark:bg-gray-800 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 max-w-md w-full p-6 modal-content border-animate";

        // 弹窗头部
        const modalHeader = document.createElement("div");
        modalHeader.className = "flex justify-between items-center mb-4";

        const title = document.createElement("h3");
        title.className = "text-lg font-semibold text-gray-900 dark:text-white";
        title.textContent = "下载软件";

        const closeButton = document.createElement("button");
        closeButton.className =
          "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200";
        closeButton.innerHTML =
          '<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>';
        closeButton.onclick = () => modal.remove();

        modalHeader.appendChild(title);
        modalHeader.appendChild(closeButton);

        // 弹窗内容
        const modalBody = document.createElement("div");
        modalBody.className = "mb-4";

        // 软件信息
        if (this.softwareData) {
          const softwareName = document.createElement("h4");
          softwareName.className =
            "text-md font-medium text-gray-900 dark:text-white mb-2";
          softwareName.textContent = this.softwareData.name || "软件";
          modalBody.appendChild(softwareName);

          // 版本信息
          const versionInfo = document.createElement("p");
          versionInfo.className =
            "text-sm text-gray-600 dark:text-gray-400 mb-3";

          // 先显示加载状态
          versionInfo.textContent = "正在获取下载链接...";
          modalBody.appendChild(versionInfo);

          // 下载链接选项容器
          const linksContainer = document.createElement("div");
          linksContainer.className = "grid grid-cols-1 gap-2 mb-4 hidden";
          modalBody.appendChild(linksContainer);

          // 当前选中的链接 - 移到try-catch外部，确保整个方法都能访问
          // let selectedLink = this.downloadUrl;

          try {
            // 调用版本API获取完整的版本信息
            const versions = await this.fetchSoftwareVersions();
            let latestVersion = this.softwareData.currentVersion;
            let downloadLinks = {};

            if (versions && versions.length > 0) {
              // 使用API返回的最新版本信息
              const latestVersionData = versions[0];
              latestVersion = latestVersionData.version;

              // 获取API返回的完整下载链接
              if (latestVersionData.downloadLinks) {
                downloadLinks = latestVersionData.downloadLinks;
              }
            } else if (
              this.softwareData.versions &&
              this.softwareData.versions.length > 0
            ) {
              // 降级使用软件详情中的版本信息
              const sortedVersions = [...this.softwareData.versions].sort(
                (a, b) =>
                  new Date(b.releaseDate).getTime() -
                  new Date(a.releaseDate).getTime(),
              );
              latestVersion = sortedVersions[0].version;

              if (sortedVersions[0].downloadLinks) {
                downloadLinks = sortedVersions[0].downloadLinks;
              }
            }

            // 更新版本信息显示
            versionInfo.textContent = `最新版本: v${latestVersion || "未知"}`;

            // 更新时间
            if (this.softwareData.updatedAt) {
              const releaseDate = document.createElement("p");
              releaseDate.className = "text-xs text-gray-500 mb-3";
              releaseDate.textContent = `更新时间: ${formatDate(this.softwareData.updatedAt)}`;
              modalBody.insertBefore(releaseDate, versionInfo.nextSibling);
            }

            // 下载链接选择标签
            const linksLabel = document.createElement("p");
            linksLabel.className = "text-gray-700 mb-2 font-medium";
            linksLabel.textContent = "选择下载渠道:";
            modalBody.insertBefore(linksLabel, linksContainer);

            // 下载渠道配置，使用更直观的图标和颜色标识，增加URL匹配规则和优先级
            const linkTypes = {
              official: {
                name: "官方下载",
                icon: "🏢",
                color: "bg-blue-100 border-blue-200",
                priority: 1,
              },
              baidu: {
                name: "百度网盘",
                icon: "📁",
                color: "bg-blue-50 border-blue-100",
                regex: /pan\.baidu\.com/,
                priority: 2,
              },
              quark: {
                name: "夸克网盘",
                icon: "⚡",
                color: "bg-purple-50 border-purple-100",
                regex: /pan\.quark\.cn/,
                priority: 3,
              },
              thunderPan: {
                name: "迅雷网盘",
                icon: "💨",
                color: "bg-orange-50 border-orange-100",
                regex: /kuai\.xunlei\.com/,
                priority: 4,
              },
              pan123: {
                name: "123网盘",
                icon: "🔗",
                color: "bg-green-50 border-green-100",
                regex: /123pan\.com/,
                priority: 5,
              },
              github: {
                name: "GitHub",
                icon: "🐙",
                color: "bg-gray-50 border-gray-200",
                regex: /github\.com/,
                priority: 6,
              },
              thunder: {
                name: "迅雷",
                icon: "⚡",
                color: "bg-red-50 border-red-100",
                regex: /thunder:|xunlei:/,
                priority: 7,
              },
            };

            // 合并直接的downloadUrl到downloadLinks对象
            if (
              this.downloadUrl &&
              !Object.values(downloadLinks).some(
                (link) =>
                  link === this.downloadUrl ||
                  (Array.isArray(link) && link.includes(this.downloadUrl)),
              )
            ) {
              // 自动识别链接类型
              let matchedType = "official"; // 默认类型
              let highestPriorityMatch = Infinity;

              Object.entries(linkTypes).forEach(
                ([key, { regex, priority }]) => {
                  if (
                    regex &&
                    regex.test(this.downloadUrl) &&
                    priority < highestPriorityMatch
                  ) {
                    matchedType = key;
                    highestPriorityMatch = priority;
                  }
                },
              );

              // 如果没有匹配到具体类型，使用官方下载
              downloadLinks[matchedType] = this.downloadUrl;
            }

            // 按优先级排序下载渠道
            const sortedLinkTypes = Object.entries(linkTypes).sort(
              (a, b) => a[1].priority - b[1].priority,
            );

            // 创建链接选项 - 改为按钮形式
            sortedLinkTypes.forEach(([key, { name, icon, color }]) => {
              if (downloadLinks[key] && downloadLinks[key].trim()) {
                // 处理可能是数组的备份链接
                const links = Array.isArray(downloadLinks[key])
                  ? downloadLinks[key]
                  : [downloadLinks[key]];

                links.forEach((link, index) => {
                  if (link && link.trim()) {
                    const linkButton = document.createElement("button");
                    linkButton.className = `flex items-center p-3 border rounded-md cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-200 ${color} w-full justify-between text-left mb-2 btn-animate card-hover`;
                    linkButton.title = `点击跳转到${name}`;

                    // 添加悬停动画效果
                    linkButton.style.transform = "scale(1)";
                    linkButton.style.transition =
                      "transform 0.2s ease, box-shadow 0.2s ease";
                    linkButton.addEventListener("mouseenter", () => {
                      linkButton.style.transform = "scale(1.01)";
                      linkButton.style.boxShadow =
                        "0 2px 8px rgba(0, 0, 0, 0.1)";
                    });
                    linkButton.addEventListener("mouseleave", () => {
                      linkButton.style.transform = "scale(1)";
                      linkButton.style.boxShadow = "none";
                    });

                    // 点击事件 - 直接在新标签页打开链接
                    linkButton.onclick = () => {
                      window.open(link, "_blank", "noopener,noreferrer");

                      // 触发下载事件
                      window.dispatchEvent(
                        new CustomEvent("downloadStarted", {
                          detail: { url: link },
                        }),
                      );
                    };

                    const linkName = document.createElement("div");
                    linkName.className = "flex items-center";
                    linkName.innerHTML = `<span class="mr-2">${icon}</span>${name}${links.length > 1 ? ` <span class="text-xs bg-gray-200 text-gray-700 px-1.5 py-0.5 rounded-full">备用${index + 1}</span>` : ""}`;

                    const openIcon = document.createElement("span");
                    openIcon.className = "ml-auto text-gray-400";
                    openIcon.innerHTML =
                      '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path></svg>';

                    linkButton.appendChild(linkName);
                    linkButton.appendChild(openIcon);

                    linksContainer.appendChild(linkButton);
                  }
                });
              }
            });

            // 显示链接容器
            linksContainer.classList.remove("hidden");

            // 如果没有找到任何下载链接，显示默认链接
            if (linksContainer.children.length === 0 && this.downloadUrl) {
              const defaultLinkButton = document.createElement("button");
              defaultLinkButton.className =
                "flex items-center p-3 border rounded-md cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors bg-gray-50 dark:bg-gray-700 w-full justify-between text-left mb-2 btn-animate card-hover";
              defaultLinkButton.title = "点击跳转到默认下载链接";

              // 添加悬停动画效果
              defaultLinkButton.style.transform = "scale(1)";
              defaultLinkButton.style.transition =
                "transform 0.2s ease, box-shadow 0.2s ease";
              defaultLinkButton.addEventListener("mouseenter", () => {
                defaultLinkButton.style.transform = "scale(1.01)";
                defaultLinkButton.style.boxShadow =
                  "0 2px 8px rgba(0, 0, 0, 0.1)";
              });
              defaultLinkButton.addEventListener("mouseleave", () => {
                defaultLinkButton.style.transform = "scale(1)";
                defaultLinkButton.style.boxShadow = "none";
              });

              // 点击事件 - 直接在新标签页打开链接
              defaultLinkButton.onclick = () => {
                window.open(this.downloadUrl, "_blank", "noopener,noreferrer");

                // 触发下载事件
                window.dispatchEvent(
                  new CustomEvent("downloadStarted", {
                    detail: { url: this.downloadUrl },
                  }),
                );
              };

              const linkName = document.createElement("div");
              linkName.className = "flex items-center";
              linkName.innerHTML = '<span class="mr-2">📥</span>默认下载';

              const openIcon = document.createElement("span");
              openIcon.className = "ml-auto text-gray-400";
              openIcon.innerHTML =
                '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path></svg>';

              defaultLinkButton.appendChild(linkName);
              defaultLinkButton.appendChild(openIcon);

              linksContainer.appendChild(defaultLinkButton);
            }

            // 处理无链接情况
            if (linksContainer.children.length === 0 && !this.downloadUrl) {
              const noLinkMessage = document.createElement("p");
              noLinkMessage.className =
                "text-gray-500 dark:text-gray-400 text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-md";
              noLinkMessage.textContent = "暂无可下载链接";
              linksContainer.appendChild(noLinkMessage);
            }
          } catch (error) {
            console.error("获取下载链接失败:", error);
            // 显示错误信息
            const errorMessage = document.createElement("p");
            errorMessage.className =
              "text-red-500 dark:text-red-400 text-sm mt-2";
            errorMessage.textContent = "获取下载链接失败，请稍后再试";
            modalBody.appendChild(errorMessage);

            // 降级使用原有数据
            if (
              this.softwareData.versions &&
              this.softwareData.versions.length > 0
            ) {
              // 按发布日期排序，获取最新版本
              const sortedVersions = [...this.softwareData.versions].sort(
                (a, b) =>
                  new Date(b.releaseDate).getTime() -
                  new Date(a.releaseDate).getTime(),
              );
              const latestVersion = sortedVersions[0].version;
              versionInfo.textContent = `最新版本: v${latestVersion || "未知"}`;

              // 显示下载链接选择区域
              linksContainer.classList.remove("hidden");

              // 如果有降级可用的下载链接，显示它们
              if (sortedVersions[0].downloadLinks) {
                const downloadLinks = sortedVersions[0].downloadLinks;
                // 这里可以复用之前的链接创建逻辑
                // 为简化，我们直接显示默认链接
                if (Object.values(downloadLinks).length > 0) {
                  const defaultLinkKey = Object.keys(downloadLinks)[0];
                  const defaultLink = downloadLinks[defaultLinkKey];
                  const defaultLinkButton = document.createElement("button");
                  defaultLinkButton.className =
                    "flex items-center p-3 border rounded-md cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors bg-gray-50 dark:bg-gray-700 w-full justify-between text-left mb-2 btn-animate card-hover";
                  defaultLinkButton.title = "点击跳转到下载链接";

                  // 添加悬停动画效果
                  defaultLinkButton.style.transform = "scale(1)";
                  defaultLinkButton.style.transition =
                    "transform 0.2s ease, box-shadow 0.2s ease";
                  defaultLinkButton.addEventListener("mouseenter", () => {
                    defaultLinkButton.style.transform = "scale(1.01)";
                    defaultLinkButton.style.boxShadow =
                      "0 2px 8px rgba(0, 0, 0, 0.1)";
                  });
                  defaultLinkButton.addEventListener("mouseleave", () => {
                    defaultLinkButton.style.transform = "scale(1)";
                    defaultLinkButton.style.boxShadow = "none";
                  });

                  // 点击事件 - 直接在新标签页打开链接
                  defaultLinkButton.onclick = () => {
                    window.open(defaultLink, "_blank", "noopener,noreferrer");

                    // 触发下载事件
                    window.dispatchEvent(
                      new CustomEvent("downloadStarted", {
                        detail: { url: defaultLink },
                      }),
                    );
                  };

                  const linkName = document.createElement("div");
                  linkName.className = "flex items-center";
                  linkName.innerHTML = `<span class="mr-2">📥</span>${defaultLinkKey === "official" ? "官方下载" : "下载链接"}`;

                  const openIcon = document.createElement("span");
                  openIcon.className = "ml-auto text-gray-400";
                  openIcon.innerHTML =
                    '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path></svg>';

                  defaultLinkButton.appendChild(linkName);
                  defaultLinkButton.appendChild(openIcon);

                  linksContainer.appendChild(defaultLinkButton);
                }
              }
            }
          }

          // 弹窗底部按钮
          const modalFooter = document.createElement("div");
          modalFooter.className = "flex justify-center";

          const closeButton = document.createElement("button");
          closeButton.className =
            "px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors flex items-center justify-center";
          closeButton.textContent = "关闭";
          closeButton.onclick = () => modal.remove();

          modalFooter.appendChild(closeButton);

          // 组装弹窗
          modalContent.appendChild(modalHeader);
          modalContent.appendChild(modalBody);
          modalContent.appendChild(modalFooter);
          modal.appendChild(modalContent);

          // 添加到文档
          document.body.appendChild(modal);
        }
      }
    }

    // 初始化所有下载按钮
    const downloadButtons = document.querySelectorAll("[data-download-url]");
    downloadButtons.forEach((button) => {
      new DownloadButtonManager(button);
    });

    // 为动态添加的按钮提供初始化函数
    window.initializeDownloadButton = (button) => {
      new DownloadButtonManager(button);
    };
  }

  // 全局函数，供按钮调用
  window.loadSoftwareDetails = (id) => loadSoftwareDetails(id);