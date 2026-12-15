#!/usr/bin/env node
/**
 * Cloudflare Workers Builds 用构建入口。
 *
 * 项目是 Vue CLI 4 / webpack 4，在 Node 17+ 下构建需要
 * --openssl-legacy-provider；Cloudflare 构建环境当前是 Node 24，
 * 所以在子进程里补上这个参数，避免 ERR_OSSL_EVP_UNSUPPORTED。
 */
const { spawnSync } = require('child_process')

const env = { ...process.env }
env.NODE_OPTIONS = [env.NODE_OPTIONS, '--openssl-legacy-provider']
  .filter(Boolean)
  .join(' ')

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const result = spawnSync(npm, ['run', 'build:prod'], {
  stdio: 'inherit',
  env,
  shell: process.platform === 'win32',
})

if (result.error) {
  console.error(result.error)
  process.exit(1)
}

process.exit(result.status === null ? 1 : result.status)
