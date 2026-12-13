import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

test('HTTP errors retain status and typed codes for session handling', async t => {
  const server = await createServer({ configFile: false, cacheDir: 'node_modules/.vite-http-tests', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true, include: [] }, appType: 'custom' })
  try {
    const { apiRequest, ApiError } = await server.ssrLoadModule('/src/features/auth/api/httpClient.js')
    let body = null; let status = 401
    t.mock.method(globalThis, 'fetch', async () => Response.json(body, { status }))
    for (body of [null, [], 42, { code: {}, errors: 'bad', title: {} }]) {
      await assert.rejects(apiRequest('/api/profile'), error => error instanceof ApiError && error.status === 401 && error.code === null)
    }
    body = { errors: { amount: ['Invalid amount', null, {}] }, code: 'money.invalid' }; status = 400
    await assert.rejects(apiRequest('/api/accounts'), error => error.status === 400 && error.code === 'money.invalid' && error.message === 'Invalid amount')
    globalThis.fetch.mock.mockImplementation(async () => new Response('not-json', { status: 200 }))
    await assert.rejects(apiRequest('/api/profile'), error => error.code === 'client.invalid_response')
  } finally { await server.close() }
})

test('An OTP challenge does not confirm itself and an explicit retry keeps the operation key', async t => {
  const server = await createServer({ configFile: false, cacheDir: 'node_modules/.vite-http-tests', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true, include: [] }, appType: 'custom' })
  try {
    const { apiRequest } = await server.ssrLoadModule('/src/features/auth/api/httpClient.js')
    const calls = []
    const challenge = { id: 'challenge', demoCode: '001234', remaining: 3 }
    t.mock.method(globalThis, 'fetch', async (_url, options) => {
      calls.push(options)
      if (calls.length === 1) return Response.json({ code: 'otp.required', challenge }, { status: 428 })
      return Response.json({ code: 'otp.invalid', remaining: 2 }, { status: 403 })
    })
    const command = { method: 'POST', body: { amount: 15 }, idempotencyKey: 'same-key' }
    await assert.rejects(apiRequest('/api/payments', command), e => e.status === 428 && e.challenge.id === challenge.id)
    assert.equal(calls.length, 1)
    assert.equal(calls[0].headers['X-Otp-Code'], undefined)
    await assert.rejects(apiRequest('/api/payments', { ...command, otp: { id: challenge.id, code: '001111' } }),
      e => e.code === 'otp.invalid' && e.remaining === 2)
    assert.equal(calls[1].headers['Idempotency-Key'], command.idempotencyKey)
    assert.equal(calls[1].headers['X-Otp-Id'], challenge.id)
    assert.equal(calls[1].headers['X-Otp-Code'], '001111')
    assert.equal(calls[1].body, calls[0].body)
  } finally { await server.close() }
})
