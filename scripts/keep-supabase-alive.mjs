/**
 * Supabase 免费项目保活脚本
 *
 * Supabase 免费层项目在 7 天内数据库活动不足时会自动暂停。
 * 本脚本通过对项目发起轻量数据库查询产生活动，防止被暂停。
 *
 * 用法（本地或 CI）：
 *   SUPABASE_URL=https://xxx.supabase.co \
 *   SUPABASE_ANON_KEY=xxx \
 *   node scripts/keep-supabase-alive.mjs
 *
 * 建议每天运行 1-2 次。GitHub Actions 见 .github/workflows/keep-supabase-alive.yml
 */

const url = process.env.SUPABASE_URL;
const anonKey = process.env.SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  console.error('[keep-alive] 缺少 SUPABASE_URL 或 SUPABASE_ANON_KEY 环境变量');
  process.exit(1);
}

const baseUrl = url.replace(/\/$/, '');

async function ping(label, path, options = {}) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    const response = await fetch(`${baseUrl}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        ...(options.headers || {}),
      },
    });
    clearTimeout(timeout);

    // 401/404 也说明项目在线（否则会 connection closed / 5xx）
    const online = response.status < 500;
    console.log(
      `[keep-alive] ${label}: HTTP ${response.status} ${online ? '(项目在线)' : '(项目可能已暂停)'}`,
    );
    return online;
  } catch (error) {
    console.error(`[keep-alive] ${label} 失败:`, error?.message || error);
    return false;
  }
}

async function main() {
  console.log(`[keep-alive] 开始保活: ${new Date().toISOString()}`);
  console.log(`[keep-alive] 项目: ${baseUrl}`);

  // 1. Auth 健康端点（最轻量，证明服务在线）
  const authOk = await ping('auth settings', '/auth/v1/settings');

  // 2. REST 数据库查询（产生数据库活动，是防暂停的关键）
  //    查询 profiles 表；即使表为空或 RLS 返回空数组，查询本身也算活动。
  const dbOk = await ping(
    'database query',
    '/rest/v1/profiles?select=id&limit=1',
    { headers: { Accept: 'application/json' } },
  );

  // 3. PostgREST 根端点（额外的 API 活动）
  const restOk = await ping('rest root', '/rest/v1/');

  const anyOnline = authOk || dbOk || restOk;
  if (!anyOnline) {
    console.error('[keep-alive] 所有端点均不可达，项目可能已被暂停。');
    console.error('[keep-alive] 请到 Supabase Dashboard 手动 Resume project。');
    process.exit(1);
  }

  console.log('[keep-alive] 保活完成，项目处于活跃状态。');
}

main();
