import { readFile } from 'node:fs/promises'
import { join, extname } from 'node:path'
import { trusted, verificationOrigin } from './navigation.mjs'

const csp = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:", "connect-src 'self'",
  'frame-src ' + verificationOrigin, "media-src 'self' blob:", "object-src 'none'",
  "base-uri 'none'", "frame-ancestors 'none'", "form-action 'self'",
].join('; ')

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ttf': 'font/ttf',
}

async function api(request, url, target) {
  const headers = new Headers()
  headers.set('user-agent', 'Flenta Electron/' + process.versions.electron + ' (' +
    (process.platform === 'win32' ? 'Windows' : process.platform === 'darwin' ? 'Mac OS' : 'Linux') + ')')
  for (const key of ['accept', 'content-type', 'authorization', 'idempotency-key', 'x-otp-id', 'x-otp-code']) {
    if (request.headers.has(key)) headers.set(key, request.headers.get(key))
  }
  try {
    const response = await fetch(target + url.pathname + url.search, {
      method: request.method, headers, redirect: 'error',
      body: request.body ? await request.arrayBuffer() : undefined,
      signal: AbortSignal.timeout(45000),
    })
    return new Response(response.body, {
      status: response.status,
      headers: { 'Content-Type': response.headers.get('content-type') || 'application/json',
        'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
    })
  } catch {
    return Response.json({ title: 'Flenta API is unavailable.' }, { status: 503 })
  }
}

// Intercept only in this Electron session. Nothing listens on a localhost port.
export function renderer(root, target) {
  return async request => {
    if (!trusted(request.url)) return new Response(null, { status: 403 })
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/') && !url.pathname.endsWith('/test')) {
      if (request.headers.has('origin') && !trusted(request.headers.get('origin'))) return new Response(null, { status: 403 })
      return api(request, url, target)
    }
    if (request.method !== 'GET') return new Response(null, { status: 405 })
    const file = url.pathname.startsWith('/assets/') || url.pathname === '/favicon.svg' || url.pathname === '/icons.svg'
      ? url.pathname.slice(1) : 'index.html'
    const type = types[extname(file)]
    if (!type || !/^(assets\/)?[a-zA-Z0-9_.-]+$/.test(file)) return new Response(null, { status: 404 })
    try {
      return new Response(await readFile(join(root, file)), {
        headers: { 'Content-Type': type, 'Content-Security-Policy': csp, 'X-Content-Type-Options': 'nosniff' },
      })
    } catch { return new Response(null, { status: 404 }) }
  }
}
