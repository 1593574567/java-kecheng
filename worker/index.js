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

export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    if (url.pathname === PREFIX || url.pathname.startsWith(PREFIX + '/')) {
      const base = new URL(env.API_ORIGIN)
      const rest = url.pathname.slice(PREFIX.length)
      const target = new URL(base.href.replace(/\/+$/, '') + rest + url.search)
      return fetch(new Request(target, request))
    }

    return env.ASSETS.fetch(request)
  },
}
