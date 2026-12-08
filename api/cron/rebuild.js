/**
 * Vercel Cron 端点：每天触发一次重新部署。
 *
 * 重新部署会重新执行 `npm run build`，从而刷新：
 *   - sitemap.xml（构建期拉取 API 生成）
 *   - 预渲染的软件详情页（getStaticPaths 构建期拉取 ID 列表）
 *
 * 触发方式：Vercel 每天以 GET 请求调用本端点（仅生产环境）。
 *
 * 需要在 Vercel 项目环境变量中配置：
 *   - DEPLOY_HOOK_URL：Vercel 项目设置中创建的 Deploy Hook URL（必填）
 *   - CRON_SECRET：可选，但强烈建议设置；设置后 Vercel 会以
 *     Authorization: Bearer <CRON_SECRET> 调用本端点
 */

const DEPLOY_HOOK_URL = process.env.DEPLOY_HOOK_URL;
const CRON_SECRET = process.env.CRON_SECRET;

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export default {
  async fetch(request) {
    // 1. 校验请求来源
    if (CRON_SECRET) {
      const authHeader = request.headers.get('authorization');
      if (authHeader !== `Bearer ${CRON_SECRET}`) {
        return json({ ok: false, error: 'Unauthorized' }, 401);
      }
    } else {
      // 未配置 CRON_SECRET 时，至少确认请求来自 Vercel Cron
      // Vercel 调用 cron 端点时一定会带 x-vercel-cron-schedule 头
      const scheduleHeader = request.headers.get('x-vercel-cron-schedule');
      if (!scheduleHeader) {
        return json(
          {
            ok: false,
            error:
              'Missing cron schedule header. Configure CRON_SECRET in Vercel project settings.',
          },
          401,
        );
      }
    }

    // 2. 检查 Deploy Hook 配置
    if (!DEPLOY_HOOK_URL) {
      return json(
        {
          ok: false,
          error: 'DEPLOY_HOOK_URL is not configured. Add it in Vercel project settings.',
        },
        500,
      );
    }

    // 3. 触发重新部署
    try {
      const hookResponse = await fetch(DEPLOY_HOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: 'Daily scheduled rebuild for sitemap and prerendered pages',
        }),
      });

      const hookBody = await hookResponse.text();
      let hookData = null;
      try {
        hookData = JSON.parse(hookBody);
      } catch {
        hookData = { raw: hookBody };
      }

      if (!hookResponse.ok) {
        return json(
          {
            ok: false,
            error: 'Deploy Hook request failed',
            status: hookResponse.status,
            detail: hookData,
          },
          502,
        );
      }

      return json({
        ok: true,
        message: 'Rebuild triggered successfully',
        triggeredAt: new Date().toISOString(),
        schedule: request.headers.get('x-vercel-cron-schedule') || null,
        deployment: hookData,
      });
    } catch (error) {
      return json(
        {
          ok: false,
          error: 'Failed to call Deploy Hook',
          detail: error instanceof Error ? error.message : String(error),
        },
        502,
      );
    }
  },
};
