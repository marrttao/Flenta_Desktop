import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { backendOrigin, navigate, rendererOrigin, trusted, verificationOrigin } from '../electron/navigation.mjs'
import { renderer } from '../electron/renderer.mjs'

test('Desktop API accepts local HTTP or HTTPS origins only', () => {
  assert.equal(backendOrigin(), 'http://127.0.0.1:5080')
  assert.equal(backendOrigin('https://api.example.test/'), 'https://api.example.test')
  const { flenta } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal(backendOrigin(flenta.api), flenta.api)
  for (const value of [rendererOrigin, 'http://example.test', 'file:///app', 'https://example.test/api', 'https://user@example.test', 'https://example.test/?q']) {
    assert.throws(() => backendOrigin(value))
  }
  assert.equal(trusted('https://verify.didit.me/check', verificationOrigin), true)
  assert.equal(trusted('https://verify.didit.me.example.test/', verificationOrigin), false)
})

test('Navigation is limited to the trusted main frame and available history entries', () => {
  const calls = []
  const contents = {
    mainFrame: { url: rendererOrigin + '/cards' },
    isDestroyed: () => false,
    navigationHistory: { canGoBack: () => true, canGoForward: () => false, goBack: () => calls.push('back') },
  }
  const event = { sender: contents, senderFrame: contents.mainFrame }
  assert.equal(navigate(contents, event, 'back'), true)
  for (const command of ['forward', 'open', 'https://example.test', null, {}, ['back']]) {
    assert.equal(navigate(contents, event, command), false)
  }
  assert.equal(navigate(contents, { ...event, senderFrame: { ...contents.mainFrame } }, 'back'), false)
  assert.equal(navigate(contents, { ...event, sender: {} }, 'back'), false)
  contents.mainFrame.url = 'https://example.test'
  assert.equal(navigate(contents, event, 'back'), false)
  assert.deepEqual(calls, ['back'])
})

test('Renderer forwards API confirmation headers without forwarding session cookies or following redirects', async t => {
  const handle = renderer('.', backendOrigin())
  let count = 0
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    count++
    assert.equal(url, 'http://127.0.0.1:5080/api/payments')
    assert.equal(options.redirect, 'error')
    assert.equal(options.headers.get('cookie'), null)
    assert.equal(options.headers.get('X-Otp-Code'), '012345')
    assert.equal(options.headers.get('X-Otp-Id'), 'challenge')
    assert.equal(options.headers.get('Idempotency-Key'), 'key')
    assert.equal(options.headers.get('Authorization'), 'Bearer test')
    return Response.json({ ok: true })
  })
  const headers = { 'X-Otp-Id': 'challenge', 'X-Otp-Code': '012345', 'Idempotency-Key': 'key',
    Authorization: 'Bearer test', Cookie: 'test', Origin: rendererOrigin }
  const operation = new Request(rendererOrigin + '/api/payments', { method: 'POST', headers, body: '{}' })
  assert.equal((await handle(operation)).status, 200)
  assert.equal((await handle(new Request('http://example.test/'))).status, 403)
  assert.equal((await handle(new Request(rendererOrigin + '/api/profile', { headers: { origin: 'https://example.test' } }))).status, 403)
  assert.equal((await handle(new Request(rendererOrigin + '/assets/app.cjs'))).status, 404)
  assert.equal(count, 1)
})
