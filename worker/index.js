/**
 * Cloudflare Worker：静态资源 + /prod-api 反向代理
 *
 * 浏览器请求 https://<worker 域名>/prod-api/xxx
 *   -> Worker 去掉 /prod-api 前缀，转发到 cpolar 隧道的相同路径
 *   -> cpolar 隧道 -> 本机 Spring Boot（8080，context-path 为 /）
 *
 * 注意：当前后端 context-path 是 "/"，所以 API_ORIGIN 只写到隧道域名，
 * 不要像旧仓库那样再拼一个 /api。
 */
const PREFIX = '/prod-api'
const HEALTH_PATH = PREFIX + '/__worker_health'

export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    // 部署探活接口：返回当前 Worker 实际使用的后端地址，
    // 让隧道脚本能精确判断新地址是否已经部署生效。
    if (url.pathname === HEALTH_PATH) {
      return new Response(JSON.stringify({ ok: true, apiOrigin: env.API_ORIGIN }), {
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'cache-control': 'no-store',
        },
      })
    }

    if (url.pathname === PREFIX || url.pathname.startsWith(PREFIX + '/')) {
      const base = new URL(env.API_ORIGIN)
      const rest = url.pathname.slice(PREFIX.length)
      const target = new URL(base.href.replace(/\/+$/, '') + rest + url.search)
      return fetch(new Request(target, request))
    }

    return env.ASSETS.fetch(request)
  },
}
