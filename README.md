# APPFUN

基于 Astro 框架和 LACS API 构建的现代化APPFUN，提供软件发布、管理、下载和激活码管理等功能。

## ✨ 特性

- 🚀 **现代化技术栈**: 基于 Astro + React + TypeScript + Tailwind CSS
- 📦 **软件浏览**: 完整的软件信息展示，包括版本历史、下载链接等
- 🏷️ **分类标签**: 灵活的分类和标签系统，便于软件发现
- 🔍 **智能搜索**: 支持按名称、分类、标签等多种方式搜索
- 📱 **响应式设计**: 完美适配桌面和移动设备
- 🌐 **API 集成**: 基于 LACS API 的软件浏览服务

## 🛠️ 技术栈

- **前端框架**: [Astro](https://astro.build/) - 现代静态站点生成器
- **UI 组件**: [React](https://reactjs.org/) - 交互式组件开发
- **类型安全**: [TypeScript](https://www.typescriptlang.org/) - 类型安全的 JavaScript
- **样式框架**: [Tailwind CSS](https://tailwindcss.com/) - 实用优先的 CSS 框架
- **API 客户端**: 自定义 API 客户端，支持 LACS API 所有端点

## 📋 页面功能

### 🏠 首页
- 展示特色和最新软件
- 全局搜索功能
- 软件分类快速导航
- 平台统计信息展示

### 📂 分类页面
- 按分类浏览软件
- 分类统计信息
- 最近更新的软件展示
- 热门标签展示

### 🏷️ 标签页面
- 标签云展示
- 按标签筛选软件
- 标签使用统计
- 搜索历史记录

### 📄 软件详情页面
- 完整的软件信息展示
- 版本历史和下载链接
- 相关公告和通知
- 系统要求说明

### 🔍 搜索页面
- 智能搜索功能
- 搜索结果高亮
- 筛选和排序选项
- 搜索历史和热门搜索

### ℹ️ 关于页面
- 平台介绍和功能说明
- 技术栈展示
- 联系方式和支持信息

## 🚀 快速开始

### 环境要求

- Node.js 18+ 
- npm 或 yarn 或 pnpm

### 安装步骤

1. **克隆项目**
   ```bash
   git clone <repository-url>
   cd software-management-app
   ```

2. **安装依赖**
   ```bash
   npm install
   # 或
   yarn install
   # 或
   pnpm install
   ```

3. **配置环境变量**
   ```bash
   cp .env.example .env
   ```
   
   编辑 `.env` 文件，配置以下变量：
   ```env
   VITE_API_BASE_URL=https://api-g.lacs.cc
   VITE_API_KEY=your-api-key-here
   VITE_APP_TITLE=APPFUN
   VITE_APP_DESCRIPTION=APPFUN - 有趣软件库 (appfun.lacs.cc)
   ```

4. **启动开发服务器**
   ```bash
   npm run dev
   # 或
   yarn dev
   # 或
   pnpm dev
   ```

5. **访问应用**

   打开浏览器访问 `http://localhost:3000`

## 📦 构建部署

### 构建生产版本

```bash
npm run build
# 或
yarn build
# 或
pnpm build
```

### 预览构建结果

```bash
npm run preview
# 或
yarn preview
# 或
pnpm preview
```

### 部署选项

项目构建后会生成静态文件，可以部署到任何静态托管服务：

- **Vercel**: 推荐，支持 Astro 开箱即用
- **Netlify**: 优秀的静态站点托管
- **GitHub Pages**: 免费的静态站点托管
- **Cloudflare Pages**: 快速的全球 CDN

## 🔧 配置说明

### API 配置

在 `src/lib/config.ts` 中可以配置：

- API 基础 URL 和密钥
- 应用程序基本信息
- 分页和搜索参数
- 主题颜色配置
- 功能开关设置

### 定时重新构建

站点为静态输出，`sitemap.xml` 与软件详情页在构建时生成。项目通过 `.github/workflows/daily-rebuild.yml` 每天 UTC 02:00（北京时间 10:00）调用 Vercel Deploy Hook，触发一次重新部署，使新增软件自动进入 sitemap 并预渲染详情页。

配置步骤：

1. 在 Vercel 项目 Settings → Git → Deploy Hooks 创建 Hook，分支选 `main`，复制生成的 URL。
2. 在 GitHub 仓库 Settings → Secrets and variables → Actions 新增名为 `DEPLOY_HOOK_URL` 的 Secret，填入上一步的 URL。
3. 可在 Actions 页面手动运行 `Daily Rebuild` 工作流验证。

注意事项：

- 未配置 `DEPLOY_HOOK_URL` 时定时任务会失败，但不会影响站点正常运行。
- GitHub Actions 的 `schedule` 在仓库一段时间无活动后可能被自动暂停，手动触发 `workflow_dispatch` 始终可用。
- 采用 GitHub Actions 而非 Vercel Cron，是因为 Vercel 对无 adapter 的 Astro 静态站点不保证根级 `api/` 目录作为 Function 生效。

### Supabase 项目保活

Supabase 免费项目在 7 天内数据库活动不足时会自动暂停，导致登录、找回密码等功能出现 `net::ERR_CONNECTION_CLOSED`。项目通过 `.github/workflows/keep-supabase-alive.yml` 每天 UTC 00:00 与 12:00（北京时间 08:00 与 20:00）对项目发起轻量查询，保持活跃。

配置：**默认无需任何配置即可运行**。工作流内置了当前项目的 URL 与 anon key 作为兜底值，推送后自动生效。

若日后更换 Supabase 项目，在 GitHub 仓库 Settings → Secrets and variables → Actions 新增同名 Secret 即可覆盖内置值：

- `SUPABASE_URL`：项目 URL，如 `https://xxxx.supabase.co`
- `SUPABASE_ANON_KEY`：项目的 anon public key（与前端 `.env` 中的 `PUBLIC_SUPABASE_ANON_KEY` 相同）

可在 Actions 页面手动运行 `Keep Supabase Alive` 工作流验证，日志会显示各端点的 HTTP 状态。

注意事项：

- anon key 是 Supabase 设计上公开的客户端密钥（已存在于站点前端 bundle 中，数据安全由 RLS 保障），内置于公开工作流不会引入额外的安全风险。切勿将 service role key 写入代码库。
- 项目一旦被暂停，保活脚本无法自动恢复，需到 Supabase Dashboard → 项目 → **Resume project** 手动恢复；恢复后保活工作流会继续维持活跃。
- 根本解决方式是升级到 Supabase Pro 计划（付费项目不会被自动暂停）。
- 本地可手动执行：`SUPABASE_URL=... SUPABASE_ANON_KEY=... node scripts/keep-supabase-alive.mjs`。

### Supabase 认证配置（重要）

本站登录/注册/找回密码依赖 Supabase Auth。若出现"注册后收不到邮件""登录提示邮箱未验证""找回密码无邮件"等问题，按以下排查：

1. **邮箱确认**：当前项目 `mailer_autoconfirm = false`（需邮箱确认）。若未配置邮件服务，注册时接口会返回 500 `Error sending confirmation email`，账号将无法激活。两种解决方式：
   - **推荐（无邮件服务时）**：Supabase Dashboard → Authentication → Providers → Email → 关闭 **Confirm email**，注册后即可直接登录。
   - **需要邮件验证时**：Authentication → Settings → SMTP Settings 配置自定义 SMTP（如 Resend / QQ 邮箱 SMTP），并确认邮件模板正常。
2. **重定向 URL**：Supabase Dashboard → Authentication → URL Configuration → Redirect URLs 添加：
   - `https://appfun.lacs.cc/**`
   - `https://appfun.lacs.cc/auth/update-password`
   - 本地开发另加 `http://localhost:3000/**`
3. **Site URL**：设为 `https://appfun.lacs.cc`。
4. **项目暂停**：免费项目 7 天无活动会暂停，导致 `net::ERR_CONNECTION_CLOSED`。见上方"Supabase 项目保活"。

验证方法：在浏览器控制台执行以下请求应返回 `400 invalid_credentials`（说明 auth 服务正常）：

```
POST https://<你的项目>.supabase.co/auth/v1/token?grant_type=password
apikey: <anon key>
{"email":"nobody@example.com","password":"wrong"}
```

### PWA 图标

`public/manifest.webmanifest` 引用 `icon-192.png`、`icon-512.png`（any）与 `icon-maskable-512.png`（maskable），均为正方形。若替换 Logo，请用 `sharp` 重新生成对应尺寸，避免浏览器报 "Resource size is not correct"。

### 样式定制

在 `tailwind.config.mjs` 中可以自定义：

- 主色调和辅助色
- 字体配置
- 动画效果
- 响应式断点

## 📁 项目结构

```
src/
├── components/          # 可复用组件
│   ├── layout/         # 布局组件
│   ├── software/       # 软件相关组件
│   └── ui/            # 通用 UI 组件
├── layouts/            # 页面布局
├── lib/               # 工具函数和配置
│   ├── api.ts         # API 客户端
│   ├── config.ts      # 应用配置
│   └── utils.ts       # 工具函数
├── pages/             # 页面路由
│   ├── categories/    # 分类页面
│   ├── software/      # 软件详情页面
│   ├── tags/          # 标签页面
│   └── ...           # 其他页面
├── styles/            # 全局样式
└── types/             # TypeScript 类型定义
```

## 🤝 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 🆘 支持

如果您遇到问题或有任何建议，请：

- 查看 [API 文档](https://docs.lacs.cc)
- 提交 [Issue](https://github.com/lacs-team/software-management-app/issues)
- 联系技术支持: support@lacs.cc

## 🙏 致谢

- [Astro](https://astro.build/) - 优秀的静态站点生成器
- [React](https://reactjs.org/) - 强大的 UI 库
- [Tailwind CSS](https://tailwindcss.com/) - 实用的 CSS 框架
- [LACS API](https://api-g.lacs.cc) - 强大的后端 API 服务
