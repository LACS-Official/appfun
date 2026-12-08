import { defineMiddleware } from 'astro:middleware';
import { createClient } from './lib/supabase/server';

// 受保护的路由列表
const protectedRoutes = ['/account', '/software/manage', '/dashboard'];

// 仅在 Supabase 配置完整时启用服务端鉴权，
// 避免未配置环境下把用户锁在门外。
const supabaseConfigured = Boolean(
  import.meta.env.PUBLIC_SUPABASE_URL && import.meta.env.PUBLIC_SUPABASE_ANON_KEY,
);

/**
 * 注意：本站为 Astro 静态输出（output: 'static'），middleware 不会在运行时执行。
 * 实际的用户鉴权由各受保护页面内的客户端脚本完成（见 dashboard/software.astro）。
 * 本中间件保留了 SSR 模式下的服务端保护逻辑，便于未来切换输出模式时直接生效。
 */
export const onRequest = defineMiddleware(async (context, next) => {
  const isProtectedRoute = protectedRoutes.some(
    (route) => context.url.pathname === route || context.url.pathname.startsWith(`${route}/`),
  );

  if (isProtectedRoute && supabaseConfigured) {
    try {
      const supabase = createClient(context.cookies);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        const loginUrl = new URL('/auth/login', context.url.origin);
        loginUrl.searchParams.set('redirect', context.url.pathname);
        return context.redirect(loginUrl.toString());
      }
    } catch (error) {
      // 鉴权服务异常时放行，避免 Supabase 抖动导致整站受保护页不可用
      console.error('[middleware] 鉴权检查失败:', error);
    }
  }

  return next();
});
